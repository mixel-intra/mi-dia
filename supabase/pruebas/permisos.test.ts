// Permisos (docs/05-modelo-de-datos.md, sección Permisos), con los datos de ejemplo del
// prototipo y cuentas simuladas: cada consulta corre como la API de Supabase, con el rol
// `authenticated` y auth.uid() de esa cuenta, así que pasa por RLS.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { comoUsuario, consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";
import { cargarDatosDeEjemplo, type DatosDeEjemplo } from "./datos-de-ejemplo";

let db: PGlite;
let d: DatosDeEjemplo;
let eyder: string, ana: string, diego: string;
let deFuera: string;

beforeAll(async () => {
  db = await crearBase();
  d = await cargarDatosDeEjemplo(db);
  ({ eyder, ana, diego } = d.personas);
  deFuera = await crearCuenta(db, { correo: "alguien@gmail.com", nombre: "Alguien de fuera" });
});

const ids = (claves: string[]) => claves.map((c) => d.fichas[c]).sort();
const idsDe = (filas: { id: string }[]) => filas.map((f) => f.id).sort();
const RLS = /row-level security/;
const SIN_PERMISO = /permission denied/;

describe("cada quien solo ve su tablero", () => {
  it("Eyder ve exactamente las 15 fichas de su tablero", async () => {
    const filas = await consultarComo<{ id: string }>(db, eyder, "select id from public.tasks");
    expect(idsDe(filas)).toEqual(ids(d.tablero.eyder));
    expect(filas).toHaveLength(15);
  });

  it("Ana ve las suyas y ninguna de Eyder", async () => {
    const filas = await consultarComo<{ id: string }>(db, ana, "select id from public.tasks");
    expect(idsDe(filas)).toEqual(ids(d.tablero.ana));
    expect(filas.some((f) => ids(d.tablero.eyder).includes(f.id))).toBe(false);
  });

  it("ni pidiéndola por su id", async () => {
    const filas = await consultarComo(db, eyder, "select * from public.tasks where id = $1", [d.fichas.minutaJunta]);
    expect(filas).toEqual([]);
  });

  it("no puede editar ni borrar las fichas de otro", async () => {
    const ficha = d.fichas.minutaJunta; // de Ana
    expect(await escribirComo(db, eyder, "update public.tasks set title = 'Mío' where id = $1", [ficha])).toBe(0);
    expect(await escribirComo(db, eyder, "update public.tasks set col = 'done', done_at = now() where id = $1", [ficha])).toBe(0);
    expect(await escribirComo(db, eyder, "delete from public.tasks where id = $1", [ficha])).toBe(0);
    const { rows } = await db.query<{ title: string; col: string }>("select title, col from public.tasks where id = $1", [ficha]);
    expect(rows[0]).toEqual({ title: "Preparar minuta de la junta del lunes", col: "todo" });
  });

  it("no puede crear fichas en el tablero de otro", async () => {
    await expect(
      escribirComo(
        db,
        eyder,
        `insert into public.tasks (workspace_id, owner_id, position, title, created_by)
         values ($1, $2, 1, 'Para Ana', $3)`,
        [d.workspace, ana, eyder],
      ),
    ).rejects.toThrow(RLS);
  });

  it("no se inventa un remitente ni crea directo en Recibidos", async () => {
    await expect(
      escribirComo(
        db,
        eyder,
        `insert into public.tasks (workspace_id, owner_id, col, position, title, created_by, sent_by, sent_at)
         values ($1, $2, 'inbox', 1, 'Me la mandó Ana', $2, $3, now())`,
        [d.workspace, eyder, ana],
      ),
    ).rejects.toThrow(RLS);
  });

  it("no le pasa una ficha a otro cambiando el dueño (enviar será una función de servidor)", async () => {
    await expect(
      escribirComo(db, eyder, "update public.tasks set owner_id = $2 where id = $1", [d.fichas.casoDeExito, ana]),
    ).rejects.toThrow(SIN_PERMISO);
    await expect(
      escribirComo(db, eyder, "update public.tasks set sent_by = $2 where id = $1", [d.fichas.casoDeExito, ana]),
    ).rejects.toThrow(SIN_PERMISO);
  });

  it("no usa una etiqueta de otro equipo", async () => {
    const { rows: otro } = await db.query<{ id: string }>(
      "insert into public.workspaces (name, email_domain) values ('otro equipo', 'otro.mx') returning id",
    );
    const { rows: etiqueta } = await db.query<{ id: string }>(
      "insert into public.tags (workspace_id, name, color) values ($1, 'Ajena', '#000000') returning id",
      [otro[0].id],
    );
    await expect(
      escribirComo(
        db,
        eyder,
        `insert into public.tasks (workspace_id, owner_id, position, title, created_by, tag_id)
         values ($1, $2, 1, 'Con etiqueta ajena', $2, $3)`,
        [d.workspace, eyder, etiqueta[0].id],
      ),
    ).rejects.toThrow(RLS);
  });

  it("en su propio tablero sí crea, edita y borra", async () => {
    await comoUsuario(db, eyder, async (tx) => {
      const { rows } = await tx.query<{ id: string; since_on: string; hoy: string }>(
        `insert into public.tasks (workspace_id, owner_id, position, title, created_by, tag_id)
         values ($1, $2, 1, 'Llamar al banco', $2, $3)
         returning id, since_on::text, public.hoy()::text as hoy`,
        [d.workspace, eyder, d.etiquetas.Finanzas],
      );
      expect(rows[0].since_on).toBe(rows[0].hoy); // la fecha la pone el servidor
      const id = rows[0].id;
      expect((await tx.query("update public.tasks set col = 'doing', title = 'Llamar al banco hoy' where id = $1", [id])).affectedRows).toBe(1);
      expect((await tx.query("delete from public.tasks where id = $1", [id])).affectedRows).toBe(1);
    });
  });
});

