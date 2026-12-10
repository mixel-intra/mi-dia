// Paquete 1, bloque 3 (puntos 7, 8 y 9) contra la migración *_enviados_y_tarjetas.sql, en PGlite.
// Eyder envía; Ana recibe; Lou es un tercero. Cada operación corre como la API de Supabase
// (rol `authenticated`, auth.uid() de esa cuenta).
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let eyder: string;
let ana: string;
let lou: string;

beforeAll(async () => {
  db = await crearBase();
  eyder = await crearCuenta(db, { correo: "eyder@intralabs.ai", nombre: "Eyder Carrillo" });
  ana = await crearCuenta(db, { correo: "ana@intralabs.ai", nombre: "Ana Ríos" });
  lou = await crearCuenta(db, { correo: "lou@intralabs.ai", nombre: "Lou" });
});

async function nuevaFicha(uid: string, titulo: string, col = "todo"): Promise<string> {
  const id = randomUUID();
  await escribirComo(
    db,
    uid,
    `insert into public.tasks (id, workspace_id, owner_id, created_by, position, title, since_on, col)
     select $1, workspace_id, id, id, 0, $2, public.hoy(), $4::public.task_col from public.users where id = $3`,
    [id, titulo, uid, col],
  );
  return id;
}

async function enviada(titulo: string, vistoBueno: boolean | null = true): Promise<string> {
  const id = await nuevaFicha(eyder, titulo);
  if (vistoBueno === null) await consultarComo(db, eyder, "select public.enviar_ficha($1, $2)", [id, ana]);
  else await consultarComo(db, eyder, "select public.enviar_ficha($1, $2, $3)", [id, ana, vistoBueno]);
  return id;
}

const mover = (uid: string, id: string, col: string) =>
  escribirComo(
    db,
    uid,
    col === "done"
      ? "update public.tasks set col = 'done', done_at = now(), done_on = public.hoy() where id = $1"
      : "update public.tasks set col = $2::public.task_col, done_at = null, done_on = null where id = $1",
    col === "done" ? [id] : [id, col],
  );

interface Aviso {
  kind: string;
  task_id: string;
  actor_id: string;
  falta_ok: boolean;
}
const avisos = async (uid: string, id: string) =>
  (await consultarComo<Aviso>(db, uid, "select kind, task_id, actor_id, falta_ok from public.mis_avisos() where not leido")).filter((a) => a.task_id === id);
const marcarTodo = (uid: string) =>
  escribirComo(db, uid, "update public.notifications set read_at = now() where user_id = $1 and read_at is null", [uid]);
const enviado = async (id: string) =>
  (await consultarComo<{ id: string; col: string; needs_ok: boolean; ok_at: string | null; progress_from: number | null; progress_from_on: string | null }>(
    db,
    eyder,
    "select id, col, needs_ok, ok_at, progress_from, progress_from_on::text from public.enviados()",
  )).find((e) => e.id === id);
const fichaDe = async (uid: string, id: string) =>
  (await consultarComo<{ col: string; position: number; done_on: string | null; needs_ok: boolean; ok_at: string | null }>(
    db,
    uid,
    "select col, position, done_on::text, needs_ok, ok_at from public.tasks where id = $1",
    [id],
  ))[0];

