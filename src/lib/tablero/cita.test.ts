import { describe, expect, it } from "vitest";
import { MOVIMIENTO_VACIO, partesDelChat, ultimaLinea, ultimoVisto } from "./chats";
import { cuandoEsLaCita, type Cita } from "./cita";

const MX = "America/Mexico_City";
const c: Cita = { titulo: "Junta", inicia: "2027-01-06T01:30:00Z", termina: "2027-01-06T02:30:00Z", todo: false, repite: false, cancelada: false };

describe("66 · Cuándo es la cita", () => {
  it("el día es el de quien mira, no el de UTC", () => {
    expect(cuandoEsLaCita(c, MX, "2027-01-01")).toEqual({ dia: "2027-01-05", mes: "ene", numero: "5", texto: "Martes, 19:30 a 20:30" });
  });
  it("hoy, mañana, todo el día, se repite y cancelada", () => {
    expect(cuandoEsLaCita(c, MX, "2027-01-05").texto).toBe("Hoy, 19:30 a 20:30");
    expect(cuandoEsLaCita({ ...c, repite: true }, MX, "2027-01-04").texto).toBe("Mañana, 19:30 a 20:30, se repite");
    expect(cuandoEsLaCita({ ...c, todo: true, inicia: "2027-01-05T12:00:00Z" }, MX, "2027-01-05")).toMatchObject({ dia: "2027-01-05", texto: "Hoy, todo el día" });
    expect(cuandoEsLaCita({ ...c, cancelada: true }, MX, "2027-01-05").texto).toBe("Cancelada");
  });
});

describe("66 · Cómo se ve en el chat", () => {
  const base = { ...MOVIMIENTO_VACIO, tipo: "mensaje" as const, otro: "ana", at: "2027-01-01T16:00:00Z" };
  const suya = { ...base, id: "c", autor: "ana", texto: "Te invité a una cita: Junta", cita: c };
  it("es un aviso, no un globo, y en la lista dice quién invitó", () => {
    expect(partesDelChat([suya], { yo: "yo", zona: MX, hoy: "2027-01-01", porRevisar: new Set() }).map((p) => p.tipo)).toEqual(["dia", "evento"]);
    expect(ultimaLinea(suya, "yo", "Ana Ríos")).toBe("Ana te invitó: Junta");
    expect(ultimaLinea({ ...suya, autor: "yo" }, "yo", "Ana Ríos")).toBe("Invitaste a Ana: Junta");
  });
  it("no lleva «Visto» ni se lo quita a mi mensaje de antes", () => {
    const mio = { ...base, id: "m", autor: "yo", texto: "Va" };
    expect(ultimoVisto([mio, suya], "yo", [{ otro: "ana", fichaId: null, at: "2027-01-01T17:00:00Z" }])).toBe("m");
  });
});
