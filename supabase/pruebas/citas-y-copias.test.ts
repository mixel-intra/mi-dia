// Citas y copias en el chat (docs/02, secciones 66 y 67) contra 20270101120000_citas_y_copias.sql.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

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
const anotar = async (uid: string, ...citas: object[]) => (await consultarComo<{ n: number }>(db, uid, "select public.anotar_citas($1::jsonb) as n", [JSON.stringify(citas)]))[0].n;
interface Tarjeta { mensaje_id: string; cita: Record<string, unknown> | null; copia: Record<string, unknown> | null }
const tarjetas = (uid: string) => consultarComo<Tarjeta>(db, uid, "select * from public.mis_tarjetas()");
const chat = (uid: string) => consultarComo<{ id: string; otro_id: string; autor_id: string; texto: string; sin_leer: boolean }>(db, uid, "select * from public.mi_chat()");
const conTitulo = async (uid: string, t: string) => (await chat(uid)).filter((m) => m.texto.endsWith(t));

describe("66 · Una cita entre nosotros", () => {
  it("le llega a cada invitado del equipo en su chat con quien la hizo; al cliente y a los demás, no", async () => {
    const c = cita({ titulo: "Con cliente" });
    expect(await anotar(ana, c)).toBe(2);
    for (const quien of [luis, diego]) expect(await conTitulo(quien, "Con cliente")).toMatchObject([{ otro_id: ana, autor_id: ana, sin_leer: true }]);
    expect(await conTitulo(sofia, "Con cliente")).toEqual([]);
    expect(await tarjetas(sofia)).toEqual([]);
    expect((await tarjetas(luis)).map((t) => t.cita?.titulo)).toContain("Con cliente");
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

  it("si cambia de hora, la misma tarjeta lo dice; si se cancela, también, pero solo por quien la hizo", async () => {
    const c = cita({ titulo: "Cambia" });
    await anotar(ana, c);
    const inicia = en(48);
    expect(await anotar(ana, { ...c, titulo: "Cambiada", inicia, termina: en(49) })).toBe(0);
    const suya = async () => (await tarjetas(luis)).find((t) => t.cita?.titulo === "Cambiada")!.cita!;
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

async function pedida(de: string, para: string, titulo: string): Promise<string> {
  const id = randomUUID();
  await escribirComo(db, de, `insert into public.tasks (id, workspace_id, owner_id, created_by, position, title, notes, since_on, col)
     select $1, workspace_id, id, id, 0, $2, 'Con detalle', public.hoy(), 'todo' from public.users where id = $3`, [id, titulo, de]);
  await consultarComo(db, de, "select public.enviar_ficha($1, $2)", [id, para]);
  return id;
}
const copiar = (uid: string, id: string, a: string, si = true) => consultarComo(db, uid, "select public.copiar_ficha($1, $2, $3)", [id, a, si]);
const suCopia = async (uid: string, id: string) => (await tarjetas(uid)).find((t) => t.copia?.id === id)?.copia;
const alTanto = (uid: string, id: string) => consultarComo<{ user_id: string }>(db, uid, "select user_id from public.task_copies where task_id = $1", [id]);

describe("67 · Con copia", () => {
  it("le llega al chat con quien la pidió y dice en qué va; no entra a su tablero", async () => {
    const id = await pedida(ana, luis, "Servidor");
    await copiar(ana, id, diego);
    await copiar(ana, id, diego);
    expect(await conTitulo(diego, "Servidor")).toMatchObject([{ otro_id: ana, sin_leer: true }]);
    expect(await suCopia(diego, id)).toMatchObject({ titulo: "Servidor", notas: "Con detalle", para: luis, col: "inbox" });
    await escribirComo(db, luis, "update public.tasks set col = 'doing' where id = $1", [id]);
    expect(await suCopia(diego, id)).toMatchObject({ col: "doing" });
    expect(await consultarComo(db, diego, "select id from public.tasks where id = $1", [id])).toEqual([]);
    // Lo saben quien la pidió y quien la hace; los demás, no.
    for (const quien of [ana, luis, diego]) expect(await alTanto(quien, id)).toEqual([{ user_id: diego }]);
    expect(await alTanto(sofia, id)).toEqual([]);
    expect(await suCopia(sofia, id)).toBeUndefined();
  });

  it("solo copia quien la pidió, y no a sí mismo ni a quien la hace", async () => {
    const id = await pedida(ana, luis, "Mía");
    await expect(copiar(luis, id, diego)).rejects.toThrow("No existe ese pendiente");
    await expect(copiar(diego, id, sofia)).rejects.toThrow("No existe ese pendiente");
    for (const quien of [ana, luis]) await expect(copiar(ana, id, quien)).rejects.toThrow("no se le puede copiar");
    await expect(escribirComo(db, ana, "insert into public.task_copies select $1, $2, gen_random_uuid()", [id, diego])).rejects.toThrow(/permission denied/);
  });

  it("se puede quitar, con su mensaje; si se retira, deja de enseñar lo que dice", async () => {
    const id = await pedida(ana, luis, "Quitar");
    await copiar(ana, id, diego);
    await copiar(ana, id, diego, false);
    expect(await conTitulo(diego, "Quitar")).toEqual([]);
    expect(await alTanto(ana, id)).toEqual([]);
    await copiar(ana, id, diego);
    await consultarComo(db, ana, "select public.retirar_ficha($1)", [id]);
    expect(await suCopia(diego, id)).toEqual({ id, titulo: "Quitar", retirada: true });
  });
});
