// Clientes (decisión 188) contra la migración *_clientes.sql, en PGlite.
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

async function nuevaFicha(uid: string, titulo: string, cliente: string | null = null): Promise<string> {
  const id = randomUUID();
  await escribirComo(
    db,
    uid,
    `insert into public.tasks (id, workspace_id, owner_id, created_by, position, title, since_on, client_id)
     select $1, workspace_id, id, id, 0, $2, public.hoy(), $4 from public.users where id = $3`,
    [id, titulo, uid, cliente],
  );
  return id;
}

async function nuevoCliente(uid: string, nombre: string): Promise<string> {
  const id = randomUUID();
  await escribirComo(db, uid, "insert into public.clients (id, name) values ($1, $2)", [id, nombre]);
  return id;
}

const clienteDe = async (uid: string, ficha: string) =>
  (await consultarComo<{ client_id: string | null }>(db, uid, "select client_id from public.tasks where id = $1", [ficha]))[0]?.client_id;

describe("Clientes en la base", () => {
  it("se empieza sin clientes y el administrador es Eyder, nadie más", async () => {
    expect(await consultarComo(db, ana, "select * from public.clients")).toEqual([]);
    const admins = await consultarComo<{ id: string }>(db, ana, "select id from public.users where is_admin");
    expect(admins.map((a) => a.id)).toEqual([eyder]);
  });

  it("nadie se hace administrador solo", async () => {
    await expect(escribirComo(db, ana, "update public.users set is_admin = true where id = $1", [ana])).rejects.toThrow(SIN_PERMISO);
  });

  it("el administrador crea clientes y todo el equipo los ve", async () => {
    await nuevoCliente(eyder, "Hilton");
    expect((await consultarComo<{ name: string }>(db, ana, "select name from public.clients")).map((c) => c.name)).toEqual(["Hilton"]);
  });

  it("quien no es administrador no crea, renombra ni borra clientes", async () => {
    const [{ id }] = await consultarComo<{ id: string }>(db, ana, "select id from public.clients where name = 'Hilton'");
    await expect(nuevoCliente(ana, "Ajeno")).rejects.toThrow(SIN_PERMISO);
    expect(await escribirComo(db, ana, "update public.clients set name = 'Otro' where id = $1", [id])).toBe(0);
    expect(await escribirComo(db, ana, "delete from public.clients where id = $1", [id])).toBe(0);
  });

  it("no se repite el nombre (sin importar mayúsculas) y va de 1 a 40 letras sin espacios a los lados", async () => {
    await expect(nuevoCliente(eyder, "HILTON")).rejects.toThrow(/clients_nombre_por_equipo/);
    await expect(nuevoCliente(eyder, "  ")).rejects.toThrow(/clients_name_check/);
    await expect(nuevoCliente(eyder, " Maspor ")).rejects.toThrow(/clients_name_check/);
    await expect(nuevoCliente(eyder, "x".repeat(41))).rejects.toThrow(/clients_name_check/);
  });

  it("el administrador renombra; el equipo no cambia de un cliente", async () => {
    const id = await nuevoCliente(eyder, "Maspor");
    expect(await escribirComo(db, eyder, "update public.clients set name = 'Maspor Marine' where id = $1", [id])).toBe(1);
    await expect(escribirComo(db, eyder, "update public.clients set workspace_id = gen_random_uuid() where id = $1", [id])).rejects.toThrow(SIN_PERMISO);
  });

  it("cualquiera le pone, cambia y quita el cliente a su ficha; a una ajena no", async () => {
    const [{ id: hilton }] = await consultarComo<{ id: string }>(db, ana, "select id from public.clients where name = 'Hilton'");
    const ficha = await nuevaFicha(ana, "Propuesta", hilton);
    expect(await clienteDe(ana, ficha)).toBe(hilton);
    expect(await escribirComo(db, ana, "update public.tasks set client_id = null where id = $1", [ficha])).toBe(1);
    expect(await clienteDe(ana, ficha)).toBeNull();
    expect(await escribirComo(db, eyder, "update public.tasks set client_id = $2 where id = $1", [ficha, hilton])).toBe(0);
  });

  it("no se usa un cliente de otro equipo", async () => {
    const { rows } = await db.query<{ id: string }>(
      "insert into public.workspaces (name, email_domain) values ('otro equipo', 'clientes-otro.mx') returning id",
    );
    const ajeno = randomUUID();
    await db.query("insert into public.clients (id, workspace_id, name) values ($1, $2, 'De otro equipo')", [ajeno, rows[0].id]);
    expect(await consultarComo(db, eyder, "select 1 from public.clients where id = $1", [ajeno])).toEqual([]);
    await expect(nuevaFicha(eyder, "Con cliente ajeno", ajeno)).rejects.toThrow(SIN_PERMISO);
    const mia = await nuevaFicha(eyder, "Sin cliente");
    await expect(escribirComo(db, eyder, "update public.tasks set client_id = $2 where id = $1", [mia, ajeno])).rejects.toThrow(SIN_PERMISO);
  });

  it("al enviar la ficha, el cliente viaja con ella y quien la recibe lo puede cambiar", async () => {
    const [{ id: hilton }] = await consultarComo<{ id: string }>(db, eyder, "select id from public.clients where name = 'Hilton'");
    const [{ id: maspor }] = await consultarComo<{ id: string }>(db, eyder, "select id from public.clients where name = 'Maspor Marine'");
    const ficha = await nuevaFicha(eyder, "Cotización para Ana", hilton);
    await consultarComo(db, eyder, "select public.enviar_ficha($1, $2)", [ficha, ana]);
    expect(await clienteDe(ana, ficha)).toBe(hilton);
    expect(await escribirComo(db, ana, "update public.tasks set client_id = $2 where id = $1", [ficha, maspor])).toBe(1);
    expect(await clienteDe(ana, ficha)).toBe(maspor);
  });

  it("borrar un cliente deja sus fichas sin cliente, no las borra", async () => {
    const temporal = await nuevoCliente(eyder, "Temporal");
    const ficha = await nuevaFicha(ana, "De un cliente que se va", temporal);
    expect(await escribirComo(db, eyder, "delete from public.clients where id = $1", [temporal])).toBe(1);
    expect(await clienteDe(ana, ficha)).toBeNull();
  });
});
