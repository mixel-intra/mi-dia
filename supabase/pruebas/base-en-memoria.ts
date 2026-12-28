// Un PostgreSQL vacío en memoria (PGlite) con lo mínimo de Supabase y todas las
// migraciones de supabase/migrations. Sirve para probar migraciones, permisos y reglas
// ANTES de fusionar, sin Docker y sin tocar la base real.
//
// Nunca se conecta a la base real. Los datos que aquí se cargan (datos-de-ejemplo.ts)
// mueren con la prueba.
import { PGlite, type Transaction } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const CARPETA = fileURLToPath(new URL("../migrations", import.meta.url));

export function listarMigraciones(): string[] {
  return readdirSync(CARPETA).filter((f) => f.endsWith(".sql")).sort();
}

// Lo que las migraciones esperan encontrar en Supabase: los roles de la API con los
// permisos que Supabase les da por defecto en `public`, auth.users con los metadatos que
// manda Google, auth.uid() leído del JWT y la publicación de tiempo real.
// No es Supabase completo: no hay PostgREST, ni Auth, ni Realtime.
const SUPABASE_MINIMO = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create role supabase_auth_admin nologin;

  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;

  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role, supabase_auth_admin;
  create table auth.users (
    id                 uuid primary key default gen_random_uuid(),
    email              text,
    raw_user_meta_data jsonb not null default '{}',
    created_at         timestamptz not null default now()
  );
  grant all on auth.users to supabase_auth_admin;

  -- Igual que en Supabase: el usuario del JWT de la petición.
  create function auth.uid() returns uuid language sql stable as $$
    select coalesce(
      nullif(current_setting('request.jwt.claim.sub', true), ''),
      (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
    )::uuid
  $$;

  create publication supabase_realtime;

  -- Storage: solo las tablas que tocan las migraciones. El tope de peso lo aplica su API, no la base.
  create schema storage;
  grant usage on schema storage to anon, authenticated, service_role;
  create table storage.buckets (id text primary key, name text not null, public boolean default false, file_size_limit bigint);
  create table storage.objects (
    id         uuid primary key default gen_random_uuid(),
    bucket_id  text references storage.buckets(id),
    name       text,
    owner_id   text,
    metadata   jsonb,
    created_at timestamptz default now(),
    unique (bucket_id, name)
  );
  alter table storage.objects enable row level security;
  grant all on storage.objects, storage.buckets to anon, authenticated, service_role;
`;

/** Base con lo mínimo de Supabase y sin migraciones. */
export async function crearBaseVacia(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SUPABASE_MINIMO);
  return db;
}

export async function aplicarMigracion(db: PGlite, archivo: string): Promise<void> {
  await db.exec(readFileSync(join(CARPETA, archivo), "utf8"));
}

/** Base con todas las migraciones aplicadas, en orden. */
export async function crearBase(): Promise<PGlite> {
  const db = await crearBaseVacia();
  for (const archivo of listarMigraciones()) await aplicarMigracion(db, archivo);
  return db;
}

type Cuenta = { correo: string; nombre?: string; metadatos?: Record<string, unknown> };

/**
 * Simula que alguien entra por primera vez con Google: Supabase Auth inserta en auth.users
 * (como supabase_auth_admin) y el trigger de la migración crea su fila en public.users.
 * Regresa el id de la cuenta.
 */
export async function crearCuenta(db: PGlite, { correo, nombre, metadatos }: Cuenta): Promise<string> {
  const meta = metadatos ?? (nombre ? { full_name: nombre, name: nombre, email: correo } : {});
  return db.transaction(async (tx) => {
    await tx.exec("set local role supabase_auth_admin");
    const { rows } = await tx.query<{ id: string }>(
      "insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id",
      [correo, JSON.stringify(meta)],
    );
    return rows[0].id;
  });
}

/**
 * Corre `fn` como lo haría la API de Supabase: con el rol `authenticated` y el JWT de esa
 * cuenta (auth.uid() = uid), o como `anon` si uid es null. Todo pasa por RLS.
 * Si `fn` lanza un error, la transacción se deshace y el error sale.
 */
export async function comoUsuario<T>(
  db: PGlite,
  uid: string | null,
  fn: (tx: Transaction) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    if (uid) {
      await tx.exec("set local role authenticated");
      await tx.query("select set_config('request.jwt.claims', $1, true)", [
        JSON.stringify({ sub: uid, role: "authenticated" }),
      ]);
    } else {
      await tx.exec("set local role anon");
    }
    return fn(tx);
  });
}

/** Atajo: una consulta como cierta cuenta; regresa las filas. */
export async function consultarComo<F = Record<string, unknown>>(
  db: PGlite,
  uid: string | null,
  sql: string,
  parametros: unknown[] = [],
): Promise<F[]> {
  return comoUsuario(db, uid, async (tx) => (await tx.query<F>(sql, parametros)).rows);
}

/** Atajo: una escritura como cierta cuenta; regresa cuántas filas tocó. */
export async function escribirComo(
  db: PGlite,
  uid: string | null,
  sql: string,
  parametros: unknown[] = [],
): Promise<number> {
  return comoUsuario(db, uid, async (tx) => (await tx.query(sql, parametros)).affectedRows ?? 0);
}