describe("el remitente solo lee lo que envió", () => {
  type Enviado = { id: string; owner_id: string; title: string; col: string };

  it("enviados() le da a Eyder sus 6 enviados, en la columna donde van", async () => {
    const filas = await consultarComo<Enviado>(db, eyder, "select * from public.enviados()");
    expect(idsDe(filas)).toEqual(ids(d.enviadosDeEyder));
    const porClave = Object.fromEntries(filas.map((f) => [Object.keys(d.fichas).find((k) => d.fichas[k] === f.id), f]));
    expect(porClave.llamadaHotel).toMatchObject({ owner_id: ana, col: "inbox" });
    expect(porClave.accesosPixel).toMatchObject({ owner_id: ana, col: "doing" });
    expect(porClave.copyAnuncios).toMatchObject({ owner_id: diego, col: "review" });
    expect(porClave.reporteLeads).toMatchObject({ owner_id: diego, col: "done" });
  });

  it("con título, columna, fechas, estatus, avance, mi etiqueta y el detalle (notas y entrega, decisión 153): nada más", async () => {
    const [fila] = await consultarComo(db, eyder, "select * from public.enviados() where title like 'Enviar accesos%'");
    expect(Object.keys(fila).sort()).toEqual(
      // Paquete 1, bloque 3: además, el visto bueno y el punto de partida del avance de hoy.
      ["col", "done_on", "id", "owner_id", "progress", "sent_at", "since_on", "status_at", "status_text", "title", "needs_ok", "ok_at", "progress_from", "progress_from_on", "label_id", "notes", "due_on", "pedida"].sort(),
    );
    expect(fila).toMatchObject({ progress: 60 });
    expect(typeof (fila as { notes: unknown }).notes).toBe("string");
  });

  it("no los lee de la tabla de fichas, no los mueve ni los borra", async () => {
    const ficha = d.fichas.accesosPixel;
    expect(await consultarComo(db, eyder, "select * from public.tasks where id = $1", [ficha])).toEqual([]);
    expect(await escribirComo(db, eyder, "update public.tasks set col = 'done', done_at = now() where id = $1", [ficha])).toBe(0);
    expect(await escribirComo(db, eyder, "delete from public.tasks where id = $1", [ficha])).toBe(0);
  });

  it("no ve el historial de estatus de quien lo recibió", async () => {
    const sql = "select text from public.task_log where task_id = $1";
    expect(await consultarComo(db, eyder, sql, [d.fichas.copyAnuncios])).toEqual([]);
    expect(await consultarComo(db, diego, sql, [d.fichas.copyAnuncios])).toEqual([
      { text: "Listo el borrador; falta tu visto bueno" },
    ]);
  });

  it("cada quien recibe solo lo suyo de enviados(): Diego ve lo que él mandó, nada de Eyder", async () => {
    const filas = await consultarComo<Enviado>(db, diego, "select * from public.enviados()");
    expect(idsDe(filas)).toEqual(ids(["presupuesto"]));
    expect(await consultarComo(db, d.personas.luis, "select * from public.enviados()")).toEqual([]);
  });
});

