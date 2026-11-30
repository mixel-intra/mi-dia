// Aplica todas las migraciones de supabase/migrations, en orden, sobre un PostgreSQL
// vacío en memoria (PGlite). Sirve para saber que una migración corre ANTES de fusionarla,
// sin Docker ni tocar la base real. Uso: pnpm db:probar
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const carpeta = join(import.meta.dirname, "..", "supabase", "migrations");
const archivos = readdirSync(carpeta).filter((f) => f.endsWith(".sql")).sort();

const db = new PGlite();

// Lo mínimo de Supabase que las migraciones usan: roles, auth.users, auth.uid() y la
// publicación de tiempo real. No es Supabase completo; las políticas se prueban de verdad
// contra la base real.
await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create publication supabase_realtime;
`);

for (const archivo of archivos) {
  try {
    await db.exec(readFileSync(join(carpeta, archivo), "utf8"));
    console.log(`ok     ${archivo}`);
  } catch (e) {
    console.error(`FALLA  ${archivo}\n       ${e.message}`);
    process.exit(1);
  }
}

const { rows } = await db.query(`
  select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity order by 1`);
if (rows.length > 0) {
  console.error(`FALLA  tablas sin RLS: ${rows.map((r) => r.relname).join(", ")}`);
  process.exit(1);
}
console.log(`${archivos.length} migraciones aplicadas; todas las tablas tienen RLS.`);
