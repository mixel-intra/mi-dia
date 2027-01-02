// Citas en el chat (docs/02, sección 66) contra 20270101120000_citas_en_el_chat.sql.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta } from "./base-en-memoria";

let db: PGlite;
let ana: string;
let luis: string;
let diego: string;
let sofia: string;
beforeAll(async () => {
  db = await crearBase();
  const de = (n: string) => crearCuenta(db, { correo: `${n}@intralabs.ai`, nombre: n });
  [ana, luis, diego, sofia] = [await de("ana"), await de("luis"), await de("diego"), await de("sofia")];
});

const en = (horas: number) => new Date(Date.now() + horas * 3_600_000).toISOString();
const cita = (x: Record<string, unknown> = {}) => ({
  uid: randomUUID(), cancelada: false, organiza: "ana@intralabs.ai", creo: "ana@intralabs.ai", voy: false, titulo: "Arranque",
  invitados: ["ana@intralabs.ai", "Luis@intralabs.ai", "diego@intralabs.ai", "cliente@hotel.com"],
  inicia: en(24), termina: en(25), todo: false, repite: false, creada: en(0.01), ...x,
});
const anotar = async (uid: string, ...lista: object[]) => (await consultarComo<{ n: number }>(db, uid, "select public.anotar_citas($1::jsonb) as n", [JSON.stringify(lista)]))[0].n;
interface Fila { mensaje_id: string; cita: Record<string, unknown> }
const citas = (uid: string) => consultarComo<Fila>(db, uid, "select * from public.mis_citas()");
const chat = (uid: string) => consultarComo<{ id: string; otro_id: string; autor_id: string; texto: string; sin_leer: boolean }>(db, uid, "select * from public.mi_chat()");
const conTitulo = async (uid: string, t: string) => (await chat(uid)).filter((m) => m.texto.endsWith(t));

describe("66 · Una cita entre nosotros", () => {
  it("le llega a cada invitado del equipo en su chat con quien la hizo; al cliente y a los demás, no", async () => {
    const c = cita({ titulo: "Con cliente" });
    expect(await anotar(ana, c)).toBe(2);
    for (const quien of [luis, diego]) expect(await conTitulo(quien, "Con cliente")).toMatchObject([{ otro_id: ana, autor_id: ana, sin_leer: true }]);
    expect(await conTitulo(sofia, "Con cliente")).toEqual([]);
    expect(await citas(sofia)).toEqual([]);
    expect((await citas(luis)).map((t) => t.cita.titulo)).toContain("Con cliente");
  });

  it("una sola vez, la lea quien la lea; un invitado solo anota la suya", async () => {
    const c = cita({ titulo: "Una vez" });
    expect(await anotar(luis, c)).toBe(1);
    expect(await conTitulo(diego, "Una vez")).toEqual([]);
    expect(await anotar(ana, c)).toBe(1);
    expect(await anotar(luis, c)).toBe(0);
    expect(await conTitulo(luis, "Una vez")).toHaveLength(1);
    // Quien no está invitado no puede meterla en el chat de nadie.
    expect(await anotar(sofia, cita({ titulo: "Ajena" }))).toBe(0);
  });

  it("si cambia de hora, el mismo aviso lo dice; si se cancela, también, pero solo por quien la hizo", async () => {
    const c = cita({ titulo: "Cambia" });
    await anotar(ana, c);
    const inicia = en(48);
    expect(await anotar(ana, { ...c, titulo: "Cambiada", inicia, termina: en(49) })).toBe(0);
    const suya = async () => (await citas(luis)).find((t) => t.cita.titulo === "Cambiada")!.cita;
    expect(new Date((await suya()).inicia as string).toISOString()).toBe(inicia);
    await anotar(luis, { uid: c.uid, cancelada: true });
    expect((await suya()).cancelada).toBe(false);
    await anotar(ana, { uid: c.uid, cancelada: true });
    expect((await suya()).cancelada).toBe(true);
  });

  it("no avisa las de antes, las que ya pasaron ni las de gente de fuera; eliminada no regresa", async () => {
    expect(await anotar(ana, cita({ creada: en(-1) }), cita({ inicia: en(-3), termina: en(-2) }))).toBe(0);
    expect(await anotar(luis, cita({ organiza: "x@hotel.com", creo: "x@hotel.com" }))).toBe(0);
    const c = cita({ titulo: "Borrada" });
    await anotar(ana, c);
    const [m] = await conTitulo(luis, "Borrada");
    await consultarComo(db, ana, "select public.eliminar_mensaje($1)", [m.id]);
    expect(await anotar(ana, c)).toBe(0);
    expect(await conTitulo(luis, "Borrada")).toEqual([]);
  });

  it("nadie lee ni escribe la tabla directo", async () => {
    await expect(consultarComo(db, ana, "select * from public.invites")).rejects.toThrow(/permission denied/);
  });
});