describe("la conversación es entre remitente y dueño", () => {
  const sql = "select body from public.comments where task_id = $1 order by created_at";

  it("los dos la leen; un tercero no", async () => {
    expect(await consultarComo(db, eyder, sql, [d.fichas.accesosPixel])).toHaveLength(2);
    expect(await consultarComo(db, ana, sql, [d.fichas.accesosPixel])).toHaveLength(2);
    expect(await consultarComo(db, diego, sql, [d.fichas.accesosPixel])).toEqual([]);
  });

  it("cada quien marca hasta dónde leyó, solo en conversaciones donde está", async () => {
    expect(
      await escribirComo(db, eyder, "update public.comment_reads set last_read_at = now() where task_id = $1", [d.fichas.accesosPixel]),
    ).toBe(1);
    await expect(
      escribirComo(db, diego, "insert into public.comment_reads (task_id, user_id, last_read_at) values ($1, $2, now())", [
        d.fichas.accesosPixel,
        diego,
      ]),
    ).rejects.toThrow(RLS);
  });

  it("desde la Fase 4, remitente y dueño escriben en la conversación; un tercero no", async () => {
    expect(
      await escribirComo(db, eyder, "insert into public.comments (task_id, author_id, body) values ($1, $2, 'Hola')", [
        d.fichas.accesosPixel,
        eyder,
      ]),
    ).toBe(1);
    await expect(
      escribirComo(db, diego, "insert into public.comments (task_id, author_id, body) values ($1, $2, 'Hola')", [
        d.fichas.accesosPixel,
        diego,
      ]),
    ).rejects.toThrow(RLS);
  });
});

describe("lo personal es de cada quien", () => {
  it("toques: los ven quien lo dio y quien lo recibió", async () => {
    const sql = "select task_id from public.nudges";
    expect(await consultarComo(db, eyder, sql)).toHaveLength(1);
    expect(await consultarComo(db, diego, sql)).toHaveLength(1);
    expect(await consultarComo(db, ana, sql)).toEqual([]);
  });

  it("planes, fichas del plan y días con actividad", async () => {
    expect(await consultarComo(db, eyder, "select id from public.day_plans")).toHaveLength(1);
    expect(await consultarComo(db, eyder, "select task_id from public.day_plan_items")).toHaveLength(3);
    expect(await consultarComo(db, ana, "select id from public.day_plans")).toEqual([]);
    expect(await consultarComo(db, ana, "select task_id from public.day_plan_items")).toEqual([]);
    const fechas = await consultarComo<{ user_id: string }>(db, ana, "select user_id from public.activity_days");
    expect(fechas.every((f) => f.user_id === ana)).toBe(true);
    expect(fechas).toHaveLength(1);
  });

  it("bitácora: lo que hice yo y lo que pasó en mis fichas", async () => {
    const deEyder = await consultarComo<{ type: string }>(db, eyder, "select type from public.task_events");
    expect(deEyder.filter((e) => e.type === "sent")).toHaveLength(6);
    expect(deEyder.some((e) => e.type === "nudged")).toBe(true); // Diego, en una ficha de Eyder
    expect(deEyder.some((e) => e.type === "moved")).toBe(false); // Ana, en su ficha
  });

  it("avisos: solo los míos, y solo los marco como vistos", async () => {
    const avisos = await consultarComo<{ user_id: string }>(db, eyder, "select user_id from public.notifications");
    expect(avisos).toHaveLength(4);
    expect(avisos.every((a) => a.user_id === eyder)).toBe(true);
    expect(await escribirComo(db, eyder, "update public.notifications set read_at = now()")).toBe(4);
    await expect(escribirComo(db, eyder, "update public.notifications set body = 'otro'")).rejects.toThrow(SIN_PERMISO);
    const { rows } = await db.query<{ n: number }>("select count(*)::int as n from public.notifications where user_id = $1 and read_at is null", [ana]);
    expect(rows[0].n).toBe(2); // los de Ana siguen sin ver
  });

  it("enviados vistos: solo de lo que yo envié", async () => {
    expect(await consultarComo(db, eyder, "select task_id from public.sent_views")).toHaveLength(6);
    expect(await consultarComo(db, ana, "select task_id from public.sent_views")).toEqual([]);
    expect(
      await escribirComo(db, eyder, "update public.sent_views set seen_col = 'done', seen_at = now() where task_id = $1", [
        d.fichas.reporteLeads,
      ]),
    ).toBe(1);
    await expect(
      escribirComo(db, ana, "insert into public.sent_views (user_id, task_id, seen_col) values ($1, $2, 'todo')", [
        ana,
        d.fichas.casoDeExito,
      ]),
    ).rejects.toThrow(RLS);
  });
});

