// Conectar calendarios (docs/02, sección 54) contra 20261231000000_conectar_calendarios.sql.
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

const conectar = (uid: string, correo: string, para = uid, secreto = "cifrado") =>
  escribirComo(
    db,
    uid,
    `insert into public.calendar_accounts (user_id, provider, email, secret) values ($1, 'google', $2, $3)
     on conflict (user_id, provider, email) do update set secret = excluded.secret, broken = false`,
    [para, correo, secreto],
  );
const mias = (uid: string) => consultarComo<{ id: string; email: string; secret: string }>(db, uid, "select id, email, secret from public.calendar_accounts order by email");

describe("Conectar calendarios", () => {
  it("cada quien ve, renueva y quita solo las suyas", async () => {
    await conectar(ana, "ana@gmail.com");
    await conectar(ana, "ana@gmail.com", ana, "otro");
    await conectar(lu, "ana@gmail.com");
    expect(await mias(ana)).toMatchObject([{ email: "ana@gmail.com", secret: "otro" }]);
    await escribirComo(db, lu, "delete from public.calendar_accounts where user_id = $1", [ana]);
    await escribirComo(db, lu, "update public.calendar_accounts set secret = 'x' where user_id = $1", [ana]);
    expect(await mias(ana)).toMatchObject([{ secret: "otro" }]);
    await expect(conectar(lu, "lu@gmail.com", ana)).rejects.toThrow();
    await expect(consultarComo(db, null, "select * from public.calendar_accounts")).rejects.toThrow();
  });

  it("al quitar la cuenta lo apartado se queda, sin cuenta; un evento con otro formato no entra", async () => {
    await conectar(ana, "otra@gmail.com");
    const cuenta = (await mias(ana)).find((c) => c.email === "otra@gmail.com")!.id;
    const f = randomUUID();
    await escribirComo(db, ana, `insert into public.tasks (id, workspace_id, owner_id, created_by, position, title, since_on, col) select $1, workspace_id, id, id, 0, 'Propuesta', public.hoy(), 'todo' from public.users where id = $2`, [f, ana]);
    await escribirComo(db, ana, "insert into public.focus_blocks (task_id, user_id, day, from_min, to_min) values ($1, $2, '2026-12-31', 600, 660)", [f, ana]);
    await escribirComo(db, ana, "update public.focus_blocks set account_id = $1, event_id = $2, synced = true where task_id = $3", [cuenta, randomUUID().replaceAll("-", ""), f]);
    await expect(escribirComo(db, ana, "update public.focus_blocks set event_id = '../otro' where task_id = $1", [f])).rejects.toThrow();
    await escribirComo(db, ana, "delete from public.calendar_accounts where id = $1", [cuenta]);
    expect(await consultarComo(db, ana, "select account_id, from_min from public.focus_blocks where task_id = $1", [f])).toEqual([{ account_id: null, from_min: 600 }]);
  });
});
