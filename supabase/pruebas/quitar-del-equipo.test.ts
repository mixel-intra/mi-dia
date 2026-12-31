// Quitar a una persona con todo lo suyo (docs/02, sección 59) contra 20261231220000_quitar_del_equipo.sql.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta } from "./base-en-memoria";

let db: PGlite;
let ana: string;
let luis: string;
let diego: string;
let sofia: string;
const g = randomUUID();
const chico = randomUUID();

const rpc = <T = Record<string, unknown>>(uid: string, sql: string, p: unknown[] = []) => consultarComo<T>(db, uid, `select * from ${sql}`, p);
const valor = async (sql: string, p: unknown[] = []) => (await db.query<{ v: unknown }>(sql, p)).rows.map((f) => f.v);
const ficha = async (uid: string, titulo: string) =>
  (await db.query<{ id: string }>(
    "insert into public.tasks (workspace_id, owner_id, created_by, title, col, position) select workspace_id, id, id, $2, 'todo', 1000 from public.users where id = $1 returning id",
    [uid, titulo])).rows[0].id;
const enviada = async (de: string, para: string, titulo: string) => {
  const id = await ficha(de, titulo);
  await rpc(de, "public.enviar_ficha($1, $2)", [id, para]);
  return id;
};

/** Dónde sigue su id: en cualquier columna de cualquier tabla, también dentro de listas y JSON. */
async function rastros(id: string) {
  const { rows } = await db.query<{ tabla: string }>(
    "select format('%I.%I', schemaname, tablename) as tabla from pg_tables where schemaname in ('public', 'auth')");
  const hay: string[] = [];
  for (const { tabla } of rows) {
    const [n] = await valor(`select count(*)::int as v from ${tabla} t where t::text like $1`, [`%${id}%`]);
    if (n) hay.push(tabla);
  }
  return hay;
}

beforeAll(async () => {
  db = await crearBase();
  ana = await crearCuenta(db, { correo: "ana@intralabs.ai", nombre: "Ana Ríos" });
  luis = await crearCuenta(db, { correo: "luis@intralabs.ai", nombre: "Luis Peña" });
  diego = await crearCuenta(db, { correo: "diego@intralabs.ai", nombre: "Diego Lara" });
  sofia = await crearCuenta(db, { correo: "sofia@intralabs.ai", nombre: "Sofía Méndez" });
});

it("59 · se va todo lo suyo y no queda rastro; lo de los demás sigue igual", async () => {
  // De Diego: propia, enviada y recibida, con plática y un toque.
  await ficha(diego, "Propia de Diego");
  const suya = await enviada(diego, ana, "Diego se la envió a Ana");
  const recibida = await enviada(ana, diego, "Ana se la envió a Diego");
  await rpc(ana, "public.escribirle($1, 'Hola')", [diego]);
  await rpc(diego, "public.escribirle($1, 'Qué tal')", [ana]);
  // De los demás.
  const ajena = await enviada(ana, luis, "De Ana para Luis");
  const [{ id: mensaje }] = await rpc<{ id: string }>(ana, "public.escribirle($1, 'Sin Diego')", [luis]);
  await db.query("update public.tasks set created_by = $1 where id = $2", [diego, ajena]);
  const esperaOk = await ficha(luis, "Luis le pidió visto bueno a Diego");
  await db.query("update public.tasks set col = 'done', done_on = current_date, done_at = now(), needs_ok = true, ok_by = $1 where id = $2", [diego, esperaOk]);
  // Grupos: uno con más gente y otro donde solo queda él.
  await rpc(ana, "public.crear_grupo($1, 'Diseño', $2)", [g, [luis, diego]]);
  const [{ id: enGrupo }] = await rpc<{ id: string }>(ana, "public.escribir_en_grupo($1, 'Va @Diego', null, $2)", [g, [diego, luis]]);
  await rpc(diego, "public.escribir_en_grupo($1, 'Voy', $2)", [g, enGrupo]);
  await rpc(diego, "public.reaccionar($1, '👍')", [enGrupo]);
  await rpc(luis, "public.reaccionar($1, '🎉')", [enGrupo]);
  await rpc(diego, "public.crear_grupo($1, 'Chico', $2)", [chico, [ana, luis]]);
  await rpc(ana, "public.salir_del_grupo($1)", [chico]);
  await rpc(luis, "public.salir_del_grupo($1)", [chico]);
  await rpc(luis, "public.agregar_al_grupo($1, $2)", [g, [sofia]]);
  await db.query("insert into public.group_events (group_id, author_id, what) values ($1, $2, $3)", [g, ana, JSON.stringify({ que: "agrego", a: [diego, sofia] })]);
  await db.query("insert into public.chat_prefs (user_id, pinned, muted) values ($1, array[$2, $3]::uuid[], array[$2]::uuid[]), ($2, '{}', '{}')", [ana, diego, luis]);

  await db.query("select privado.quitar_del_equipo('DIEGO@intralabs.ai')");

  expect(await rastros(diego)).toEqual([]);
  expect(await valor("select id as v from public.tasks where id = any ($1)", [[suya, recibida]])).toEqual([]);
  expect(await valor("select owner_id as v from public.tasks where id = $1 and sent_by = $2 and created_by = owner_id", [ajena, ana])).toEqual([luis]);
  expect(await valor("select needs_ok as v from public.tasks where id = $1 and col = 'done'", [esperaOk])).toEqual([false]);
  expect(await valor("select body as v from public.comments where id = $1", [mensaje])).toEqual(["Sin Diego"]);
  expect(await valor("select reactions as v from public.comments where id = $1", [enGrupo])).toEqual([{ [luis]: "🎉" }]);
  expect(await valor("select mentions as v from public.comments where id = $1", [enGrupo])).toEqual([[luis]]);
  expect((await valor("select user_id as v from public.group_members where group_id = $1", [g])).sort()).toEqual([ana, luis, sofia].sort());
  expect(await valor("select id as v from public.groups where id = $1", [chico])).toEqual([]);
  expect(await valor("select pinned as v from public.chat_prefs where user_id = $1", [ana])).toEqual([[luis]]);
  // Los demás siguen usando la app.
  await rpc(luis, "public.escribir_en_grupo($1, 'Seguimos')", [g]);
  expect((await rpc<{ texto: string }>(ana, "public.mis_grupos_chat()")).map((f) => f.texto)).toContain("Seguimos");
});

it("59 · un correo que no está no borra nada, y desde la app no se puede", async () => {
  const antes = await valor("select count(*)::int as v from public.users");
  await expect(db.query("select privado.quitar_del_equipo('nadie@intralabs.ai')")).rejects.toThrow("Nadie del equipo tiene ese correo");
  await expect(rpc(ana, "privado.quitar_del_equipo('luis@intralabs.ai')")).rejects.toThrow(/permission denied/);
  expect(await valor("select count(*)::int as v from public.users")).toEqual(antes);
});
