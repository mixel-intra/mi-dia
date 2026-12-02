import type { PGlite } from "@electric-sql/pglite";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { aplicarMigracion, crearBaseVacia, listarMigraciones } from "./base-en-memoria";

describe("las migraciones aplican en un PostgreSQL vacío", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await crearBaseVacia();
  });

  // En orden, una por una: si una falla, la prueba dice cuál.
  it.each(listarMigraciones())("aplica %s", async (archivo) => {
    await aplicarMigracion(db, archivo);
  });

  it("toda tabla de public tiene RLS", async () => {
    const { rows } = await db.query<{ tabla: string }>(`
      select c.relname as tabla from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity order by 1`);
    expect(rows.map((r) => r.tabla)).toEqual([]);
  });

  it("ninguna política es para anon: sin sesión no se ve nada", async () => {
    const { rows } = await db.query<{ politica: string }>(`
      select tablename || ': ' || policyname as politica from pg_policies
       where schemaname = 'public' and not (roles <@ array['authenticated']::name[])`);
    expect(rows.map((r) => r.politica)).toEqual([]);
  });

  it("la base empieza sin datos de ejemplo: solo el equipo, su gente y sus etiquetas; ninguna ficha", async () => {
    const { rows: tablas } = await db.query<{ tabla: string }>(`
      select c.relname as tabla from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' order by 1`);
    const conFilas: Record<string, number> = {};
    for (const { tabla } of tablas) {
      const { rows } = await db.query<{ n: number }>(`select count(*)::int as n from public.${tabla}`);
      if (rows[0].n > 0) conFilas[tabla] = rows[0].n;
    }
    expect(conFilas).toEqual({ workspaces: 1, users: 6, tags: 5 });
    const { rows: etiquetas } = await db.query<{ name: string; color: string }>("select name, color from public.tags");
    expect(Object.fromEntries(etiquetas.map((e) => [e.name, e.color]))).toEqual({
      Ventas: "#0a84ff",
      Marketing: "#bf5af2",
      Producto: "#30b0c7",
      Finanzas: "#34c759",
      Operación: "#ff9f0a",
    });
    const { rows: personas } = await db.query<{ email: string }>("select email from public.users order by email");
    expect(personas.map((p) => p.email)).toEqual(
      ["david", "eyder", "joss", "larry", "lou", "mixel"].map((n) => `${n}@intralabs.ai`),
    );
  });

  it("no hay semilla que Supabase pudiera aplicar (supabase/seed.sql)", () => {
    expect(existsSync(fileURLToPath(new URL("../seed.sql", import.meta.url)))).toBe(false);
  });
});
