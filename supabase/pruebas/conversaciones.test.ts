// Conversaciones (docs/02, sección 30) contra la migración 20261209200000_conversaciones.sql, en
// PGlite: de quién es el turno, despachar y pedir visto bueno desde quien recibe.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let eyder: string;
let lu: string;
let david: string;

beforeAll(async () => {
  db = await crearBase();
  eyder = await crearCuenta(db, { correo: "eyder@intralabs.ai", nombre: "Eyder Carrillo" });
  lu = await crearCuenta(db, { correo: "lu@intralabs.ai", nombre: "Lu" });
  david = await crearCuenta(db, { correo: "david@intralabs.ai", nombre: "David" });
});

async function enviada(de: string, para: string, titulo: string, vistoBueno = false): Promise<string> {
  const id = randomUUID();
  await escribirComo(
    db,
    de,
    `insert into public.tasks (id, workspace_id, owner_id, created_by, position, title, since_on, col)
     select $1, workspace_id, id, id, 0, $2, public.hoy(), 'todo' from public.users where id = $3`,
    [id, titulo, de],
  );
  await consultarComo(db, de, "select public.enviar_ficha($1, $2, $3)", [id, para, vistoBueno]);
  return id;
}
const comentar = (uid: string, id: string, texto: string) =>
  escribirComo(db, uid, "insert into public.comments (task_id, author_id, body) values ($1, $2, $3)", [id, uid, texto]);
const cerrar = (uid: string, id: string) =>
  escribirComo(db, uid, "update public.tasks set col = 'done', done_at = now(), done_on = public.hoy() where id = $1", [id]);
interface Fila {
  task_id: string;
  otro_nombre: string;
  enviada: boolean;
  body: string;
  te_toca: boolean;
}
const hilos = async (uid: string, id: string) =>
  consultarComo<Fila>(db, uid, "select task_id, otro_nombre, enviada, body, te_toca from public.mis_conversaciones() where task_id = $1", [id]);

describe("30 · De quién es el turno", () => {
  it("sin mensajes no hay conversación", async () => {
    const id = await enviada(eyder, lu, "Sin mensajes");
    expect(await hilos(eyder, id)).toEqual([]);
    expect(await hilos(lu, id)).toEqual([]);
  });

  it("le toca a quien no escribió el último mensaje; el otro espera", async () => {
    const id = await enviada(eyder, lu, "Factura");
    await comentar(eyder, id, "¿A nombre de quién?");
    expect(await hilos(lu, id)).toEqual([{ task_id: id, otro_nombre: "Eyder Carrillo", enviada: false, body: "¿A nombre de quién?", te_toca: true }]);
    expect(await hilos(eyder, id)).toEqual([{ task_id: id, otro_nombre: "Lu", enviada: true, body: "¿A nombre de quién?", te_toca: false }]);
    await comentar(lu, id, "Al tuyo");
    expect((await hilos(lu, id))[0].te_toca).toBe(false);
    expect((await hilos(eyder, id))[0]).toMatchObject({ body: "Al tuyo", te_toca: true });
  });

  it("leerla no la quita; despacharla sí, para los dos, y vuelve si escriben otra vez", async () => {
    const id = await enviada(eyder, lu, "Artes");
    await comentar(lu, id, "Gracias, quedó");
    await escribirComo(db, eyder, "insert into public.comment_reads (task_id, user_id, last_read_at) values ($1, $2, now())", [id, eyder]);
    expect((await hilos(eyder, id))[0].te_toca).toBe(true);
    await consultarComo(db, eyder, "select public.despachar_conversacion($1)", [id]);
    expect(await hilos(eyder, id)).toEqual([]);
    expect(await hilos(lu, id)).toEqual([]);
    await comentar(lu, id, "Oye, una cosa más");
    expect((await hilos(eyder, id))[0]).toMatchObject({ body: "Oye, una cosa más", te_toca: true });
  });

  it("nadie ve ni despacha conversaciones ajenas; sin sesión, nada", async () => {
    const id = await enviada(eyder, lu, "Privada");
    await comentar(eyder, id, "Solo entre nosotros");
    expect(await hilos(david, id)).toEqual([]);
    await expect(consultarComo(db, david, "select public.despachar_conversacion($1)", [id])).rejects.toThrow(/No existe esa conversación/);
    await expect(consultarComo(db, null, "select * from public.mis_conversaciones()")).rejects.toThrow(/permission denied/);
    await expect(consultarComo(db, null, "select public.despachar_conversacion($1)", [id])).rejects.toThrow(/permission denied/);
  });
});

