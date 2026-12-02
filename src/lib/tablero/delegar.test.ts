// Casos de docs/02, secciones 3, 4 y 5, en las reglas puras y en el repositorio en memoria.
import { describe, expect, it } from "vitest";
import { enviosDePrueba, recibidasDePrueba } from "./datos-de-prueba";
import {
  agruparEnviados,
  buscarEnviados,
  contarNoLeidos,
  estadoEnviado,
  novedadesEnviados,
  puedoDarToque,
  regresarRetirada,
  resumenEnviados,
  textoEnviado,
  type Enviado,
  type Mensaje,
} from "./delegar";
import { repositorioDelegarEnMemoria } from "./repositorio-delegar";
import type { Ficha } from "./tipos";

const HOY = "2026-12-01";
const ZONA = "America/Merida";
const enviados = () => enviosDePrueba(HOY).map((e) => e.enviado);
const por = (titulo: string) => enviados().find((e) => e.title.startsWith(titulo))!;

describe("02 · 3. Enviados (el remitente)", () => {
  it("en Recibidos: «Recibido», «aún sin acomodar» con menos de 2 días, «sigue sin acomodar» (resaltado) con 2 o más", () => {
    expect(estadoEnviado(por("Fotos del equipo"), HOY, ZONA)).toEqual({ texto: "Recibido", rezagado: false, nota: "aún sin acomodar" });
    expect(estadoEnviado(por("Agendar llamada"), HOY, ZONA)).toEqual({ texto: "Recibido", rezagado: true, nota: "sigue sin acomodar" });
    expect(textoEnviado(por("Agendar llamada"), HOY, ZONA)).toBe("Enviado hace 3 días");
  });

  it("en otra columna: el nombre de la columna y «ahí desde…»; en Hecho: «hecho ayer»", () => {
    expect(estadoEnviado(por("Enviar accesos"), HOY, ZONA)).toEqual({ texto: "Hoy", rezagado: false, nota: "ahí desde ayer" });
    expect(estadoEnviado(por("Probar el flujo"), HOY, ZONA)).toEqual({ texto: "Por hacer", rezagado: false, nota: "ahí desde hoy" });
    expect(estadoEnviado(por("Reporte de leads"), HOY, ZONA)).toEqual({ texto: "Hecho", rezagado: false, nota: "hecho ayer" });
  });

  it("encabezado: «6 enviados · 1 hecho · 2 sin acomodar»", () => {
    expect(resumenEnviados(enviados())).toBe("6 enviados · 1 hecho · 2 sin acomodar");
    expect(resumenEnviados([])).toBe("");
  });

  it("por persona; por defecto «Abiertos», luego «Hechos» y «Todos»; varias personas a la vez", () => {
    const personas = ["ana", "diego", "sofia", "luis"];
    const abiertos = agruparEnviados(enviados(), personas, { personas: [], estado: "open" });
    expect(abiertos.map((g) => g.persona)).toEqual(["ana", "diego", "sofia", "luis"]);
    expect(abiertos.find((g) => g.persona === "diego")).toMatchObject({ total: 2, hechos: 1 });
    expect(abiertos.flatMap((g) => g.filas).some((e) => e.col === "done")).toBe(false);
    // dentro de cada persona, en el orden de las columnas
    expect(abiertos[0].filas.map((e) => e.col)).toEqual(["inbox", "doing"]);
    expect(agruparEnviados(enviados(), personas, { personas: [], estado: "done" }).map((g) => g.persona)).toEqual(["diego"]);
    expect(agruparEnviados(enviados(), personas, { personas: ["ana", "luis"], estado: "all" }).map((g) => g.persona)).toEqual(["ana", "luis"]);
  });

  it("buscar: por título, estatus o persona, sin acentos ni mayúsculas; vacío deja todo (decisión 117)", () => {
    const nombre = (id: string) => ({ ana: "Ana Pérez", diego: "Diego Ruiz" })[id] ?? id;
    expect(buscarEnviados(enviados(), "  ", nombre)).toHaveLength(6);
    expect(buscarEnviados(enviados(), "ACCESOS", nombre).map((e) => e.title)).toEqual([por("Enviar accesos").title]);
    expect(buscarEnviados(enviados(), "perez", nombre).every((e) => e.para === "ana")).toBe(true);
    expect(buscarEnviados(enviados(), "perez", nombre).length).toBeGreaterThan(0);
    expect(buscarEnviados(enviados(), "accesos diego", nombre)).toEqual(
      enviados().filter((e) => e.title.startsWith("Enviar accesos") && e.para === "diego"),
    );
    expect(buscarEnviados(enviados(), "zzz", nombre)).toEqual([]);
  });

  it("novedades: lo que cambió de columna desde la última vez y los mensajes sin leer", () => {
    // «Reporte de leads» pasó de En revisión a Hecho; «Enviar accesos» tiene 1 sin leer
    expect(novedadesEnviados(enviados())).toBe(2);
  });
});

