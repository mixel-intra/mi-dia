// La duración del estado y el color de los globos (docs/02, sección 49) contra *_estado_y_globos.sql.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let eyder: string;
let ana: string;

beforeAll(async () => {
  db = await crearBase();
  eyder = await crearCuenta(db, { correo: "eyder@intralabs.ai", nombre: "Eyder Carrillo" });
  ana = await crearCuenta(db, { correo: "ana@intralabs.ai", nombre: "Ana Ríos" });
});

const deEyder = (quien: string) =>
  consultarComo(db, quien, "select status, status_days, status_on = public.hoy() as de_hoy from public.users where id = $1", [eyder]);

it("pongo mi estado y cuánto dura; el día lo pone la base y mi equipo lo ve", async () => {
  await consultarComo(db, eyder, "select public.poner_estado('  En juntas ', 3::smallint)");
  expect(await deEyder(ana)).toEqual([{ status: "En juntas", status_days: 3, de_hoy: true }]);
  await consultarComo(db, eyder, "select public.poner_estado('Siempre aquí')");
  expect(await deEyder(eyder)).toEqual([{ status: "Siempre aquí", status_days: 0, de_hoy: true }]);
});

it("solo dura hoy, 3 días, 1 semana o siempre; el día no se cambia a mano; sin sesión, nada", async () => {
  await expect(consultarComo(db, eyder, "select public.poner_estado('x', 2::smallint)")).rejects.toThrow(/check/);
  await expect(escribirComo(db, eyder, "update public.users set status_on = '2030-01-01' where id = $1", [eyder])).rejects.toThrow(/permission denied/);
  expect((await db.query<{ p: boolean }>("select has_function_privilege('anon', 'public.poner_estado(text, smallint)', 'execute') as p")).rows).toEqual([{ p: false }]);
});

it("cada quien elige sus globos, no los de otra persona, y solo con el formato de la app", async () => {
  expect(await escribirComo(db, eyder, "update public.users set bubbles = 'azul-85 gris-50' where id = $1", [eyder])).toBe(1);
  expect(await escribirComo(db, ana, "update public.users set bubbles = 'rosa-10 rosa-10' where id = $1", [eyder])).toBe(0);
  await expect(escribirComo(db, eyder, "update public.users set bubbles = 'red; x' where id = $1", [eyder])).rejects.toThrow(/check/);
  expect(await escribirComo(db, eyder, "update public.users set bubbles = '' where id = $1", [eyder])).toBe(1);
});