describe("30 · Pedir visto bueno desde quien recibe", () => {
  const faltaOk = (id: string) => consultarComo<{ falta_ok: boolean; leido: boolean }>(db, eyder, "select falta_ok, leido from public.mis_avisos() where task_id = $1 and kind = 'done'", [id]);

  it("cerré algo que no lo pedía: lo pido y a quien lo envió le sale «falta tu visto bueno»", async () => {
    const id = await enviada(eyder, lu, "Reporte");
    await cerrar(lu, id);
    await escribirComo(db, eyder, "update public.notifications set read_at = now() where user_id = $1 and task_id = $2", [eyder, id]);
    await consultarComo(db, lu, "select public.pedir_visto_bueno($1)", [id]);
    expect(await consultarComo(db, lu, "select needs_ok, ok_at from public.tasks where id = $1", [id])).toEqual([{ needs_ok: true, ok_at: null }]);
    expect(await faltaOk(id)).toEqual([{ falta_ok: true, leido: false }]);
    // Y se responde como cualquier visto bueno.
    await consultarComo(db, eyder, "select public.dar_visto_bueno($1)", [id]);
    expect((await consultarComo<{ ok_at: string | null }>(db, lu, "select ok_at from public.tasks where id = $1", [id]))[0].ok_at).not.toBeNull();
  });

  it("solo sobre algo que me enviaron y ya cerré", async () => {
    const abierta = await enviada(eyder, lu, "Abierta");
    await expect(consultarComo(db, lu, "select public.pedir_visto_bueno($1)", [abierta])).rejects.toThrow(/Primero ciérrala/);
    await expect(consultarComo(db, david, "select public.pedir_visto_bueno($1)", [abierta])).rejects.toThrow(/No existe esa ficha/);
    await expect(consultarComo(db, eyder, "select public.pedir_visto_bueno($1)", [abierta])).rejects.toThrow(/No existe esa ficha/);
    await expect(consultarComo(db, null, "select public.pedir_visto_bueno($1)", [abierta])).rejects.toThrow(/permission denied/);
  });
});

describe("31 · «Visto» y la campana sin mensajes", () => {
  const visto = async (uid: string | null, id: string) => (await consultarComo<{ v: string | null }>(db, uid, "select public.visto_hasta($1) as v", [id]))[0].v;

  it("sé hasta dónde leyó la otra persona, al abrirla o al despacharla; un tercero no", async () => {
    const id = await enviada(eyder, lu, "Con visto");
    await comentar(eyder, id, "¿Va?");
    expect(await visto(eyder, id)).toBeNull();
    await consultarComo(db, lu, "select public.despachar_conversacion($1)", [id]);
    expect(await visto(eyder, id)).not.toBeNull();
    // Lu ve lo mío, no lo suyo; David, nada.
    expect(await visto(lu, id)).toBeNull();
    expect(await visto(david, id)).toBeNull();
    await expect(visto(null, id)).rejects.toThrow(/permission denied/);
  });

  it("un mensaje ya no sale en la campana, pero sí en Conversaciones", async () => {
    const id = await enviada(eyder, lu, "Sin campana");
    await comentar(eyder, id, "Hola");
    const avisos = await consultarComo<{ kind: string }>(db, lu, "select kind from public.mis_avisos() where task_id = $1", [id]);
    expect(avisos.map((a) => a.kind)).toEqual(["new"]);
    expect((await hilos(lu, id))[0].te_toca).toBe(true);
  });
});
