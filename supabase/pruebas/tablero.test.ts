// El tablero (Fase 2) contra las migraciones y permisos de la Fase 1, en PGlite.
//
// Las acciones de servidor (src/lib/tablero/acciones.ts) escriben con la sesión del usuario
// a través de la API de Supabase. Aquí se corren las mismas escrituras, columna por columna
// (salen de filaEditable), con el rol `authenticated`: si una columna no tuviera permiso o una
// política la rechazara, esta prueba falla antes de llegar a la base real.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { relojDe } from "../../src/lib/tablero/fechas";
import { filaEditable } from "../../src/lib/tablero/filas";
import { colocar, crear } from "../../src/lib/tablero/reglas";
import type { Ficha } from "../../src/lib/tablero/tipos";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let mixel: string;
let eyder: string;

beforeAll(async () => {
  db = await crearBase();
  mixel = await crearCuenta(db, { correo: "mixel@intralabs.ai", nombre: "Mixel" });
  eyder = await crearCuenta(db, { correo: "eyder@intralabs.ai", nombre: "Eyder" });
});

const LEER = `select id, col, position, title, notes, tag_id, priority, due_on::text as due_on, prev_col,
  done_at, done_on::text as done_on, since_on::text as since_on, sent_by, sent_at, is_new
  from public.tasks where id = $1`;

/** Lo mismo que hace crearFicha: insert con dueño, equipo y autor = quien entra. */
async function insertar(uid: string, ficha: Ficha) {
  const [yo] = await consultarComo<{ workspace_id: string }>(db, uid, "select workspace_id from public.users where id = $1", [uid]);
  const datos: Record<string, unknown> = { id: ficha.id, workspace_id: yo.workspace_id, owner_id: uid, created_by: uid, ...filaEditable(ficha) };
  const columnas = Object.keys(datos);
  return escribirComo(
    db,
    uid,
    `insert into public.tasks (${columnas.join(", ")}) values (${columnas.map((_, i) => `$${i + 1}`).join(", ")})`,
    Object.values(datos),
  );
}

/** Lo mismo que hacen moverFicha y restaurarFichas: update de las columnas editables. */
async function actualizar(uid: string, ficha: Ficha) {
  const datos: Record<string, unknown> = { ...filaEditable(ficha), updated_at: new Date().toISOString() };
  const columnas = Object.keys(datos);
  return escribirComo(
    db,
    uid,
    `update public.tasks set ${columnas.map((c, i) => `${c} = $${i + 1}`).join(", ")} where id = $${columnas.length + 1}`,
    [...Object.values(datos), ficha.id],
  );
}

describe("el tablero guarda con los permisos de la Fase 1", () => {
  it("lee la zona del usuario y las cinco etiquetas del equipo", async () => {
    const [{ zona }] = await consultarComo<{ zona: string }>(db, mixel, "select public.zona_horaria() as zona");
    expect(zona).toBe("America/Merida");
    const etiquetas = await consultarComo<{ name: string }>(db, mixel, "select name from public.tags order by name");
    expect(etiquetas.map((t) => t.name)).toEqual(["Finanzas", "Marketing", "Operación", "Producto", "Ventas"]);
  });

  it("crear, mover a Hecho, deshacer y borrar: solo en su propio tablero", async () => {
    const reloj = relojDe("America/Merida", new Date("2026-12-01T16:00:00Z"));
    const [ventas] = await consultarComo<{ id: string }>(db, mixel, "select id from public.tags where name = 'Ventas'");
    const creada = crear([], { id: randomUUID(), col: "doing", title: "Llamar al banco", tagId: ventas.id, dueOn: "2026-12-03" }, reloj)!;
    const ficha = creada.despues[0];

    expect(await insertar(mixel, ficha)).toBe(1);
    const [guardada] = await consultarComo<Record<string, unknown>>(db, mixel, LEER, [ficha.id]);
    expect(guardada).toMatchObject({ col: "doing", title: "Llamar al banco", tag_id: ventas.id, since_on: "2026-12-01", due_on: "2026-12-03", is_new: false });

    // Mover a Hecho: las fechas que pone la regla pasan la restricción (col = done) = (done_at no nulo).
    const hecha = colocar(ficha, "done", -1, reloj);
    expect(await actualizar(mixel, hecha)).toBe(1);
    const [enHecho] = await consultarComo<Record<string, unknown>>(db, mixel, LEER, [ficha.id]);
    expect(enHecho).toMatchObject({ col: "done", prev_col: "doing", done_on: "2026-12-01" });
    expect(enHecho.done_at).not.toBeNull();

    // Deshacer: regresa exactamente como estaba.
    expect(await actualizar(mixel, ficha)).toBe(1);
    const [deshecha] = await consultarComo<Record<string, unknown>>(db, mixel, LEER, [ficha.id]);
    expect(deshecha).toEqual(guardada);

    // Otra persona no la ve, no la mueve y no la borra.
    expect(await consultarComo(db, eyder, LEER, [ficha.id])).toEqual([]);
    expect(await actualizar(eyder, hecha)).toBe(0);
    expect(await escribirComo(db, eyder, "delete from public.tasks where id = $1", [ficha.id])).toBe(0);

    expect(await escribirComo(db, mixel, "delete from public.tasks where id = $1", [ficha.id])).toBe(1);
    expect(await consultarComo(db, mixel, LEER, [ficha.id])).toEqual([]);
  });

  it("no se crea en Recibidos ni en el tablero de otro", async () => {
    const reloj = relojDe("America/Merida");
    const ficha = crear([], { id: randomUUID(), col: "todo", title: "Para Eyder" }, reloj)!.despues[0];
    await expect(insertar(mixel, { ...ficha, col: "inbox" })).rejects.toThrow();
    await expect(
      escribirComo(
        db,
        mixel,
        "insert into public.tasks (id, workspace_id, owner_id, created_by, position, title, since_on) select $1, workspace_id, $2, $3, 0, 'x', current_date from public.users where id = $3",
        [randomUUID(), eyder, mixel],
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("al editar no puede cambiarse de dueño ni inventarse un remitente", async () => {
    const ficha = crear([], { id: randomUUID(), col: "todo", title: "Mía" }, relojDe("America/Merida"))!.despues[0];
    expect(await insertar(mixel, ficha)).toBe(1);
    await expect(escribirComo(db, mixel, "update public.tasks set owner_id = $1 where id = $2", [eyder, ficha.id])).rejects.toThrow(/permission denied/);
    await expect(escribirComo(db, mixel, "update public.tasks set sent_by = $1 where id = $2", [eyder, ficha.id])).rejects.toThrow(/permission denied/);
  });
});
