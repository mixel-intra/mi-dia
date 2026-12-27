import { describe, expect, it } from "vitest";
import { chatsPorPersona, eventosDeEnviado, fichaPorOmision, lineaDeChat, llevaTitulo, type Renglon } from "./chats";
import { enviosDePrueba, recibidasDePrueba, sueltosDePrueba, fichasDePrueba } from "./datos-de-prueba";
import { repositorioDelegarEnMemoria } from "./repositorio-delegar";

const ficha = (id: string) => ({ id, titulo: id, enviada: true, abierta: true });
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
  it("un estatus escrito cuenta como sin leer; un movimiento o un toque, no", () => {
    const [ana] = chatsPorPersona([r("1", { tipo: "estatus" }), r("2", { tipo: "movimiento" }), r("3", { tipo: "toque" })], ["ana"], "yo");
    expect(ana.sinLeer).toBe(1);
  });
  it("el título sale solo cuando cambia de pendiente; lo suelto no lleva", () => {
    const l = [r("1"), r("2"), r("3", { ficha: null }), r("4"), r("5", { ficha: ficha("b") })];
    expect(l.map((_, i) => llevaTitulo(l, i))).toEqual([true, false, false, true, true]);
  });
  it("contesto sobre lo último que se dijo, aunque después lo haya movido", () => {
    const [ana] = chatsPorPersona([r("1"), r("2", { tipo: "movimiento", ficha: ficha("b"), at: "2026-12-26T12:00:00Z" })], ["ana"], "yo");
    expect(fichaPorOmision(ana)).toBe("a");
    expect(lineaDeChat(r("x", { autor: "yo" }), "yo")).toBe("Tú: x");
  });
  it("lo que hizo con lo que le envié: a dónde lo pasó y su estatus", () => {
    const e = enviosDePrueba("2026-12-26")[2].enviado;
    expect(eventosDeEnviado(e, null, e.statusAt!).map((x) => [x.tipo, x.texto, x.leido])).toEqual([
      ["movimiento", "Lo pasó a En revisión", true],
      ["estatus", "Listo el borrador; falta tu visto bueno", false],
    ]);
  });
  it("en memoria: leer a la persona deja todo leído; escribir va a su ficha o suelto", async () => {
    const hoy = "2026-12-26";
    const repo = repositorioDelegarEnMemoria("eyder", "America/Merida", enviosDePrueba(hoy), recibidasDePrueba(hoy), [], sueltosDePrueba(hoy));
    repo.conFichas(fichasDePrueba(hoy));
    const de = async (p: string) => chatsPorPersona((await repo.chats()).renglones, [p], "eyder")[0];
    expect((await de("ana")).sinLeer).toBeGreaterThan(1);
    await repo.leerPersona("ana");
    expect((await de("ana")).sinLeer).toBe(0);
    await repo.escribir("ana", { texto: "Va, gracias" }, "enviado-2");
    expect((await repo.conversacion("enviado-2")).at(-1)?.texto).toBe("Va, gracias");
    await repo.escribir("ana", { texto: "¿Comemos?" }, null);
    expect((await de("ana")).ultimo).toMatchObject({ texto: "¿Comemos?", ficha: null, autor: "eyder" });
  });
});
