// Quién está en Mi día (docs/02, sección 41) contra 20261228200000_quien_esta.sql, en PGlite.
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { consultarComo, crearBase, crearCuenta } from "./base-en-memoria";

let db: PGlite;
let eyder: string;
let lu: string;

beforeAll(async () => {
  db = await crearBase();
  eyder = await crearCuenta(db, { correo: "eyder@intralabs.ai", nombre: "Eyder Carrillo" });
  lu = await crearCuenta(db, { correo: "lu@intralabs.ai", nombre: "Lu" });
});

const estan = async (uid: string | null, aqui: boolean) =>
  (await consultarComo<{ id: string }>(db, uid, "select id from public.quien_esta($1) as id", [aqui])).map((f) => f.id);

describe("Quién está en Mi día", () => {
  it("quien avisa sale a los demás, no a sí mismo; preguntar sin avisar no me pone", async () => {
    expect(await estan(eyder, false)).toEqual([]);
    expect(await estan(lu, false)).toEqual([]);
    expect(await estan(eyder, true)).toEqual([]);
    expect(await estan(lu, false)).toEqual([eyder]);
  });

  it("si deja de avisar, se va; si vuelve a avisar, regresa", async () => {
    await db.query("update public.presence set seen_at = now() - interval '151 seconds' where user_id = $1", [eyder]);
    expect(await estan(lu, false)).toEqual([]);
    await estan(eyder, true);
    expect(await estan(lu, false)).toEqual([eyder]);
  });

  it("la hora no la lee nadie, y sin sesión no se pregunta", async () => {
    await expect(consultarComo(db, lu, "select * from public.presence")).rejects.toThrow(/permission denied/);
    await expect(estan(null, false)).rejects.toThrow(/permission denied/);
  });

  it("a quien es de otro equipo no le sale", async () => {
    const [{ id: otro }] = (await db.query<{ id: string }>("insert into public.workspaces (name) values ('Otro') returning id")).rows;
    const [{ workspace_id: mio }] = (await db.query<{ workspace_id: string }>("select workspace_id from public.users where id = $1", [lu])).rows;
    await db.query("update public.users set workspace_id = $1 where id = $2", [otro, lu]);
    expect(await estan(lu, true)).toEqual([]);
    expect(await estan(eyder, true)).toEqual([]);
    await db.query("update public.users set workspace_id = $1 where id = $2", [mio, lu]);
  });
});

describe("La última vez de alguien (sección 47)", () => {
  const vez = async (uid: string | null, de: string) => (await consultarComo<{ v: string | null }>(db, uid, "select public.ultima_vez($1) as v", [de]))[0].v;

  it("la ve su equipo; quien nunca ha entrado no tiene", async () => {
    await db.query("delete from public.presence");
    expect(await vez(lu, eyder)).toBeNull();
    await estan(eyder, true);
    expect(await vez(lu, eyder)).not.toBeNull();
    await expect(vez(null, eyder)).rejects.toThrow(/permission denied/);
  });

  it("de otro equipo no sale", async () => {
    const [{ id: otro }] = (await db.query<{ id: string }>("insert into public.workspaces (name) values ('Tercero') returning id")).rows;
    await db.query("update public.users set workspace_id = $1 where id = $2", [otro, lu]);
    expect(await vez(lu, eyder)).toBeNull();
  });
});
