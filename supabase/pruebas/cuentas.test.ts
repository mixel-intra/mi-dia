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
    expect(rows).toEqual([{ name: "intra", timezone: "America/Merida", personas: 3 }]);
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

describe("las cuentas que entraron antes de esta fase reciben su fila", () => {
  it("la migración las rellena desde auth.users", async () => {
    const db = await crearBaseVacia();
    const [inicial, ...resto] = listarMigraciones();
    await aplicarMigracion(db, inicial);

    // Así está hoy la base real: cuentas en auth.users y public.users vacía.
    const { rows } = await db.query<{ id: string }>(
      `insert into auth.users (email, raw_user_meta_data) values
         ('mixel@intralabs.ai', '{"full_name":"Mixel"}'),
         ('fuera@ejemplo.com',  '{"full_name":"Fuera"}')
       returning id`,
    );
    for (const archivo of resto) await aplicarMigracion(db, archivo);

    const personas = await db.query<Persona>("select id, name, email from public.users");
    expect(personas.rows).toEqual([{ id: rows[0].id, name: "Mixel", email: "mixel@intralabs.ai" }]);
  });
});
