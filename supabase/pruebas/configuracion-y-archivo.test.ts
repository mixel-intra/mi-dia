// Paquete 1, puntos 12 y 13: perfil y archivo contra la migración *_configuracion_y_archivo.sql,
// en PGlite. Cada llamada corre con el rol `authenticated` y el auth.uid() de esa cuenta.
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

/** Una ficha mía en Hecho, cerrada hace `dias` días. */
async function hecha(uid: string, titulo: string, dias: number): Promise<string> {
  const id = randomUUID();
  await escribirComo(
    db,
    uid,
    `insert into public.tasks (id, workspace_id, owner_id, created_by, position, title, since_on, col, done_at, done_on)
     select $1, workspace_id, id, id, 0, $2, public.hoy() - $4::int, 'done', now(), public.hoy() - $4::int from public.users where id = $3`,
    [id, titulo, uid, dias],
  );
  return id;
}
const archivadas = async (uid: string) =>
  (await consultarComo<{ id: string }>(db, uid, "select id from public.tasks where owner_id = $1 and archived_at is not null", [uid])).map((f) => f.id);
const archivar = async (uid: string, todo = false) =>
  (await consultarComo<{ archivar_hechas: string }>(db, uid, "select public.archivar_hechas($1)", [todo])).map((f) => f.archivar_hechas);

describe("12 · Perfil", () => {
  it("cada quien cambia su puesto, estado, foto y días de archivo; el equipo los ve", async () => {
    const foto = "data:image/jpeg;base64,AAAA";
    expect(await escribirComo(db, eyder, "update public.users set role = 'Dirección General', status = 'Cerrando el mes', photo = $2, archive_days = 14 where id = $1", [eyder, foto])).toBe(1);
    expect(await consultarComo(db, ana, "select role, status, photo, archive_days from public.users where id = $1", [eyder])).toEqual([
      { role: "Dirección General", status: "Cerrando el mes", photo: foto, archive_days: 14 },
    ]);
  });

  it("nadie cambia el perfil de otro, ni su nombre o correo", async () => {
    expect(await escribirComo(db, ana, "update public.users set role = 'Jefa' where id = $1", [eyder])).toBe(0);
    await expect(escribirComo(db, ana, "update public.users set name = 'Otra' where id = $1", [ana])).rejects.toThrow(SIN_PERMISO);
    await expect(escribirComo(db, ana, "update public.users set email = 'x@intralabs.ai' where id = $1", [ana])).rejects.toThrow(SIN_PERMISO);
  });

  it("el default es 7 días y solo se aceptan 3, 7, 14, 30 o nunca; la foto es un JPEG chico", async () => {
    expect(await consultarComo(db, ana, "select archive_days from public.users where id = $1", [ana])).toEqual([{ archive_days: 7 }]);
    await expect(escribirComo(db, ana, "update public.users set archive_days = 5 where id = $1", [ana])).rejects.toThrow(/check/);
    await expect(escribirComo(db, ana, "update public.users set photo = 'https://ejemplo.com/a.jpg' where id = $1", [ana])).rejects.toThrow(/check/);
    await expect(escribirComo(db, ana, "update public.users set role = $2 where id = $1", [ana, "x".repeat(41)])).rejects.toThrow(/check/);
  });
});