describe("Paquete 1 · 7. Visto bueno", () => {
  it("enviar con «Pedir mi visto bueno» lo deja pedido; sin el dato (la app anterior), no", async () => {
    const con = await enviada("Con visto bueno");
    const sin = await enviada("Sin visto bueno", null);
    expect((await enviado(con))?.needs_ok).toBe(true);
    expect((await enviado(sin))?.needs_ok).toBe(false);
    expect((await fichaDe(ana, con)).needs_ok).toBe(true);
  });

  it("nadie se pone ni se quita el visto bueno editando la ficha", async () => {
    const id = await enviada("No se edita directo");
    await expect(escribirComo(db, ana, "update public.tasks set needs_ok = false where id = $1", [id])).rejects.toThrow(/permission denied/);
    await expect(escribirComo(db, ana, "update public.tasks set ok_at = now() where id = $1", [id])).rejects.toThrow(/permission denied/);
  });

  it("Ana la cierra → a Eyder le llega el aviso con «falta tu visto bueno» y se queda aunque lo marque visto", async () => {
    const id = await enviada("Cerrar con visto bueno");
    await mover(ana, id, "doing");
    await mover(ana, id, "done");
    expect(await avisos(eyder, id)).toEqual([{ kind: "done", task_id: id, actor_id: ana, falta_ok: true }]);
    await marcarTodo(eyder);
    expect(await avisos(eyder, id)).toEqual([{ kind: "done", task_id: id, actor_id: ana, falta_ok: true }]);
  });

  it("sin visto bueno pedido, el aviso de terminado es el de siempre y se va al verlo", async () => {
    const id = await enviada("Cerrar sin visto bueno", false);
    await mover(ana, id, "done");
    expect(await avisos(eyder, id)).toEqual([{ kind: "done", task_id: id, actor_id: ana, falta_ok: false }]);
    await marcarTodo(eyder);
    expect(await avisos(eyder, id)).toEqual([]);
  });

  it("«Sí, quedó»: se marca, el aviso pasa a visto y queda en el historial de Ana", async () => {
    const id = await enviada("Dar visto bueno");
    await mover(ana, id, "done");
    await consultarComo(db, eyder, "select public.dar_visto_bueno($1)", [id]);
    expect((await enviado(id))?.ok_at).not.toBeNull();
    expect(await avisos(eyder, id)).toEqual([]);
    const historial = await consultarComo<{ text: string; col: string }>(db, ana, "select text, col from public.task_log where task_id = $1", [id]);
    expect(historial).toEqual([{ text: "Eyder dio el visto bueno", col: "done" }]);
    // Una sola vez.
    await expect(consultarComo(db, eyder, "select public.dar_visto_bueno($1)", [id])).rejects.toThrow(/no espera tu visto bueno/);
  });

  it("«Regresarlo»: vuelve arriba del Hoy de Ana con el comentario, y a Eyder no le avisa de su propio movimiento", async () => {
    const otra = await nuevaFicha(ana, "Ya en Hoy", "doing");
    const id = await enviada("Regresar");
    await mover(ana, id, "done");
    // Sin decir qué le falta no se regresa.
    await expect(consultarComo(db, eyder, "select public.regresar_ficha($1, $2)", [id, "   "])).rejects.toThrow(/Di qué le falta/);
    await consultarComo(db, eyder, "select public.regresar_ficha($1, $2)", [id, "Falta el anexo."]);
    const f = await fichaDe(ana, id);
    expect(f.col).toBe("doing");
    expect(f.done_on).toBeNull();
    expect(f.needs_ok).toBe(true);
    expect(f.ok_at).toBeNull();
    expect(f.position).toBeLessThan((await fichaDe(ana, otra)).position);
    const mensajes = await consultarComo<{ author_id: string; body: string }>(db, ana, "select author_id, body from public.comments where task_id = $1", [id]);
    expect(mensajes).toEqual([{ author_id: eyder, body: "Falta el anexo." }]);
    expect(await avisos(eyder, id)).toEqual([]);
    // El motivo le llega como conversación que le toca, no en la campana (decisión 197).
    expect((await avisos(ana, id)).map((a) => a.kind)).not.toContain("comment");
    expect(await consultarComo(db, ana, "select body, te_toca from public.mis_conversaciones() where task_id = $1", [id])).toEqual([{ body: "Falta el anexo.", te_toca: true }]);
    // Ana la cierra otra vez: se vuelve a preguntar.
    await mover(ana, id, "done");
    expect(await avisos(eyder, id)).toEqual([{ kind: "done", task_id: id, actor_id: ana, falta_ok: true }]);
  });

  it("solo el remitente responde, solo si lo pidió y solo con la ficha en Hecho", async () => {
    const id = await enviada("Permisos del visto bueno");
    await expect(consultarComo(db, eyder, "select public.dar_visto_bueno($1)", [id])).rejects.toThrow(/no espera tu visto bueno/);
    await expect(consultarComo(db, eyder, "select public.regresar_ficha($1, $2)", [id, "Falta el anexo."])).rejects.toThrow(/no espera tu visto bueno/);

    await mover(ana, id, "done");
    for (const uid of [ana, lou]) {
      await expect(consultarComo(db, uid, "select public.dar_visto_bueno($1)", [id])).rejects.toThrow(/No existe esa ficha/);
      await expect(consultarComo(db, uid, "select public.regresar_ficha($1, $2)", [id, "Falta el anexo."])).rejects.toThrow(/No existe esa ficha/);
    }
    const sin = await enviada("Sin pedirlo", false);
    await mover(ana, sin, "done");
    await expect(consultarComo(db, eyder, "select public.dar_visto_bueno($1)", [sin])).rejects.toThrow(/no espera tu visto bueno/);
  });

  it("si Ana la reabre antes de la respuesta, el aviso se va", async () => {
    const id = await enviada("Reabierta");
    await mover(ana, id, "done");
    await marcarTodo(eyder);
    await mover(ana, id, "doing");
    await marcarTodo(eyder);
    expect(await avisos(eyder, id)).toEqual([]);
  });

  it("retirar apaga el visto bueno", async () => {
    const id = await enviada("Retirada");
    await consultarComo(db, eyder, "select public.retirar_ficha($1)", [id]);
    expect((await fichaDe(eyder, id)).needs_ok).toBe(false);
  });
});

