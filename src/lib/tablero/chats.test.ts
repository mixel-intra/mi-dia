import { describe, expect, it } from "vitest";
import { chatsPorPersona, estatusDeEnviado, fichaPorOmision, lineaDeChat, type Renglon } from "./chats";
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
  it("contesto sobre lo último que se dijo, aunque después haya un toque de otro", () => {
    const [ana] = chatsPorPersona([r("1"), r("2", { tipo: "toque", ficha: ficha("b"), at: "2026-12-26T12:00:00Z" })], ["ana"], "yo");
    expect(fichaPorOmision(ana)).toBe("a");
    expect(lineaDeChat(r("x", { autor: "yo" }), "yo")).toBe("Tú: x");
  });
  it("el estatus que escribió en lo que le envié llega como algo que me dice", () => {
    const [accesos, copy] = enviosDePrueba("2026-12-26").slice(1, 3).map((x) => x.enviado);
    expect(estatusDeEnviado(accesos, null)).toBeNull();
    expect(estatusDeEnviado(copy, null)).toMatchObject({ autor: "diego", texto: "Listo el borrador; falta tu visto bueno", leido: false });
    expect(estatusDeEnviado(copy, copy.statusAt)?.leido).toBe(true);
  });
  it("en memoria: leer a la persona deja todo leído; escribir va a su ficha o suelto", async () => {
    const hoy = "2026-12-26";
    const repo = repositorioDelegarEnMemoria("eyder", "America/Merida", enviosDePrueba(hoy), recibidasDePrueba(hoy), [], sueltosDePrueba(hoy));
    repo.conFichas(fichasDePrueba(hoy));
    const de = async (p: string) => chatsPorPersona(await repo.chats(), [p], "eyder")[0];
    expect((await repo.fichasCon("ana")).map((f) => [f.titulo.slice(0, 20), f.enviada])).toEqual([
      ["Agendar llamada de s", true],
      ["Enviar accesos del p", true],
      ["Revisar la propuesta", false],
    ]);
    expect((await de("ana")).sinLeer).toBeGreaterThan(1);
    await repo.leerPersona("ana");
    expect((await de("ana")).sinLeer).toBe(0);
    await repo.escribir("ana", { texto: "Va, gracias" }, "enviado-2");
    expect((await repo.conversacion("enviado-2")).at(-1)?.texto).toBe("Va, gracias");
    await repo.escribir("ana", { texto: "¿Comemos?" }, null);
    expect((await de("ana")).ultimo).toMatchObject({ texto: "¿Comemos?", ficha: null, autor: "eyder" });
  });
});
