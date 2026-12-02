// Fase 3: último estatus, avance y vista (docs/02, secciones 6, 7 y 15) contra la migración
// 20261202011359_estatus_y_avance.sql, en PGlite.
//
// Las acciones de servidor llaman a public.cambiar_estatus y public.cambiar_avance con la
// sesión del usuario (supabase.rpc). Aquí se llaman igual, con el rol `authenticated`: si la
// RLS o un permiso las rechazara, esta prueba falla antes de llegar a la base real.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { relojDe } from "../../src/lib/tablero/fechas";
import { filaEditable } from "../../src/lib/tablero/filas";
import { crear } from "../../src/lib/tablero/reglas";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let mixel: string;
let eyder: string;
let hoy: string;

beforeAll(async () => {
  db = await crearBase();
  mixel = await crearCuenta(db, { correo: "mixel@intralabs.ai", nombre: "Mixel" });
  eyder = await crearCuenta(db, { correo: "eyder@intralabs.ai", nombre: "Eyder" });
  [{ hoy }] = await consultarComo<{ hoy: string }>(db, mixel, "select public.hoy()::text as hoy");
});

/** Una ficha nueva en el tablero de `uid`, como la crea crearFicha. */
async function nuevaFicha(uid: string, col: "todo" | "doing" | "review" = "doing"): Promise<string> {
  const ficha = crear([], { id: randomUUID(), col, title: "Recibir el pago" }, relojDe("America/Merida"))!.despues[0];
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

interface Fila {
  status_text: string;
  status_at: string | null;
  progress: number | null;
  progress_on: string | null;
  col: string;
}

const COLUMNAS = "status_text, status_at, progress, progress_on::text as progress_on, col";

async function estatus(uid: string, tarea: string, texto: string): Promise<Fila> {
  const [fila] = await consultarComo<Fila>(db, uid, `select ${COLUMNAS} from public.cambiar_estatus($1, $2)`, [tarea, texto]);
  return fila;
}

async function avance(uid: string, tarea: string, valor: number | null): Promise<Fila> {
  const [fila] = await consultarComo<Fila>(db, uid, `select ${COLUMNAS} from public.cambiar_avance($1, $2)`, [tarea, valor]);
  return fila;
}

async function historial(uid: string, tarea: string) {
  return consultarComo<{ kind: string; text: string; progress: number | null; col: string; author_id: string }>(
    db,
    uid,
    "select kind, text, progress, col, author_id from public.task_log where task_id = $1 order by created_at, id",
    [tarea],
  );
}

async function diasConActividad(uid: string): Promise<string[]> {
  const filas = await consultarComo<{ dia: string }>(db, uid, "select local_day::text as dia from public.activity_days order by 1");
  return filas.map((f) => f.dia);
}

describe("02 · 6. Último estatus e historial, en la base", () => {
  it("estatus «A» → «B»: la ficha muestra «B»; historial: A, B, con columna y autor", async () => {
    const tarea = await nuevaFicha(mixel, "review");
    expect((await estatus(mixel, tarea, "A")).status_text).toBe("A");
    const fila = await estatus(mixel, tarea, "  B  ");
    expect(fila.status_text).toBe("B");
    expect(fila.status_at).not.toBeNull();
    expect(await historial(mixel, tarea)).toEqual([
      { kind: "status", text: "A", progress: null, col: "review", author_id: mixel },
      { kind: "status", text: "B", progress: null, col: "review", author_id: mixel },
    ]);
  });

  it("guardar con el campo vacío, o el mismo estatus, no cambia nada", async () => {
    const tarea = await nuevaFicha(mixel);
    await estatus(mixel, tarea, "Ya se timbró");
    expect((await estatus(mixel, tarea, "   ")).status_text).toBe("Ya se timbró");
    expect((await estatus(mixel, tarea, "Ya  se timbró")).status_text).toBe("Ya se timbró");
    expect(await historial(mixel, tarea)).toHaveLength(1);
  });

  it("otra persona no cambia el estatus ni lee el historial", async () => {
    const tarea = await nuevaFicha(mixel);
    await estatus(mixel, tarea, "Mío");
    await expect(estatus(eyder, tarea, "De Eyder")).rejects.toThrow(/No existe esa ficha/);
    expect(await historial(eyder, tarea)).toEqual([]);
    await expect(
      escribirComo(db, eyder, "insert into public.task_log (task_id, kind, text, author_id) values ($1, 'status', 'x', $2)", [tarea, eyder]),
    ).rejects.toThrow(/row-level security/);
    expect((await historial(mixel, tarea)).map((h) => h.text)).toEqual(["Mío"]);
  });

  it("sin sesión no se puede llamar", async () => {
    const tarea = await nuevaFicha(mixel);
    await expect(consultarComo(db, null, "select * from public.cambiar_estatus($1, 'x')", [tarea])).rejects.toThrow(/permission denied/);
    await expect(consultarComo(db, null, "select * from public.cambiar_avance($1, 5)", [tarea])).rejects.toThrow(/permission denied/);
  });
});

describe("02 · 7. Avance, en la base", () => {
  it("40% → 55%: historial «Avance 55%»; cuenta como avanzado hoy", async () => {
    const tarea = await nuevaFicha(mixel);
    await avance(mixel, tarea, 40);
    // Como si los 40 fueran de ayer.
    await escribirComo(db, mixel, "update public.tasks set progress_on = progress_on - 1 where id = $1", [tarea]);
    const fila = await avance(mixel, tarea, 55);
    expect(fila).toMatchObject({ progress: 55, progress_on: hoy });
    expect((await historial(mixel, tarea)).at(-1)).toEqual({ kind: "progress", text: "Avance 55%", progress: 55, col: "doing", author_id: mixel });
    expect(await diasConActividad(mixel)).toContain(hoy);
  });

  it("55% → 40%: se guarda, pero no cuenta como avanzado hoy", async () => {
    const tarea = await nuevaFicha(mixel);
    await avance(mixel, tarea, 55);
    await escribirComo(db, mixel, "update public.tasks set progress_on = '2026-11-30' where id = $1", [tarea]);
    const fila = await avance(mixel, tarea, 40);
    expect(fila).toMatchObject({ progress: 40, progress_on: "2026-11-30" });
    expect((await historial(mixel, tarea)).map((h) => h.text)).toEqual(["Avance 55%", "Avance 40%"]);
  });

  it("solo múltiplos de 5, de 0 a 100 (el tablero acomoda 37 a 35 antes de guardar)", async () => {
    const tarea = await nuevaFicha(mixel);
    await expect(avance(mixel, tarea, 37)).rejects.toThrow(/múltiplos de 5/);
    await expect(avance(mixel, tarea, 105)).rejects.toThrow(/múltiplos de 5/);
    await expect(avance(mixel, tarea, -5)).rejects.toThrow(/múltiplos de 5/);
    expect((await avance(mixel, tarea, 35)).progress).toBe(35);
  });

  it("poner la barra en 0% no cuenta como avanzado; subirla a 5% sí (decisión 82)", async () => {
    const otra = await crearCuenta(db, { correo: "lou@intralabs.ai", nombre: "Lou" });
    const tarea = await nuevaFicha(otra);
    const cero = await avance(otra, tarea, 0);
    expect(cero).toMatchObject({ progress: 0, progress_on: null });
    expect(await diasConActividad(otra)).toEqual([]);
    expect((await avance(otra, tarea, 5)).progress_on).toBe(hoy);
    expect(await diasConActividad(otra)).toEqual([hoy]);
  });

  it("«Quitar» borra el avance sin dejar línea en el historial; el mismo valor no cambia nada", async () => {
    const tarea = await nuevaFicha(mixel);
    await avance(mixel, tarea, 20);
    await avance(mixel, tarea, 20);
    expect(await avance(mixel, tarea, null)).toMatchObject({ progress: null, progress_on: null });
    expect((await historial(mixel, tarea)).map((h) => h.text)).toEqual(["Avance 20%"]);
  });

  it("100% se guarda; pasarla a Hecho lo hace el tablero con el movimiento de siempre", async () => {
    const tarea = await nuevaFicha(mixel);
    expect(await avance(mixel, tarea, 100)).toMatchObject({ progress: 100, col: "doing" });
  });

  it("solo lo mueve quien tiene la ficha", async () => {
    const tarea = await nuevaFicha(mixel);
    await expect(avance(eyder, tarea, 50)).rejects.toThrow(/No existe esa ficha/);
  });

  it("cada quien registra solo su día de hoy", async () => {
    await expect(
      escribirComo(db, eyder, "insert into public.activity_days (user_id, local_day) values ($1, $2)", [mixel, hoy]),
    ).rejects.toThrow(/row-level security/);
    await expect(
      escribirComo(db, eyder, "insert into public.activity_days (user_id, local_day) values ($1, '2026-11-02')", [eyder]),
    ).rejects.toThrow(/row-level security/);
    expect(await escribirComo(db, eyder, "insert into public.activity_days (user_id, local_day) values ($1, $2)", [eyder, hoy])).toBe(1);
    expect(await diasConActividad(mixel)).not.toContain("2026-11-02");
  });
});

describe("02 · 15. Vista guardada por usuario", () => {
  it("cada quien cambia solo su vista", async () => {
    expect(await escribirComo(db, mixel, "update public.users set view = 'compact' where id = $1", [mixel])).toBe(1);
    expect(await escribirComo(db, mixel, "update public.users set view = 'compact' where id = $1", [eyder])).toBe(0);
    const vistas = await consultarComo<{ id: string; view: string }>(db, mixel, "select id, view from public.users where id in ($1, $2)", [mixel, eyder]);
    expect(Object.fromEntries(vistas.map((v) => [v.id, v.view]))).toEqual({ [mixel]: "compact", [eyder]: "full" });
    await expect(escribirComo(db, mixel, "update public.users set name = 'Otro' where id = $1", [mixel])).rejects.toThrow(/permission denied/);
  });
});