describe("13 · Archivo", () => {
  it("automático: lo que lleva N días en Hecho pasa al archivo (N según mi configuración)", async () => {
    await escribirComo(db, ana, "update public.users set archive_days = 7 where id = $1", [ana]);
    const vieja = await hecha(ana, "Hace 7 días", 7);
    const reciente = await hecha(ana, "Hace 6 días", 6);
    expect(await archivar(ana)).toEqual([vieja]);
    expect(await archivadas(ana)).toEqual([vieja]);
    expect(await archivar(ana)).toEqual([]);
    // Con 3 días, la de 6 también se va.
    await escribirComo(db, ana, "update public.users set archive_days = 3 where id = $1", [ana]);
    expect(await archivar(ana)).toEqual([reciente]);
  });

  it("con «Nunca», nada se archiva solo", async () => {
    await escribirComo(db, ana, "update public.users set archive_days = 0 where id = $1", [ana]);
    await hecha(ana, "Hace 40 días", 40);
    expect(await archivar(ana)).toEqual([]);
  });

  it("a mano: archiva todo menos lo cerrado hoy; deshacer lo regresa a Hecho", async () => {
    const antes = await archivadas(ana);
    const deHoy = await hecha(ana, "Cerrada hoy", 0);
    const deAyer = await hecha(ana, "Cerrada ayer", 1);
    const idas = await archivar(ana, true);
    expect(idas).toContain(deAyer);
    expect(idas).not.toContain(deHoy);
    await consultarComo(db, ana, "select public.desarchivar($1)", [idas]);
    expect((await archivadas(ana)).sort()).toEqual([...antes].sort());
    // Y se puede volver a archivar justo esas (deshacer un «Regresó a Hecho»).
    await consultarComo(db, ana, "select public.archivar_hechas(false, $1)", [[deAyer, deHoy]]);
    expect(await archivadas(ana)).toEqual(expect.arrayContaining([deAyer, deHoy]));
    await consultarComo(db, ana, "select public.desarchivar($1)", [[deAyer, deHoy]]);
  });

  it("lo que cerré y espera el visto bueno de quien me lo envió no se archiva, ni solo ni a mano; con el visto bueno, sí", async () => {
    await escribirComo(db, ana, "update public.users set archive_days = 3 where id = $1", [ana]);
    const id = randomUUID();
    await escribirComo(
      db,
      eyder,
      `insert into public.tasks (id, workspace_id, owner_id, created_by, position, title, since_on, col)
       select $1, workspace_id, id, id, 0, 'Con visto bueno', public.hoy(), 'todo' from public.users where id = $2`,
      [id, eyder],
    );
    await consultarComo(db, eyder, "select public.enviar_ficha($1, $2, true)", [id, ana]);
    await escribirComo(db, ana, "update public.tasks set col = 'done', done_at = now(), done_on = public.hoy() - 10, since_on = public.hoy() - 10 where id = $1", [id]);
    expect(await archivar(ana)).not.toContain(id);
    expect(await archivar(ana, true)).not.toContain(id);
    await consultarComo(db, ana, "select public.archivar_hechas(false, $1)", [[id]]);
    expect(await archivadas(ana)).not.toContain(id);
    // Yo sí veo que pide visto bueno y que no lo han dado.
    expect(await consultarComo(db, ana, "select needs_ok, ok_at from public.tasks where id = $1", [id])).toEqual([{ needs_ok: true, ok_at: null }]);
    await consultarComo(db, eyder, "select public.dar_visto_bueno($1)", [id]);
    expect(await archivar(ana)).toContain(id);
    await consultarComo(db, ana, "select public.desarchivar($1)", [[id]]);
  });

  it("solo archiva y regresa lo mío", async () => {
    const mia = await hecha(eyder, "De Eyder", 30);
    expect(await archivar(ana, true)).not.toContain(mia);
    await archivar(eyder, true);
    expect(await consultarComo(db, ana, "select public.desarchivar($1)", [[mia]])).toEqual([]);
    expect(await archivadas(eyder)).toContain(mia);
    await expect(consultarComo(db, null, "select public.archivar_hechas(true)")).rejects.toThrow(/permission denied/);
    await expect(escribirComo(db, eyder, "update public.tasks set archived_at = null where id = $1", [mia])).rejects.toThrow(SIN_PERMISO);
  });

  it("solo lo hecho se archiva, y al salir de Hecho deja el archivo", async () => {
    const id = await hecha(eyder, "Regresa", 10);
    await archivar(eyder, true);
    expect(await archivadas(eyder)).toContain(id);
    await escribirComo(db, eyder, "update public.tasks set col = 'doing', done_at = null, done_on = null where id = $1", [id]);
    expect(await archivadas(eyder)).not.toContain(id);
  });
});

describe("12 · Etiquetas", () => {
  it("el icono es uno de los de la app; nombre, color e icono se cambian; se elimina", async () => {
    const id = randomUUID();
    await escribirComo(db, eyder, "insert into public.labels (id, owner_id, name, color) values ($1, $2, 'Ventas', '#0a84ff')", [id, eyder]);
    expect(await escribirComo(db, eyder, "update public.labels set name = 'Clientes', color = '#34c759', icon = 'star' where id = $1", [id])).toBe(1);
    await expect(escribirComo(db, eyder, "update public.labels set icon = 'cohete' where id = $1", [id])).rejects.toThrow(/check/);
    expect(await escribirComo(db, ana, "update public.labels set name = 'Robada' where id = $1", [id])).toBe(0);
    expect(await escribirComo(db, ana, "delete from public.labels where id = $1", [id])).toBe(0);
    expect(await escribirComo(db, eyder, "delete from public.labels where id = $1", [id])).toBe(1);
  });
});
