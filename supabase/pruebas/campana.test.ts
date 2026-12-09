// Fase 5: la campana (docs/04-notificaciones.md) contra la migración 20261202015418_campana.sql,
// en PGlite. Eyder envía y recibe; David y Lou son la otra parte. Cada operación corre como la
// API de Supabase (rol `authenticated`, auth.uid() de esa cuenta).
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { relojDe } from "../../src/lib/tablero/fechas";
import { filaEditable } from "../../src/lib/tablero/filas";
import { crear } from "../../src/lib/tablero/reglas";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let eyder: string;
let david: string;
let lou: string;

beforeAll(async () => {
  db = await crearBase();
  eyder = await crearCuenta(db, { correo: "eyder@intralabs.ai", nombre: "Eyder Carrillo" });
  david = await crearCuenta(db, { correo: "david@intralabs.ai", nombre: "David" });
  lou = await crearCuenta(db, { correo: "lou@intralabs.ai", nombre: "Lou" });
});

async function nuevaFicha(uid: string, titulo: string): Promise<string> {
  const ficha = crear([], { id: randomUUID(), col: "todo", title: titulo }, relojDe("America/Merida"))!.despues[0];
  const datos: Record<string, unknown> = { id: ficha.id, owner_id: uid, created_by: uid, ...filaEditable(ficha) };
  const columnas = Object.keys(datos);
  await escribirComo(
    db,
    uid,
    `insert into public.tasks (workspace_id, ${columnas.join(", ")})
     select workspace_id, ${columnas.map((_, i) => `$${i + 1}`).join(", ")} from public.users where id = $${columnas.length + 1}`,
    [...Object.values(datos), uid],
  );
  return ficha.id;
}

async function enviada(de: string, para: string, titulo: string): Promise<string> {
  const id = await nuevaFicha(de, titulo);
  await consultarComo(db, de, "select public.enviar_ficha($1, $2)", [id, para]);
  return id;
}

const mover = (uid: string, id: string, col: string) =>
  escribirComo(
    db,
    uid,
    col === "done"
      ? "update public.tasks set col = 'done', done_at = now(), done_on = current_date where id = $1"
      : "update public.tasks set col = $2::public.task_col, done_at = null, done_on = null where id = $1",
    col === "done" ? [id] : [id, col],
  );
const comentar = (uid: string, id: string, texto: string) =>
  escribirComo(db, uid, "insert into public.comments (task_id, author_id, body) values ($1, $2, $3)", [id, uid, texto]);

interface Aviso {
  kind: string;
  task_id: string;
  actor_id: string;
  body: string | null;
  to_col: string | null;
  titulo: string;
}
const avisos = (uid: string) => consultarComo<Aviso>(db, uid, "select kind, task_id, actor_id, body, to_col, titulo from public.mis_avisos() where not leido");
const de = (lista: Aviso[], id: string) => lista.filter((a) => a.task_id === id);
const marcarTodo = (uid: string) =>
  escribirComo(db, uid, "update public.notifications set read_at = now() where user_id = $1 and read_at is null", [uid]);

describe("04 · Casos de prueba", () => {
  it("David da un toque → Eyder recibe el aviso rojo del toque (y el de «te envió un pendiente»)", async () => {
    await marcarTodo(eyder);
    const id = await enviada(david, eyder, "Aprobar el presupuesto de pauta");
    await consultarComo(db, david, "select public.dar_toque($1)", [id]);
    const lista = de(await avisos(eyder), id);
    expect(lista.map((a) => a.kind).sort()).toEqual(["new", "nudge"]);
    expect(lista.find((a) => a.kind === "nudge")).toMatchObject({ actor_id: david, titulo: "Aprobar el presupuesto de pauta" });
  });

  it("David termina un pendiente que Eyder le mandó → Eyder recibe «done»", async () => {
    const id = await enviada(eyder, david, "Reporte de leads de la semana");
    await mover(david, id, "done");
    expect(de(await avisos(eyder), id)).toEqual([
      { kind: "done", task_id: id, actor_id: david, body: null, to_col: null, titulo: "Reporte de leads de la semana" },
    ]);
  });

  it("Lou pasa un pendiente de Recibidos a Hoy → Eyder: «status» a Hoy; recién enviado en Recibidos no genera status", async () => {
    const id = await enviada(eyder, lou, "Enviar accesos del pixel");
    expect(de(await avisos(eyder), id)).toEqual([]);
    await mover(lou, id, "doing");
    expect(de(await avisos(eyder), id)).toMatchObject([{ kind: "status", to_col: "doing", actor_id: lou }]);
  });

  it("«Marcar todo como visto» deja la campana en cero", async () => {
    await enviada(david, eyder, "Otra más");
    expect((await avisos(eyder)).length).toBeGreaterThan(0);
    await marcarTodo(eyder);
    expect(await avisos(eyder)).toEqual([]);
  });
});

