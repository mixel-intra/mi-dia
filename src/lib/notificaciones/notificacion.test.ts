import { describe, expect, it } from "vitest";
import { esEquipoValido, leerDestino, redactar, type PorMandar } from "./notificacion";

const base: PorMandar = {
  endpoint: "https://web.push.apple.com/abc", p256dh: "B".repeat(87), auth: "A".repeat(22),
  clase: "mensaje", quien: "Ana Ríos", persona_id: "ana", ficha_id: null, titulo: null, texto: "¿Lo viste?",
};

describe("Qué dice cada notificación (docs/02, sección 42)", () => {
  it("un mensaje: quién, sobre qué ficha y el texto; lleva a su chat", () => {
    expect(redactar(base)).toEqual({ titulo: "Ana", texto: "¿Lo viste?", marca: "chat:ana", abrir: "chat:ana" });
    expect(redactar({ ...base, ficha_id: "f1", titulo: "Contrato" }).titulo).toBe("Ana · Contrato");
  });

  it("un mensaje de grupo dice en cuál, y si me etiquetaron; lleva al grupo", () => {
    const g = { ...base, grupo_id: "g1", grupo: "Diseño" };
    expect(redactar(g)).toEqual({ titulo: "Ana · Diseño", texto: "¿Lo viste?", marca: "chat:g1", abrir: "chat:g1" });
    expect(redactar({ ...g, etiqueta: true }).titulo).toBe("Ana te etiquetó en Diseño");
  });

  it("lo de una ficha dice qué pasó y lleva a la ficha", () => {
    const f = { ...base, ficha_id: "f1", titulo: "Contrato", texto: null };
    expect(redactar({ ...f, clase: "nuevo" })).toEqual({ titulo: "Ana te envió un pendiente", texto: "Contrato", marca: "ficha:f1", abrir: "ficha:f1" });
    expect(redactar({ ...f, clase: "urge" }).titulo).toBe("Ana te avisó que urge");
    expect(redactar({ ...f, clase: "visto" }).titulo).toBe("Ana espera tu visto bueno");
    expect(redactar({ ...f, clase: "regreso", texto: "Falta la firma" })).toMatchObject({ titulo: "Ana te regresó un pendiente", texto: "Contrato: Falta la firma" });
  });

  it("un texto largo se corta: cabe en lo que acepta el servicio", () => {
    const n = redactar({ ...base, titulo: "ñ".repeat(500), texto: "ñ".repeat(2000) });
    expect(n.texto).toHaveLength(180);
    expect(Buffer.byteLength(JSON.stringify(n))).toBeLessThan(3000);
  });
});

describe("Equipos y destinos", () => {
  it("solo servicios de notificaciones conocidos, por https", () => {
    for (const d of ["https://fcm.googleapis.com/fcm/send/x", "https://web.push.apple.com/x", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-by3p.notify.windows.com/w/?token=x"])
      expect(esEquipoValido({ ...base, endpoint: d })).toBe(true);
    for (const d of ["http://web.push.apple.com/x", "https://127.0.0.1/x", "https://fcm.googleapis.com.malo.com/x", "https://a@web.push.apple.com/x", "https://web.push.apple.com:8443/x", "x"])
      expect(esEquipoValido({ ...base, endpoint: d })).toBe(false);
    expect(esEquipoValido({ ...base, auth: "corta" })).toBe(false);
  });

  it("el destino se lee o se ignora", () => {
    expect(leerDestino("chat:ana")).toEqual({ tipo: "chat", id: "ana" });
    expect(leerDestino("ficha:1b-2")).toEqual({ tipo: "ficha", id: "1b-2" });
    for (const v of ["https://malo.com", "chat:", "chat:a b", null, 3]) expect(leerDestino(v)).toBeNull();
  });
});
