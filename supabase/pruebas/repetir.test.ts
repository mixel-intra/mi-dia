// Paquete 1, punto 6: «Repetir» contra la migración *_repetir.sql, en PGlite.
// Cada llamada corre con el rol `authenticated` y el auth.uid() de esa cuenta, como la API.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let eyder: string;
let ana: string;

const SIN_PERMISO = /row-level security|permission denied/;

beforeAll(async () => {
  db = await crearBase();
  eyder = await crearCuenta(db, { correo: "eyder@intralabs.ai", nombre: "Eyder Carrillo" });
  ana = await crearCuenta(db, { correo: "ana@intralabs.ai", nombre: "Ana Ríos" });
});

async function nuevaFicha(uid: string, titulo = "Reporte semanal", col = "todo"): Promise<string> {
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

/** Una regla «cada día» mía, ya revisada hoy (como queda al guardarla desde la ficha). */
async function nuevaRegla(uid: string, titulo = "Reporte semanal", etiqueta: string | null = null): Promise<string> {
  const id = randomUUID();
  await escribirComo(
    db,
    uid,
    "insert into public.recurrences (id, owner_id, title, notes, label_id, every, anchor_on) values ($1, $2, $3, 'Con notas', $4, 'day', public.hoy())",
    [id, uid, titulo, etiqueta],
  );
  return id;
}

const ligar = (uid: string, ficha: string, regla: string) =>
  escribirComo(db, uid, "insert into public.task_recurrences (task_id, user_id, recurrence_id) values ($1, $2, $3)", [ficha, uid, regla]);
/** Como si la regla se hubiera revisado ayer: hoy le toca otra vez. */
const ayer = (uid: string, regla: string) => escribirComo(db, uid, "update public.recurrences set last_on = public.hoy() - 1 where id = $1", [regla]);
const crear = (uid: string, regla: string, texto = "Creada sola: cada día") =>
  consultarComo<{ id: string; col: string; title: string; notes: string; position: number }>(
    db,
    uid,
    "select id, col, title, notes, position from public.crear_repetida($1, $2, $3)",
    [regla, randomUUID(), texto],
  );

describe("Paquete 1 · 6. Repetir en la base", () => {
  it("creo mis reglas y solo yo las veo; nadie crea una a nombre de otro ni toca la mía", async () => {
    const regla = await nuevaRegla(eyder);
    expect(await consultarComo(db, eyder, "select id from public.recurrences where id = $1", [regla])).toHaveLength(1);
    expect(await consultarComo(db, ana, "select id from public.recurrences")).toEqual([]);
    await expect(
      escribirComo(db, ana, "insert into public.recurrences (owner_id, title, every, anchor_on) values ($1, 'Ajena', 'day', public.hoy())", [eyder]),
    ).rejects.toThrow(SIN_PERMISO);
    expect(await escribirComo(db, ana, "update public.recurrences set title = 'Hackeada' where id = $1", [regla])).toBe(0);
    expect(await escribirComo(db, ana, "delete from public.recurrences where id = $1", [regla])).toBe(0);
    await expect(escribirComo(db, eyder, "update public.recurrences set owner_id = $2 where id = $1", [regla, ana])).rejects.toThrow(SIN_PERMISO);
  });

  it("la regla se valida: periodo, de 1 a 30, días de la semana y al menos uno por semana", async () => {
    const insertar = (campos: string, valores: string) =>
      escribirComo(db, eyder, `insert into public.recurrences (owner_id, title, anchor_on, ${campos}) values ($1, 'R', public.hoy(), ${valores})`, [eyder]);
    await expect(insertar("every", "'year'")).rejects.toThrow(/recurrences_every_check/);
    await expect(insertar("every, n", "'day', 31")).rejects.toThrow(/recurrences_n_check/);
    await expect(insertar("every, days", "'week', '{7}'")).rejects.toThrow(/recurrences_days_check/);
    await expect(insertar("every", "'week'")).rejects.toThrow(/recurrences_check/);
    expect(await insertar("every, days, n", "'week', '{1,6}', 2")).toBe(1);
  });

  it("una regla no copia la etiqueta de otra persona", async () => {
    const deAna = randomUUID();
    await escribirComo(db, ana, "insert into public.labels (id, owner_id, name, color) values ($1, $2, 'Ventas', '#0a84ff')", [deAna, ana]);
    await expect(nuevaRegla(eyder, "Con etiqueta ajena", deAna)).rejects.toThrow(SIN_PERMISO);
  });

  it("ligo mi ficha a mi regla; no a una regla ajena, ni una ficha ajena, ni a nombre de otro", async () => {
    const ficha = await nuevaFicha(eyder);
    const regla = await nuevaRegla(eyder);
    const reglaDeAna = await nuevaRegla(ana);
    const fichaDeAna = await nuevaFicha(ana);
    expect(await ligar(eyder, ficha, regla)).toBe(1);
    await expect(ligar(eyder, await nuevaFicha(eyder), reglaDeAna)).rejects.toThrow(SIN_PERMISO);
    await expect(ligar(eyder, fichaDeAna, regla)).rejects.toThrow(SIN_PERMISO);
    await expect(
      escribirComo(db, eyder, "insert into public.task_recurrences (task_id, user_id, recurrence_id) values ($1, $2, $3)", [fichaDeAna, ana, reglaDeAna]),
    ).rejects.toThrow(SIN_PERMISO);
    expect(await consultarComo(db, ana, "select * from public.task_recurrences where task_id = $1", [ficha])).toEqual([]);
  });

  it("recién guardada ya se revisó hoy: no crea ficha el mismo día", async () => {
    const regla = await nuevaRegla(eyder, "Recién guardada");
    expect(await crear(eyder, regla)).toEqual([]);
  });

  it("cuando toca, nace arriba de Hoy con título, notas, etiqueta, la regla y su línea en el historial", async () => {
    const etiqueta = randomUUID();
    await escribirComo(db, eyder, "insert into public.labels (id, owner_id, name, color) values ($1, $2, 'Finanzas', '#34c759')", [etiqueta, eyder]);
    const yaEnHoy = await nuevaFicha(eyder, "Ya estaba en Hoy", "doing");
    const regla = await nuevaRegla(eyder, "Conciliar el banco", etiqueta);
    await ayer(eyder, regla);

    const [creada] = await crear(eyder, regla, "Creada sola: cada día");
    expect(creada).toMatchObject({ col: "doing", title: "Conciliar el banco", notes: "Con notas" });
    const [antes] = await consultarComo<{ position: number }>(db, eyder, "select position from public.tasks where id = $1", [yaEnHoy]);
    expect(Number(creada.position)).toBeLessThan(Number(antes.position));
    expect(await consultarComo(db, eyder, "select recurrence_id from public.task_recurrences where task_id = $1", [creada.id])).toEqual([{ recurrence_id: regla }]);
    expect(await consultarComo(db, eyder, "select label_id from public.task_labels where task_id = $1", [creada.id])).toEqual([{ label_id: etiqueta }]);
    expect(await consultarComo(db, eyder, "select kind, text, col from public.task_log where task_id = $1", [creada.id])).toEqual([
      { kind: "status", text: "Creada sola: cada día", col: "doing" },
    ]);
    const [r] = await consultarComo<{ hoy: boolean }>(db, eyder, "select last_on = public.hoy() as hoy from public.recurrences where id = $1", [regla]);
    expect(r.hoy).toBe(true);
  });

  it("dos pestañas el mismo día: solo se crea una", async () => {
    const regla = await nuevaRegla(eyder, "Una sola vez");
    await ayer(eyder, regla);
    expect(await crear(eyder, regla)).toHaveLength(1);
    expect(await crear(eyder, regla)).toEqual([]);
  });

  it("«Cada día» con la ficha de ayer todavía abierta: hoy no se crea otra; ya en Hecho, sí", async () => {
    const regla = await nuevaRegla(eyder, "Revisar pendientes");
    const anterior = await nuevaFicha(eyder, "Revisar pendientes", "doing");
    await ligar(eyder, anterior, regla);
    await ayer(eyder, regla);
    expect(await crear(eyder, regla)).toEqual([]);

    await escribirComo(db, eyder, "update public.tasks set col = 'done', done_at = now(), done_on = public.hoy() where id = $1", [anterior]);
    await ayer(eyder, regla);
    expect(await crear(eyder, regla)).toHaveLength(1);
  });

  it("nadie corre la regla de otra persona", async () => {
    const regla = await nuevaRegla(eyder, "Solo mía");
    await ayer(eyder, regla);
    await expect(crear(ana, regla)).rejects.toThrow(/No existe esa repetición/);
  });

  it("«No se repite» borra la regla: las fichas se quedan, ya sin regla", async () => {
    const regla = await nuevaRegla(eyder, "Se va a borrar");
    const ficha = await nuevaFicha(eyder, "Se queda");
    await ligar(eyder, ficha, regla);
    expect(await escribirComo(db, eyder, "delete from public.recurrences where id = $1", [regla])).toBe(1);
    expect(await consultarComo(db, eyder, "select * from public.task_recurrences where task_id = $1", [ficha])).toEqual([]);
    expect(await consultarComo(db, eyder, "select id from public.tasks where id = $1", [ficha])).toHaveLength(1);
  });

  it("al enviar la ficha la regla no viaja: sigue siendo mía y quien recibe no la ve", async () => {
    const regla = await nuevaRegla(eyder, "Enviar reporte a Ana");
    const ficha = await nuevaFicha(eyder, "Enviar reporte a Ana");
    await ligar(eyder, ficha, regla);
    await consultarComo(db, eyder, "select public.enviar_ficha($1, $2)", [ficha, ana]);
    expect(await consultarComo(db, ana, "select * from public.task_recurrences where task_id = $1", [ficha])).toEqual([]);
    // La enviada ya no está en mi tablero: mañana mi regla crea la siguiente para mí.
    await ayer(eyder, regla);
    expect(await crear(eyder, regla)).toHaveLength(1);
  });
});
