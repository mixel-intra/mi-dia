import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import {
  aplicarMigracion,
  consultarComo,
  crearBase,
  crearBaseVacia,
  crearCuenta,
  listarMigraciones,
} from "./base-en-memoria";

type Persona = { id: string; workspace_id: string; name: string; email: string; timezone: string | null };

describe("al entrar por primera vez con Google se crea la persona", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await crearBase();
  });

  const persona = async (id: string) =>
    (await db.query<Persona>("select * from public.users where id = $1", [id])).rows[0];

  it("con el mismo id de la cuenta, el nombre de Google y el correo", async () => {
    const id = await crearCuenta(db, { correo: "Ana.Rios@IntraLabs.ai", nombre: "Ana Ríos" });
    const fila = await persona(id);
    expect(fila).toMatchObject({ id, name: "Ana Ríos", email: "ana.rios@intralabs.ai", timezone: null });
  });

  it("si Google no manda full_name usa name, y si no, lo que va antes de la @", async () => {
    const conName = await crearCuenta(db, { correo: "diego@intralabs.ai", metadatos: { name: "Diego Lara" } });
    const sinNombre = await crearCuenta(db, { correo: "sofia@intralabs.ai", metadatos: {} });
    expect((await persona(conName)).name).toBe("Diego Lara");
    expect((await persona(sinNombre)).name).toBe("sofia");
  });

  it("todos los de intralabs.ai quedan en un solo equipo: intra, en Mérida", async () => {
    const { rows } = await db.query<{ name: string; timezone: string; personas: number }>(`
      select w.name, w.timezone, count(u.id)::int as personas
        from public.workspaces w left join public.users u on u.workspace_id = w.id
       group by w.id`);
    // Las 6 dadas de alta por la migración, menos la que se quitó, más las 3 de arriba.
    expect(rows).toEqual([{ name: "intra", timezone: "America/Merida", personas: 8 }]);
  });

  it("una cuenta de otro dominio no tiene fila y no ve nada", async () => {
    const id = await crearCuenta(db, { correo: "alguien@gmail.com", nombre: "Alguien" });
    expect(await persona(id)).toBeUndefined();
    expect(await consultarComo(db, id, "select * from public.users")).toEqual([]);
    expect(await consultarComo(db, id, "select * from public.workspaces")).toEqual([]);
  });

  it("entrar otra vez no duplica ni cambia la fila", async () => {
    const id = await crearCuenta(db, { correo: "luis@intralabs.ai", nombre: "Luis Peña" });
    await db.query("update auth.users set raw_user_meta_data = $2 where id = $1", [
      id,
      JSON.stringify({ full_name: "Otro nombre" }),
    ]);
    expect((await persona(id)).name).toBe("Luis Peña");
    const { rows } = await db.query("select 1 from public.users where id = $1", [id]);
    expect(rows).toHaveLength(1);
  });
});

describe("el equipo queda dado de alta antes de entrar (decisión 74)", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await crearBase();
  });

  const porCorreo = async (correo: string) =>
    (await db.query<Persona>("select * from public.users where email = $1", [correo])).rows;

  it("se le puede asignar una ficha a quien aún no entra; al entrar es suya y la ve", async () => {
    const [provisional] = await porCorreo("lou@intralabs.ai");
    const [mixel] = await porCorreo("mixel@intralabs.ai");
    // Lo que hará «enviar» en la Fase 4: la ficha vive en el tablero de Lou.
    const { rows } = await db.query<{ id: string }>(
      `insert into public.tasks (workspace_id, owner_id, col, position, title, created_by, sent_by, sent_at, is_new)
       values ($1, $2, 'inbox', 1, 'Bienvenida a Mi día', $3, $3, now(), true) returning id`,
      [provisional.workspace_id, provisional.id, mixel.id],
    );
    await db.query("insert into public.notifications (user_id, kind, task_id, actor_id) values ($1, 'new', $2, $3)", [
      provisional.id,
      rows[0].id,
      mixel.id,
    ]);

    const cuenta = await crearCuenta(db, { correo: "lou@intralabs.ai", nombre: "Lou Rivera" });

    expect(await porCorreo("lou@intralabs.ai")).toEqual([
      expect.objectContaining({ id: cuenta, name: "Lou Rivera" }),
    ]);
    expect(await db.query("select 1 from public.users where id = $1", [provisional.id])).toMatchObject({ rows: [] });
    const fichas = await consultarComo<{ title: string }>(db, cuenta, "select title from public.tasks");
    expect(fichas).toEqual([{ title: "Bienvenida a Mi día" }]);
    expect(await consultarComo(db, cuenta, "select kind from public.notifications")).toEqual([{ kind: "new" }]);
  });

  it("si Google no manda nombre, se queda el que tenía", async () => {
    const cuenta = await crearCuenta(db, { correo: "larry@intralabs.ai", metadatos: {} });
    expect(await porCorreo("larry@intralabs.ai")).toEqual([expect.objectContaining({ id: cuenta, name: "Larry" })]);
  });

  it("antes de entrar, su id provisional no es de ninguna cuenta (Supabase no firma sesiones con él)", async () => {
    const [joss] = await porCorreo("joss@intralabs.ai");
    const { rows } = await db.query("select 1 from auth.users where id = $1", [joss.id]);
    expect(rows).toEqual([]);
  });
});

describe("las cuentas que entraron antes de esta fase reciben su fila", () => {
  it("la migración las rellena desde auth.users, con el id de su cuenta", async () => {
    const db = await crearBaseVacia();
    const [inicial, ...resto] = listarMigraciones();
    await aplicarMigracion(db, inicial);

    // Así está hoy la base real: cuentas en auth.users y public.users vacía.
    const { rows } = await db.query<{ id: string }>(
      `insert into auth.users (email, raw_user_meta_data) values
         ('mixel@intralabs.ai', '{"full_name":"Mixel Apellido"}'),
         ('fuera@ejemplo.com',  '{"full_name":"Fuera"}')
       returning id`,
    );
    for (const archivo of resto) await aplicarMigracion(db, archivo);

    const mixel = await db.query<Persona>("select id, name from public.users where email = 'mixel@intralabs.ai'");
    expect(mixel.rows).toEqual([{ id: rows[0].id, name: "Mixel Apellido" }]);
    const { rows: correos } = await db.query<{ email: string }>("select email from public.users order by email");
    expect(correos.map((c) => c.email)).not.toContain("fuera@ejemplo.com");
    expect(correos).toHaveLength(5);
  });
});