describe("Paquete 1 · 8. Eliminar una enviada", () => {
  it("el remitente la borra del tablero de la otra persona, en cualquier columna, con su conversación", async () => {
    const id = await enviada("Eliminar enviada", false);
    await mover(ana, id, "doing");
    await escribirComo(db, ana, "insert into public.comments (task_id, author_id, body) values ($1, $2, 'Va')", [id, ana]);
    await consultarComo(db, eyder, "select public.eliminar_enviada($1)", [id]);
    expect(await consultarComo(db, ana, "select id from public.tasks where id = $1", [id])).toEqual([]);
    expect(await enviado(id)).toBeUndefined();
    expect(await avisos(eyder, id)).toEqual([]);
  });

  it("nadie más la borra así: ni quien la recibió, ni un tercero, ni una ficha que no envié", async () => {
    const id = await enviada("No la borra otro", false);
    for (const uid of [ana, lou]) {
      await expect(consultarComo(db, uid, "select public.eliminar_enviada($1)", [id])).rejects.toThrow(/No existe esa ficha/);
    }
    const deAna = await nuevaFicha(ana, "Propia de Ana");
    await expect(consultarComo(db, eyder, "select public.eliminar_enviada($1)", [deAna])).rejects.toThrow(/No existe esa ficha/);
    expect(await consultarComo(db, ana, "select id from public.tasks where id = any($1::uuid[])", [[id, deAna]])).toHaveLength(2);
  });
});

describe("Paquete 1 · 9. El punto de partida del avance", () => {
  const avance = (uid: string, id: string, p: number | null) =>
    consultarComo<{ progress: number | null; progress_from: number | null; progress_from_on: string | null; hoy: string }>(
      db,
      uid,
      "select progress, progress_from, progress_from_on::text, public.hoy()::text as hoy from public.cambiar_avance($1, $2)",
      [id, p],
    ).then((f) => f[0]);

  it("el primer cambio del día guarda dónde estaba; los siguientes no lo mueven", async () => {
    const id = await nuevaFicha(eyder, "Con avance");
    let f = await avance(eyder, id, 40);
    expect(f).toMatchObject({ progress: 40, progress_from: 0, progress_from_on: f.hoy });
    // Como si lo de arriba hubiera sido ayer.
    await escribirComo(db, eyder, "update public.tasks set progress_from_on = public.hoy() - 1 where id = $1", [id]);
    f = await avance(eyder, id, 60);
    expect(f).toMatchObject({ progress: 60, progress_from: 40, progress_from_on: f.hoy });
    f = await avance(eyder, id, 80);
    expect(f).toMatchObject({ progress: 80, progress_from: 40 });
    // Poner el mismo valor no cambia nada.
    f = await avance(eyder, id, 80);
    expect(f).toMatchObject({ progress: 80, progress_from: 40 });
  });

  it("el remitente ve el punto de partida de lo que envió", async () => {
    const id = await enviada("Avance de Ana", false);
    await mover(ana, id, "doing");
    await avance(ana, id, 20);
    await escribirComo(db, ana, "update public.tasks set progress_from_on = public.hoy() - 1 where id = $1", [id]);
    const f = await avance(ana, id, 55);
    expect(await enviado(id)).toMatchObject({ progress_from: 20, progress_from_on: f.hoy });
  });
});
