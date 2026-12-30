// Apartar tiempo (docs/02, sección 54) contra 20261230210000_apartar_tiempo.sql.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let ana: string;
let lu: string;

beforeAll(async () => {
  db = await crearBase();
  ana = await crearCuenta(db, { correo: "ana@intralabs.ai", nombre: "Ana" });
  lu = await crearCuenta(db, { correo: "lu@intralabs.ai", nombre: "Lu" });
});

const crearFicha = async (uid: string) => {
  const id = randomUUID();
  await escribirComo(
    db,
    uid,
    `insert into public.tasks (id, workspace_id, owner_id, created_by, position, title, since_on, col)
     select $1, workspace_id, id, id, 0, 'Propuesta', public.hoy(), 'todo' from public.users where id = $2`,
    [id, uid],
  );
  return id;
};
const apartar = (uid: string, ficha: string, de: number, a: number, para = uid) =>
  escribirComo(
    db,
    uid,
    `insert into public.focus_blocks (task_id, user_id, day, from_min, to_min) values ($1, $2, '2026-12-31', $3, $4)
     on conflict (task_id, user_id) do update set task_id = excluded.task_id, user_id = excluded.user_id, day = excluded.day, from_min = excluded.from_min, to_min = excluded.to_min`,
    [ficha, para, de, a],
  );
const mios = (uid: string) => consultarComo<{ from_min: number }>(db, uid, "select from_min from public.focus_blocks");

describe("53 · Apartar tiempo", () => {
  it("aparto para lo mío, lo muevo y solo lo veo yo", async () => {
    const f = await crearFicha(ana);
    await apartar(ana, f, 900, 960);
    await apartar(ana, f, 600, 660);
    expect(await mios(ana)).toEqual([{ from_min: 600 }]);
    expect(await mios(lu)).toEqual([]);
    await escribirComo(db, lu, "delete from public.focus_blocks where task_id = $1", [f]);
    expect(await mios(ana)).toHaveLength(1);
    await escribirComo(db, ana, "delete from public.tasks where id = $1", [f]);
    expect(await mios(ana)).toEqual([]);
  });

  it("no aparto para una ficha ajena, ni a nombre de alguien más, ni al revés", async () => {
    const suya = await crearFicha(lu);
    const mia = await crearFicha(ana);
    await expect(apartar(ana, suya, 600, 660)).rejects.toThrow();
    await expect(apartar(ana, mia, 600, 660, lu)).rejects.toThrow();
    await expect(apartar(ana, mia, 660, 600)).rejects.toThrow();
    await expect(consultarComo(db, null, "select * from public.focus_blocks")).rejects.toThrow();
  });
});
