import { describe, expect, it } from "vitest";
import { carpetasDe, chatsPorPersona, comoVa, estatusDeEnviado, lineaDeCarpeta, lineaDeChat, tareasEntreNosotros, type Renglon, type Tarea } from "./chats";
import { enviosDePrueba, recibidasDePrueba, sueltosDePrueba, fichasDePrueba } from "./datos-de-prueba";
import { repositorioDelegarEnMemoria } from "./repositorio-delegar";

const ficha = (id: string) => ({ id, titulo: id, enviada: true });
const r = (id: string, o: Partial<Renglon> = {}): Renglon => ({ id, persona: "ana", autor: "ana", tipo: "mensaje", texto: id, at: "2026-12-26T10:00:00Z", ficha: ficha("a"), leido: false, ...o });

describe("chat por persona", () => {
  it("junta en un hilo lo de varias fichas y lo suelto, en orden, y cuenta lo que no he leído", () => {
    const [ana, luis] = chatsPorPersona(
      [r("3", { at: "2026-12-26T12:00:00Z", ficha: null }), r("1"), r("2", { at: "2026-12-26T11:00:00Z", autor: "yo", ficha: ficha("b") })],
      ["luis", "ana"],
      "yo",
    );
    expect(ana.persona).toBe("ana");
    expect(ana.renglones.map((x) => x.id)).toEqual(["1", "2", "3"]);
    expect(ana.sinLeer).toBe(2);
    expect(luis).toMatchObject({ persona: "luis", sinLeer: 0, ultimo: null });
  });
  it("un estatus escrito cuenta como sin leer; un toque, no", () => {
    const [ana] = chatsPorPersona([r("1", { tipo: "estatus" }), r("3", { tipo: "toque" })], ["ana"], "yo");
    expect(ana.sinLeer).toBe(1);
  });
  it("cada tarea es una carpeta: primero lo que espera mi visto bueno, luego lo no leído, luego lo último", () => {
    const tarea = (id: string, o: Partial<Tarea> = {}): Tarea => ({ id, titulo: id, persona: "ana", suya: true, col: "doing", avance: null, falta: null, soloAprobar: false, ...o });
    const { vivas, otras } = carpetasDe(
      [tarea("callada"), tarea("leida"), tarea("nueva"), tarea("aprobar", { col: "done", falta: "mio" }), tarea("hecha", { col: "done" }), tarea("hecha-callada", { col: "done" }), tarea("de-luis", { persona: "luis" })],
      [r("1", { ficha: ficha("leida"), leido: true, at: "2026-12-26T12:00:00Z" }), r("2", { ficha: ficha("nueva") }), r("3", { ficha: ficha("hecha"), leido: true })],
      "ana",
      "yo",
    );
    expect(vivas.map((c) => [c.tarea.id, c.sinLeer])).toEqual([["aprobar", 0], ["nueva", 1], ["leida", 0], ["callada", 0]]);
    // Lo terminado de lo que sí se habló no se pierde.
    expect(otras.map((c) => c.tarea.id)).toEqual(["hecha"]);
    expect(vivas.map((c) => lineaDeCarpeta(c, "yo", "Ana"))).toEqual(["Ya la terminó. Falta tu visto bueno", "2", "1", "La trabaja hoy"]);
    expect(comoVa(tarea("x", { col: "inbox" }), "Ana")).toBe("No la ha empezado");
    expect(comoVa(tarea("x", { avance: 60 }), "Ana")).toBe("La trabaja hoy · 60%");
    expect(comoVa(tarea("x", { suya: false, col: "done", falta: "suyo" }), "Ana")).toBe("Ya la terminaste. Falta el visto bueno de Ana");
    expect(lineaDeChat(r("x", { autor: "yo" }), "yo")).toBe("Tú: x");
  });
  it("las tareas salen de lo que envié y de lo que me enviaron; lo propio, solo si pedí visto bueno", () => {
    const hoy = "2026-12-26";
    const tareas = tareasEntreNosotros(enviosDePrueba(hoy).map((e) => e.enviado), fichasDePrueba(hoy));
    expect(tareas.filter((t) => !t.suya).map((t) => t.persona).sort()).toEqual(["ana", "diego"]);
    expect(tareas.every((t) => t.falta === null && !t.soloAprobar)).toBe(true);
    const propia = { ...fichasDePrueba(hoy).find((f) => !f.sentBy)!, col: "done" as const, okBy: "ana", pideOk: true, okAt: null };
    expect(tareasEntreNosotros([], [propia])).toMatchObject([{ persona: "ana", suya: false, falta: "suyo", soloAprobar: true }]);
  });
  it("el estatus que escribió en lo que le envié llega como algo que me dice", () => {
    const [accesos, copy] = enviosDePrueba("2026-12-26").slice(1, 3).map((x) => x.enviado);
    expect(estatusDeEnviado(accesos, null)).toBeNull();
    expect(estatusDeEnviado(copy, null)).toMatchObject({ autor: "diego", texto: "Listo el borrador; falta tu visto bueno", leido: false });
    expect(estatusDeEnviado(copy, copy.statusAt)?.leido).toBe(true);
  });
  it("en memoria: la plática suelta y cada carpeta se leen por separado; escribir va a donde estoy", async () => {
    const hoy = "2026-12-26";
    const repo = repositorioDelegarEnMemoria("eyder", "America/Merida", enviosDePrueba(hoy), recibidasDePrueba(hoy), [], sueltosDePrueba(hoy));
    repo.conFichas(fichasDePrueba(hoy));
    const de = async (p: string) => chatsPorPersona(await repo.chats(), [p], "eyder")[0];
    expect((await de("ana")).sinLeer).toBe(2);
    await repo.leerSueltos("ana");
    expect((await de("ana")).sinLeer).toBe(1);
    await repo.leer("enviado-2");
    expect((await de("ana")).sinLeer).toBe(0);
    await repo.escribir("ana", { texto: "Va, gracias" }, "enviado-2");
    expect((await repo.conversacion("enviado-2")).at(-1)?.texto).toBe("Va, gracias");
    await repo.escribir("ana", { texto: "¿Comemos?" }, null);
    expect((await de("ana")).ultimo).toMatchObject({ texto: "¿Comemos?", ficha: null, autor: "eyder" });
  });
});
