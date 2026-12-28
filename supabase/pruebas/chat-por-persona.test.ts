// Un chat por persona (docs/02, sección 35) contra 20261227120000_chat_por_persona.sql, en PGlite.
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
const cerrar = (uid: string, id: string) =>
  escribirComo(db, uid, "update public.tasks set col = 'done', done_at = now(), done_on = public.hoy() where id = $1", [id]);
interface Mensaje {
  id: string;
  task_id: string | null;
  to_user: string | null;
}
const escribir = async (uid: string, otro: string, texto: string, tarea: string | null = null, responde: string | null = null) =>
  (await consultarComo<Mensaje>(db, uid, "select id, task_id, to_user from public.escribirle($1, $2, $3, $4)", [otro, texto, tarea, responde]))[0];
interface Fila {
  id: string;
  tipo: string;
  otro_id: string;
  autor_id: string;
  tarea_id: string | null;
  texto: string;
  responde_a: string | null;
  segundos: number | null;
  destacado: boolean;
  sin_leer: boolean;
  regreso: boolean;
}
const chat = (uid: string) => consultarComo<Fila>(db, uid, "select * from public.mi_chat()");
const uno = async (uid: string, id: string) => (await chat(uid)).find((f) => f.id === id);

describe("35 · Un chat por persona", () => {
  it("se escribe sin ficha; lo ven los dos y nadie más", async () => {
    const m = await escribir(eyder, lu, "¿Vienes a la junta?");
    expect(m).toMatchObject({ task_id: null, to_user: lu });
    expect(await uno(lu, m.id)).toMatchObject({ otro_id: eyder, autor_id: eyder, tarea_id: null, sin_leer: true });
    expect(await uno(eyder, m.id)).toMatchObject({ otro_id: lu, sin_leer: false });
    expect(await uno(david, m.id)).toBeUndefined();
    expect(await consultarComo(db, david, "select id from public.comments where id = $1", [m.id])).toEqual([]);
    expect(await consultarComo(db, lu, "select id from public.comments where id = $1", [m.id])).toHaveLength(1);
  });

  it("lo que ya estaba escrito en una ficha aparece en el chat, con lo que pasó", async () => {
    const id = await enviada(eyder, lu, "Factura", true);
    await escribirComo(db, eyder, "insert into public.comments (task_id, author_id, body) values ($1, $2, 'A mi nombre')", [id, eyder]);
    await cerrar(lu, id);
    const filas = (await chat(lu)).filter((f) => f.tarea_id === id);
    expect(filas.map((f) => f.tipo).sort()).toEqual(["fin", "mensaje", "pide"]);
    await consultarComo(db, eyder, "select public.dar_visto_bueno($1)", [id]);
    expect(await uno(lu, `ok-${id}`)).toMatchObject({ otro_id: eyder, autor_id: eyder });
  });

  it("responder un mensaje de una ficha es de esa ficha; no se responde lo ajeno", async () => {
    const id = await enviada(eyder, lu, "Artes");
    const m = await escribir(lu, eyder, "¿En qué tamaño?", id);
    const r = await escribir(eyder, lu, "Carta", null, m.id);
    expect(r).toMatchObject({ task_id: id, to_user: null });
    expect(await uno(lu, r.id)).toMatchObject({ responde_a: m.id, tarea_id: id });
    await expect(escribir(david, lu, "Yo opino", null, m.id)).rejects.toThrow(/No existe ese mensaje/);
    await expect(escribir(david, lu, "Yo opino", id)).rejects.toThrow(/No existe esa ficha/);
    await expect(escribir(eyder, david, "Mal", id)).rejects.toThrow(/No existe esa ficha/);
  });

  it("no se escribe vacío, a mí ni a alguien de fuera; directo a la tabla tampoco", async () => {
    await expect(escribir(eyder, lu, "   ")).rejects.toThrow(/Escribe algo/);
    await expect(escribir(eyder, eyder, "Hola")).rejects.toThrow(/no es de tu equipo/);
    await expect(escribir(eyder, randomUUID(), "Hola")).rejects.toThrow(/no es de tu equipo/);
    await expect(
      escribirComo(db, eyder, "insert into public.comments (to_user, author_id, body) values ($1, $2, 'x')", [lu, david]),
    ).rejects.toThrow(/permission denied/);
    await expect(consultarComo(db, null, "select * from public.mi_chat()")).rejects.toThrow(/permission denied/);
  });

  it("leer una ficha deja sin leer lo demás; leer el chat lo lee todo, solo para mí", async () => {
    const id = await enviada(lu, david, "Banner");
    const a = await escribir(david, lu, "¿Medidas?", id);
    const b = await escribir(david, lu, "Y otra cosa");
    await consultarComo(db, lu, "select public.leer_chat($1, $2)", [david, id]);
    expect((await uno(lu, a.id))!.sin_leer).toBe(false);
    expect((await uno(lu, b.id))!.sin_leer).toBe(true);
    await consultarComo(db, lu, "select public.leer_chat($1)", [david]);
    expect((await chat(lu)).filter((f) => f.otro_id === david && f.sin_leer)).toEqual([]);
    const c = await escribir(david, lu, "Una más");
    expect((await uno(lu, c.id))!.sin_leer).toBe(true);
    expect(await consultarComo(db, david, "select * from public.chat_reads")).toEqual([]);
  });

  it("«Visto»: sé hasta dónde me leyó, y nadie más lo sabe", async () => {
    type Visto = { otro_id: string; tarea_id: string | null; hasta: string };
    const vistos = (uid: string) => consultarComo<Visto>(db, uid, "select * from public.mis_vistos()");
    const id = await enviada(eyder, david, "Lona");
    await escribir(eyder, david, "¿Cómo vas?", id);
    expect((await vistos(eyder)).filter((v) => v.tarea_id === id)).toEqual([]);
    await consultarComo(db, david, "select public.leer_chat($1, $2)", [eyder, id]);
    expect((await vistos(eyder)).filter((v) => v.tarea_id === id)).toMatchObject([{ otro_id: david }]);
    expect((await vistos(eyder)).some((v) => v.otro_id === david && v.tarea_id === null)).toBe(false);
    await consultarComo(db, david, "select public.leer_chat($1)", [eyder]);
    expect((await vistos(eyder)).some((v) => v.otro_id === david && v.tarea_id === null)).toBe(true);
    expect((await vistos(lu)).some((v) => v.tarea_id === id)).toBe(false);
    // Lo mío no me lo dice a mí.
    expect((await vistos(david)).some((v) => v.otro_id === david)).toBe(false);
    await expect(consultarComo(db, null, "select * from public.mis_vistos()")).rejects.toThrow(/permission denied/);
  });

  it("lo escrito con Claude lo marca la base, y no se puede fingir ni quitar", async () => {
    const con = (claims: object, sql: string, p: unknown[]) =>
      db.transaction(async (tx) => {
        await tx.exec("set local role authenticated");
        await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: eyder, role: "authenticated", ...claims })]);
        return (await tx.query<{ id: string; by_claude: boolean }>(sql, p)).rows[0];
      });
    const directo = "select id, by_claude from public.escribirle($1, 'Hola')";
    const id = await enviada(eyder, lu, "Volantes");
    const enFicha = "insert into public.comments (task_id, author_id, body) values ($1, $2, 'Hola') returning id, by_claude";
    expect((await con({ client_id: "app-de-claude" }, directo, [lu])).by_claude).toBe(true);
    expect((await con({}, directo, [lu])).by_claude).toBe(false);
    expect((await con({ client_id: "app-de-claude" }, enFicha, [id, eyder])).by_claude).toBe(true);
    const mio = await con({}, enFicha, [id, eyder]);
    expect(mio.by_claude).toBe(false);
    await expect(escribirComo(db, eyder, "insert into public.comments (task_id, author_id, body, by_claude) values ($1, $2, 'x', true)", [id, eyder])).rejects.toThrow(/permission denied/);
    // Quien lo recibe también lo sabe.
    expect(await consultarComo(db, lu, "select id from public.comments where by_claude and author_id = $1", [eyder])).toHaveLength(2);
  });

  it("destacar es de cada quien y solo de lo que puedo leer", async () => {
    const m = await escribir(eyder, lu, "La clave del salón es la de siempre");
    await escribirComo(db, lu, "insert into public.message_stars (user_id, comment_id) values ($1, $2)", [lu, m.id]);
    expect((await uno(lu, m.id))!.destacado).toBe(true);
    expect((await uno(eyder, m.id))!.destacado).toBe(false);
    await expect(escribirComo(db, david, "insert into public.message_stars (user_id, comment_id) values ($1, $2)", [david, m.id])).rejects.toThrow(/row-level security/);
    await expect(escribirComo(db, david, "insert into public.message_stars (user_id, comment_id) values ($1, $2)", [lu, m.id])).rejects.toThrow(/row-level security/);
    await escribirComo(db, lu, "delete from public.message_stars where comment_id = $1", [m.id]);
    expect((await uno(lu, m.id))!.destacado).toBe(false);
  });

  it("una nota de voz directa la oyen los dos y nadie más", async () => {
    const [m] = await consultarComo<Mensaje>(db, eyder, "select id from public.escribirle($1, p_audio => $2, p_mime => 'audio/webm', p_segundos => 4)", [lu, "aG9sYQ=="]);
    expect(await uno(lu, m.id)).toMatchObject({ segundos: 4, texto: "Nota de voz" });
    expect(await consultarComo(db, lu, "select * from public.nota_de_voz($1)", [m.id])).toEqual([{ mime: "audio/webm", audio: "aG9sYQ==" }]);
    expect(await consultarComo(db, david, "select * from public.nota_de_voz($1)", [m.id])).toEqual([]);
    await expect(consultarComo(db, eyder, "select public.escribirle($1, p_audio => 'aG9sYQ==', p_mime => 'audio/webm', p_segundos => 121)", [lu])).rejects.toThrow(/2 minutos/);
  });

  it("«Le falta» marca el porqué; los demás mensajes no", async () => {
    const id = await enviada(eyder, lu, "Menú", true);
    await cerrar(lu, id);
    await consultarComo(db, eyder, "select public.regresar_ficha($1, 'Falta el postre')", [id]);
    await escribir(eyder, lu, "Gracias", id);
    const textos = (await chat(eyder)).filter((f) => f.tarea_id === id && f.tipo === "mensaje");
    expect(textos.map((f) => [f.texto, f.regreso])).toEqual([
      ["Gracias", false],
      ["Falta el postre", true],
    ]);
  });

  it("quien la envió corrige título, notas, fecha y si la revisa; nadie más", async () => {
    const id = await enviada(eyder, lu, "Cotizar");
    const editar = (uid: string, c: object) => consultarComo(db, uid, "select public.editar_enviada($1, $2::jsonb)", [id, JSON.stringify(c)]);
    await editar(eyder, { title: " Cotizar vuelos ", notes: "Dos personas", due_on: "2027-01-04", needs_ok: true });
    const leer = () => consultarComo(db, lu, "select title, notes, due_on::text, needs_ok, col from public.tasks where id = $1", [id]);
    expect(await leer()).toEqual([{ title: "Cotizar vuelos", notes: "Dos personas", due_on: "2027-01-04", needs_ok: true, col: "inbox" }]);
    await editar(eyder, { due_on: null });
    expect((await leer())[0]).toMatchObject({ title: "Cotizar vuelos", due_on: null });
    await expect(editar(eyder, { title: " " })).rejects.toThrow(/vacío/);
    await expect(editar(lu, { title: "Otra" })).rejects.toThrow(/No existe esa ficha/);
    await cerrar(lu, id);
    await expect(editar(eyder, { needs_ok: false })).rejects.toThrow(/Ya la terminó/);
  });
});