describe("02 · 4. Conversación", () => {
  const m = (autor: string, at: string, tipo: Mensaje["tipo"] = "message"): Mensaje => ({ id: at, autor, tipo, texto: "x", at });
  it("Ana escribe → 1 sin leer → al abrir, 0; los propios y los toques nunca cuentan", () => {
    const hilo = [m("eyder", "2026-12-01T10:00:00Z"), m("ana", "2026-12-01T11:00:00Z"), m("ana", "2026-12-01T12:00:00Z", "nudge")];
    expect(contarNoLeidos(hilo, "eyder", null)).toBe(1);
    expect(contarNoLeidos(hilo, "eyder", "2026-12-01T11:30:00Z")).toBe(0);
    expect(contarNoLeidos(hilo, "ana", null)).toBe(1);
  });
});

describe("02 · 5. El toque", () => {
  const e = (o: Partial<Enviado>): Enviado => ({ ...por("Enviar accesos"), ...o });
  it("uno por pendiente por día; otro día sí; nunca en Hecho", () => {
    expect(puedoDarToque(e({ toqueDia: null }), HOY)).toBe(true);
    expect(puedoDarToque(e({ toqueDia: HOY }), HOY)).toBe(false);
    expect(puedoDarToque(e({ toqueDia: "2026-11-30" }), HOY)).toBe(true);
    expect(puedoDarToque(e({ col: "done" }), HOY)).toBe(false);
  });
});

describe("Retirar", () => {
  it("regresa arriba de mi Por hacer, sin remitente", () => {
    const mia = (id: string, position: number): Ficha => ({ ...enviosDePrueba(HOY)[0].ficha, id, col: "todo", position, sentBy: null, sentAt: null, isNew: false });
    const retirada = { ...enviosDePrueba(HOY)[0].ficha };
    const tablero = regresarRetirada([mia("a", 0), mia("b", 1)], retirada, { hoy: HOY, ahora: `${HOY}T16:00:00Z` });
    const r = tablero.find((f) => f.id === retirada.id)!;
    expect(r).toMatchObject({ col: "todo", sentBy: null, sentAt: null, isNew: false, sinceOn: HOY });
    expect(r.position).toBeLessThan(0);
  });
});

describe("Repositorio en memoria", () => {
  it("enviar, ver en Enviados, conversar, un toque por día y retirar solo en Recibidos", async () => {
    const repo = repositorioDelegarEnMemoria("eyder", ZONA, [], recibidasDePrueba(HOY));
    const ficha = { ...enviosDePrueba(HOY)[0].ficha, id: "nueva", sentBy: null, sentAt: null, col: "todo" as const };
    await repo.enviar(ficha, "ana");
    let [enviado] = await repo.enviados();
    expect(enviado).toMatchObject({ id: "nueva", para: "ana", col: "inbox", vistoCol: "inbox", mensajes: 0 });

    await repo.comentar("nueva", "  ¿Te   late?  ");
    expect((await repo.conversacion("nueva")).map((x) => x.texto)).toEqual(["¿Te late?"]);

    await repo.toque("nueva");
    await expect(repo.toque("nueva")).rejects.toThrow(/Ya diste un toque hoy/);
    [enviado] = await repo.enviados();
    expect(enviado).toMatchObject({ mensajes: 1, toqueActivo: true });
    expect((await repo.conversacion("nueva")).filter((x) => x.tipo === "nudge")).toHaveLength(1);

    const [regresa] = await repo.retirar("nueva");
    expect(regresa).toMatchObject({ col: "todo", sentBy: null });
    expect(await repo.enviados()).toEqual([]);
    await expect(repo.enviar({ ...ficha, sentBy: "diego" }, "ana")).rejects.toThrow(/reenviar/);
  });

  it("la recibida con toque: «Urge» y 1 sin leer; al abrirla queda vista y al leerla 0", async () => {
    const repo = repositorioDelegarEnMemoria("eyder", ZONA, [], recibidasDePrueba(HOY));
    const id = Object.keys(recibidasDePrueba(HOY))[0];
    expect((await repo.conversaciones([id]))[id]).toEqual({ total: 1, noLeidos: 1, urgePor: "diego", urgeSinVer: true });
    await repo.abrir(id);
    await repo.leer(id);
    expect((await repo.conversaciones([id]))[id]).toEqual({ total: 1, noLeidos: 0, urgePor: "diego", urgeSinVer: false });
  });
});