describe("el equipo", () => {
  it("cada quien ve a su equipo (para «Para» y los nombres), no a cuentas de fuera", async () => {
    const filas = await consultarComo<{ name: string }>(db, eyder, "select name from public.users");
    // Las cinco del ejemplo (Eyder ya estaba dado de alta) y las que dio de alta la migración.
    expect(filas.map((f) => f.name).sort()).toEqual(
      ["Ana Ríos", "David", "Diego Lara", "Eyder", "Joss", "Larry", "Lou", "Luis Peña", "Mixel", "Sofía Méndez"].sort(),
    );
    expect(await consultarComo(db, eyder, "select name from public.workspaces")).toEqual([{ name: "intra" }]);
    const etiquetas = await consultarComo<{ name: string }>(db, eyder, "select name from public.tags");
    expect(etiquetas).toHaveLength(5);
  });

  it("de su fila solo cambia la vista; la de otro, nada", async () => {
    expect(await escribirComo(db, eyder, "update public.users set view = 'compact' where id = $1", [eyder])).toBe(1);
    expect(await escribirComo(db, eyder, "update public.users set view = 'compact' where id = $1", [ana])).toBe(0);
    await expect(escribirComo(db, eyder, "update public.users set name = 'Otro' where id = $1", [eyder])).rejects.toThrow(SIN_PERMISO);
    await expect(
      escribirComo(db, eyder, "update public.users set timezone = 'UTC' where id = $1", [eyder]),
    ).rejects.toThrow(SIN_PERMISO);
  });
});

describe("sin sesión, o con una cuenta de fuera, no se ve nada", () => {
  const TABLAS = [
    "workspaces", "users", "tags", "tasks", "task_log", "comments", "comment_reads", "nudges",
    "day_plans", "day_plan_items", "activity_days", "task_events", "notifications", "sent_views",
  ];

  it.each(TABLAS)("%s", async (tabla) => {
    expect(await consultarComo(db, null, `select * from public.${tabla}`)).toEqual([]);
    expect(await consultarComo(db, deFuera, `select * from public.${tabla}`)).toEqual([]);
  });

  // Mi etiqueta (paquete 1): sin sesión ni siquiera hay permiso de leer la tabla.
  it.each(["labels", "task_labels", "recurrences", "task_recurrences"])("%s", async (tabla) => {
    await expect(consultarComo(db, null, `select * from public.${tabla}`)).rejects.toThrow(/permission denied/);
    expect(await consultarComo(db, deFuera, `select * from public.${tabla}`)).toEqual([]);
  });

  it("la cuenta de fuera no crea fichas y no tiene enviados", async () => {
    await expect(
      escribirComo(
        db,
        deFuera,
        "insert into public.tasks (workspace_id, owner_id, position, title, created_by) values ($1, $2, 1, 'x', $2)",
        [d.workspace, deFuera],
      ),
    ).rejects.toThrow();
    expect(await consultarComo(db, deFuera, "select * from public.enviados()")).toEqual([]);
  });

  it("sin sesión no se llaman las funciones", async () => {
    await expect(consultarComo(db, null, "select public.hoy()")).rejects.toThrow(SIN_PERMISO);
    await expect(consultarComo(db, null, "select * from public.enviados()")).rejects.toThrow(SIN_PERMISO);
  });
});