describe("Sin duplicados y cuándo se da por visto", () => {
  it("un solo «status» vivo por pendiente: el último cambio reemplaza al anterior; Hecho lo cambia por «done»", async () => {
    const id = await enviada(eyder, lou, "Contrato de iguala");
    await mover(lou, id, "todo");
    await mover(lou, id, "doing");
    await mover(lou, id, "review");
    expect(de(await avisos(eyder), id)).toMatchObject([{ kind: "status", to_col: "review" }]);
    await mover(lou, id, "done");
    expect(de(await avisos(eyder), id).map((a) => a.kind)).toEqual(["done"]);
  });

  it("un solo comment/reply vivo por pendiente, con el último mensaje; los toques no son mensajes", async () => {
    const id = await enviada(eyder, david, "Copy de diciembre");
    await comentar(eyder, id, "¿Cómo vas?");
    await comentar(eyder, id, "El cliente ya preguntó");
    expect(de(await avisos(david), id).filter((a) => a.kind === "comment")).toMatchObject([{ body: "El cliente ya preguntó", actor_id: eyder }]);
    await comentar(david, id, "Hoy queda");
    expect(de(await avisos(eyder), id)).toMatchObject([{ kind: "reply", body: "Hoy queda", actor_id: david, titulo: "Copy de diciembre" }]);
    await consultarComo(db, eyder, "select public.dar_toque($1)", [id]);
    expect(de(await avisos(david), id).filter((a) => a.kind === "comment")).toHaveLength(1);
  });

  it("mover la recibida da por visto «te envió un pendiente»", async () => {
    const id = await enviada(david, eyder, "Revisar la propuesta");
    expect(de(await avisos(eyder), id).map((a) => a.kind)).toEqual(["new"]);
    await mover(eyder, id, "doing");
    expect(de(await avisos(eyder), id)).toEqual([]);
  });

  it("retirar borra los avisos de ese pendiente", async () => {
    const id = await enviada(eyder, david, "Fotos del equipo");
    await comentar(eyder, id, "¿Te late el viernes?");
    expect(de(await avisos(david), id).length).toBe(2);
    await consultarComo(db, eyder, "select public.retirar_ficha($1)", [id]);
    expect(de(await avisos(david), id)).toEqual([]);
  });

  it("ni el avance ni el estatus de texto generan aviso", async () => {
    const id = await enviada(eyder, david, "Creativos de diciembre");
    await mover(david, id, "doing");
    await marcarTodo(eyder);
    await consultarComo(db, david, "select * from public.cambiar_avance($1, 40)", [id]);
    await consultarComo(db, david, "select * from public.cambiar_estatus($1, 'Ya casi')", [id]);
    expect(de(await avisos(eyder), id)).toEqual([]);
  });
});

// Paquete 1, punto 11: lo leído no desaparece (migración *_avisos_con_historial.sql).
describe("Avisos con historial", () => {
  interface Fila {
    kind: string;
    task_id: string;
    leido: boolean;
  }
  const todos = (uid: string) => consultarComo<Fila>(db, uid, "select kind, task_id, leido from public.mis_avisos()");

  it("con 5 avisos nuevos, «Marcar todo como leído»: quedan 0 nuevos y los 5 aparecen como leídos", async () => {
    await marcarTodo(lou);
    const antes = (await todos(lou)).filter((a) => a.leido).length;
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) ids.push(await enviada(eyder, lou, `Para Lou ${i}`));
    expect((await todos(lou)).filter((a) => !a.leido)).toHaveLength(5);
    await marcarTodo(lou);
    const despues = await todos(lou);
    expect(despues.filter((a) => !a.leido)).toEqual([]);
    expect(despues.filter((a) => a.leido && ids.includes(a.task_id))).toHaveLength(5);
    expect(despues.filter((a) => a.leido)).toHaveLength(antes + 5);
  });

  it("los leídos van de la más reciente a la más vieja", async () => {
    const lista = await consultarComo<{ created_at: string }>(db, lou, "select created_at from public.mis_avisos() where leido");
    const fechas = lista.map((a) => Date.parse(a.created_at));
    expect(fechas).toEqual([...fechas].sort((a, b) => b - a));
  });

  it("un aviso leído vuelve a salir como nuevo si su condición revive: otro comentario es otro aviso", async () => {
    const id = await enviada(eyder, lou, "Con dos comentarios");
    await comentar(eyder, id, "Primero");
    await marcarTodo(lou);
    await comentar(eyder, id, "Segundo");
    const lista = (await todos(lou)).filter((a) => a.task_id === id && a.kind === "comment");
    expect(lista.map((a) => a.leido).sort()).toEqual([false, true]);
  });

  it("se muestran 20 leídos a lo mucho y se guardan 40 por persona: se borran los leídos más viejos", async () => {
    const nueva = await crearCuenta(db, { correo: "mixel@intralabs.ai", nombre: "Mixel" });
    for (let i = 0; i < 45; i++) {
      await enviada(eyder, nueva, `Aviso ${i}`);
      await marcarTodo(nueva);
    }
    expect((await todos(nueva)).filter((a) => a.leido)).toHaveLength(20);
    const { rows } = await db.query<{ n: number }>("select count(*)::int as n from public.notifications where user_id = $1", [nueva]);
    expect(rows[0].n).toBe(40);
    // Un aviso nuevo nunca se borra por el tope.
    const viva = await enviada(eyder, nueva, "La nueva");
    expect((await todos(nueva)).filter((a) => !a.leido).map((a) => a.task_id)).toEqual([viva]);
  });

  it("«falta tu visto bueno» sigue como nuevo aunque ya lo vi, y pasa a leído al responder", async () => {
    const id = await nuevaFicha(eyder, "Con visto bueno");
    await consultarComo(db, eyder, "select public.enviar_ficha($1, $2, true)", [id, david]);
    await mover(david, id, "done");
    await marcarTodo(eyder);
    expect((await todos(eyder)).filter((a) => a.task_id === id)).toMatchObject([{ kind: "done", leido: false }]);
    await consultarComo(db, eyder, "select public.dar_visto_bueno($1)", [id]);
    expect((await todos(eyder)).filter((a) => a.task_id === id)).toMatchObject([{ kind: "done", leido: true }]);
  });
});

describe("El aviso dice quién", () => {
  it("mis_avisos() trae el nombre de quien lo provocó", async () => {
    const id = await enviada(eyder, lou, "Con nombre");
    const filas = await consultarComo<{ actor_nombre: string }>(db, lou, "select actor_nombre from public.mis_avisos() where task_id = $1", [id]);
    expect(filas).toEqual([{ actor_nombre: "Eyder Carrillo" }]);
  });
});

describe("Permisos", () => {
  it("nadie ve ni marca los avisos de otro, ni los crea a mano", async () => {
    const id = await enviada(david, eyder, "Solo para Eyder");
    expect(de(await avisos(lou), id)).toEqual([]);
    expect(await consultarComo(db, lou, "select * from public.notifications where task_id = $1", [id])).toEqual([]);
    expect(await escribirComo(db, lou, "update public.notifications set read_at = now() where task_id = $1", [id])).toBe(0);
    await expect(
      escribirComo(db, lou, "insert into public.notifications (user_id, kind, task_id, actor_id) values ($1, 'new', $2, $3)", [eyder, id, lou]),
    ).rejects.toThrow(/row-level security|permission denied/);
    await expect(consultarComo(db, null, "select * from public.mis_avisos()")).rejects.toThrow(/permission denied/);
  });

  it("los avisos están en la publicación de tiempo real", async () => {
    const { rows } = await db.query<{ tablename: string }>(
      "select tablename from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'notifications'",
    );
    expect(rows).toHaveLength(1);
  });
});
