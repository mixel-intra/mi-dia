// Fase 4: delegar (docs/02, secciones 3, 4 y 5) contra la migración 20261202013353_delegar.sql,
// en PGlite, con dos cuentas del equipo (Eyder envía, David recibe) y una tercera (Lou).
// Cada llamada corre con el rol `authenticated` y el auth.uid() de esa cuenta, como la API.
import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { relojDe } from "../../src/lib/tablero/fechas";
import { filaEditable } from "../../src/lib/tablero/filas";
import { crear } from "../../src/lib/tablero/reglas";
import { consultarComo, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

let db: PGlite;
let eyder: string;
let david: string;
let lou: string;
let deFuera: string;
let hoy: string;

beforeAll(async () => {
  db = await crearBase();
  eyder = await crearCuenta(db, { correo: "eyder@intralabs.ai", nombre: "Eyder Carrillo" });
  david = await crearCuenta(db, { correo: "david@intralabs.ai", nombre: "David" });
  lou = await crearCuenta(db, { correo: "lou@intralabs.ai", nombre: "Lou" });
  deFuera = await crearCuenta(db, { correo: "alguien@gmail.com", nombre: "Alguien" });
  [{ hoy }] = await consultarComo<{ hoy: string }>(db, eyder, "select public.hoy()::text as hoy");
});

async function nuevaFicha(uid: string, titulo = "Agendar llamada con el hotel", col: "todo" | "doing" = "todo"): Promise<string> {
  const ficha = crear([], { id: randomUUID(), col, title: titulo }, relojDe("America/Merida"))!.despues[0];
  const datos: Record<string, unknown> = { id: ficha.id, owner_id: uid, created_by: uid, ...filaEditable(ficha) };
  const columnas = Object.keys(datos);
  await escribirComo(
    db,
    uid,
    `insert into public.tasks (workspace_id, ${columnas.join(", ")})
     select workspace_id, ${columnas.map((_, i) => `$${i + 1}`).join(", ")} from public.users where id = $${columnas.length + 1}`,
    [...Object.values(datos), uid],
  );
  return ficha.id;
}

const enviar = (uid: string, ficha: string, para: string) =>
  consultarComo(db, uid, "select public.enviar_ficha($1, $2)", [ficha, para]);
const retirar = (uid: string, ficha: string) => consultarComo(db, uid, "select public.retirar_ficha($1)", [ficha]);
const toque = (uid: string, ficha: string) => consultarComo(db, uid, "select public.dar_toque($1)", [ficha]);
const comentar = (uid: string, ficha: string, texto: string) =>
  escribirComo(db, uid, "insert into public.comments (task_id, author_id, body) values ($1, $2, $3)", [ficha, uid, texto]);
const tablero = (uid: string) =>
  consultarComo<{ id: string; col: string; sent_by: string | null; is_new: boolean }>(
    db,
    uid,
    "select id, col, sent_by, is_new from public.tasks order by col, position",
  );
const enviados = (uid: string) =>
  consultarComo<{ id: string; owner_id: string; col: string; since_on: string }>(
    db,
    uid,
    "select id, owner_id, col, since_on::text from public.enviados()",
  );
/** No leídos de `uid` en una ficha: mensajes de otros después de lo que leyó. */
const noLeidos = async (uid: string, ficha: string) =>
  (
    await consultarComo<{ n: number }>(
      db,
      uid,
      `select count(*)::int as n from public.comments c
        where c.task_id = $1 and c.kind = 'message' and c.author_id <> $2
          and c.created_at > coalesce((select last_read_at from public.comment_reads r
                                        where r.task_id = $1 and r.user_id = $2), '-infinity')`,
      [ficha, uid],
    )
  )[0].n;

describe("02 · 3. Enviar, Recibidos y Enviados", () => {
  it("Eyder envía a David → desaparece de su tablero y aparece primera en Recibidos de David, nueva y «De Eyder»", async () => {
    const yaTenia = await nuevaFicha(eyder, "Otra que ya tenía");
    await enviar(eyder, yaTenia, david);
    const ficha = await nuevaFicha(eyder);
    await enviar(eyder, ficha, david);

    expect((await tablero(eyder)).some((f) => f.id === ficha)).toBe(false);
    const recibidos = (await tablero(david)).filter((f) => f.col === "inbox");
    expect(recibidos[0]).toEqual({ id: ficha, col: "inbox", sent_by: eyder, is_new: true });
    const [enviado] = (await enviados(eyder)).filter((e) => e.id === ficha);
    expect(enviado).toMatchObject({ owner_id: david, col: "inbox", since_on: hoy });
  });

  it("David la pasa a Hoy → Eyder ve «Hoy» y «ahí desde hoy»; ya no la puede retirar", async () => {
    const ficha = await nuevaFicha(eyder, "Probar el flujo de recuperación");
    await enviar(eyder, ficha, david);
    expect(await escribirComo(db, david, "update public.tasks set col = 'doing', is_new = false where id = $1", [ficha])).toBe(1);
    const [enviado] = (await enviados(eyder)).filter((e) => e.id === ficha);
    expect(enviado).toMatchObject({ col: "doing", since_on: hoy });
    await expect(retirar(eyder, ficha)).rejects.toThrow(/Ya la acomodó/);
  });

  it("retirar mientras sigue en Recibidos: vuelve a mi Por hacer, sin remitente y sin conversación", async () => {
    const ficha = await nuevaFicha(eyder, "Fotos del equipo");
    await enviar(eyder, ficha, david);
    await comentar(eyder, ficha, "¿Te late el viernes?");
    await retirar(eyder, ficha);
    const mia = (await tablero(eyder)).find((f) => f.id === ficha);
    expect(mia).toEqual({ id: ficha, col: "todo", sent_by: null, is_new: false });
    expect((await tablero(david)).some((f) => f.id === ficha)).toBe(false);
    const [{ n }] = await consultarComo<{ n: number }>(db, eyder, "select count(*)::int as n from public.comments where task_id = $1", [ficha]);
    expect(n).toBe(0);
  });

  it("solo el remitente retira, y una ficha recibida no se reenvía", async () => {
    const ficha = await nuevaFicha(eyder);
    await enviar(eyder, ficha, david);
    await expect(retirar(lou, ficha)).rejects.toThrow(/No existe/);
    await expect(retirar(david, ficha)).rejects.toThrow(/No existe/);
    await expect(enviar(david, ficha, lou)).rejects.toThrow(/no se puede reenviar/);
  });

  it("no se envía a uno mismo, a alguien de fuera ni una ficha ajena; sin sesión no se puede", async () => {
    const ficha = await nuevaFicha(eyder);
    await expect(enviar(eyder, ficha, eyder)).rejects.toThrow(/no es de tu equipo/);
    await expect(enviar(eyder, ficha, deFuera)).rejects.toThrow(/no es de tu equipo/);
    await expect(enviar(lou, ficha, david)).rejects.toThrow(/No existe/);
    await expect(enviar(eyder, ficha, randomUUID())).rejects.toThrow(/no es de tu equipo/);
    await expect(consultarComo(db, null, "select public.enviar_ficha($1, $2)", [ficha, david])).rejects.toThrow(/permission denied/);
  });

  it("al enviarla sale del plan del día del remitente", async () => {
    const ficha = await nuevaFicha(eyder, "En mi plan", "doing");
    const { rows } = await db.query<{ id: string }>(
      "insert into public.day_plans (user_id, local_day, started_at) values ($1, $2, now()) returning id",
      [eyder, hoy],
    );
    await db.query("insert into public.day_plan_items (plan_id, task_id) values ($1, $2)", [rows[0].id, ficha]);
    await enviar(eyder, ficha, david);
    const { rows: items } = await db.query("select * from public.day_plan_items where task_id = $1", [ficha]);
    expect(items).toEqual([]);
  });
});

describe("02 · 4. Conversación", () => {
  it("David escribe → Eyder tiene 1 sin leer → la abre → 0; los propios nunca cuentan", async () => {
    const ficha = await nuevaFicha(eyder, "Accesos del pixel");
    await enviar(eyder, ficha, david);
    await comentar(eyder, ficha, "¿Cómo vas con esto?");
    expect(await noLeidos(eyder, ficha)).toBe(0);
    expect(await comentar(david, ficha, "Hoy queda.")).toBe(1);
    expect(await noLeidos(eyder, ficha)).toBe(1);
    expect(await noLeidos(david, ficha)).toBe(1); // el de Eyder

    await escribirComo(
      db,
      eyder,
      `insert into public.comment_reads (task_id, user_id, last_read_at) values ($1, $2, now())
       on conflict (task_id, user_id) do update set last_read_at = now()`,
      [ficha, eyder],
    );
    expect(await noLeidos(eyder, ficha)).toBe(0);
  });

  it("solo remitente y destinatario: un tercero no la lee ni escribe; nadie escribe a nombre de otro", async () => {
    const ficha = await nuevaFicha(eyder);
    await enviar(eyder, ficha, david);
    await comentar(eyder, ficha, "Hola");
    expect(await consultarComo(db, lou, "select * from public.comments where task_id = $1", [ficha])).toEqual([]);
    await expect(comentar(lou, ficha, "Me meto")).rejects.toThrow(/row-level security/);
    await expect(
      escribirComo(db, david, "insert into public.comments (task_id, author_id, body) values ($1, $2, 'Soy Eyder')", [ficha, eyder]),
    ).rejects.toThrow(/row-level security/);
    await expect(comentar(david, ficha, "   ")).rejects.toThrow(/row-level security/);
  });

  it("no hay conversación en una ficha propia", async () => {
    const ficha = await nuevaFicha(eyder);
    await expect(comentar(eyder, ficha, "Nota para mí")).rejects.toThrow(/row-level security/);
  });
});

describe("02 · 5. El toque", () => {
  it("dos toques el mismo día → solo uno, una sola línea en la conversación, que no cuenta como mensaje", async () => {
    const ficha = await nuevaFicha(eyder, "Presupuesto de pauta");
    await enviar(eyder, ficha, david);
    await toque(eyder, ficha);
    await expect(toque(eyder, ficha)).rejects.toThrow(/Ya diste un toque hoy/);
    const lineas = await consultarComo<{ kind: string }>(db, david, "select kind from public.comments where task_id = $1", [ficha]);
    expect(lineas).toEqual([{ kind: "nudge" }]);
    expect(await noLeidos(david, ficha)).toBe(0);
    const toques = await consultarComo(db, david, "select * from public.nudges where task_id = $1", [ficha]);
    expect(toques).toHaveLength(1);
  });

  it("toque ayer y otro hoy → permitido", async () => {
    const ficha = await nuevaFicha(eyder);
    await enviar(eyder, ficha, david);
    await db.query(
      "insert into public.nudges (task_id, from_user, to_user, local_day) values ($1, $2, $3, $4::date - 1)",
      [ficha, eyder, david, hoy],
    );
    await toque(eyder, ficha);
    const { rows } = await db.query("select local_day from public.nudges where task_id = $1", [ficha]);
    expect(rows).toHaveLength(2);
  });

  it("el destinatario abre la ficha → visto, «Urge» sigue; la mueve a Hoy → «Urge» desaparece", async () => {
    const ficha = await nuevaFicha(eyder);
    await enviar(eyder, ficha, david);
    await toque(eyder, ficha);
    expect(
      await escribirComo(db, david, "update public.nudges set seen_at = now() where task_id = $1 and seen_at is null", [ficha]),
    ).toBe(1);
    const activos = () =>
      consultarComo(db, david, "select * from public.nudges where task_id = $1 and cleared_at is null", [ficha]);
    expect(await activos()).toHaveLength(1);
    await escribirComo(db, david, "update public.tasks set col = 'doing' where id = $1", [ficha]);
    expect(await activos()).toHaveLength(0);
  });

  it("no se puede dar toque a un pendiente en Hecho, ni a uno que no envié", async () => {
    const ficha = await nuevaFicha(eyder);
    await enviar(eyder, ficha, david);
    await escribirComo(db, david, "update public.tasks set col = 'done', done_at = now(), done_on = current_date where id = $1", [ficha]);
    await expect(toque(eyder, ficha)).rejects.toThrow(/Hecho/);
    const propia = await nuevaFicha(lou);
    await expect(toque(eyder, propia)).rejects.toThrow(/No existe/);
  });

  it("nadie crea toques ni líneas de toque a mano, ni cambia de quién es", async () => {
    const ficha = await nuevaFicha(eyder);
    await enviar(eyder, ficha, david);
    await expect(
      escribirComo(db, eyder, "insert into public.nudges (task_id, from_user, to_user, local_day) values ($1, $2, $3, current_date)", [ficha, eyder, david]),
    ).rejects.toThrow(/permission denied/);
    await expect(
      escribirComo(db, eyder, "insert into public.comments (task_id, author_id, kind, body) values ($1, $2, 'nudge', '')", [ficha, eyder]),
    ).rejects.toThrow(/row-level security/);
    await toque(eyder, ficha);
    await expect(escribirComo(db, david, "update public.nudges set cleared_at = now() where task_id = $1", [ficha])).rejects.toThrow(
      /permission denied/,
    );
  });
});

describe("Tiempo real", () => {
  it("tasks, comments y nudges están en la publicación de Supabase Realtime", async () => {
    const { rows } = await db.query<{ tablename: string }>(
      "select tablename from pg_publication_tables where pubname = 'supabase_realtime' order by tablename",
    );
    expect(rows.map((r) => r.tablename)).toEqual(expect.arrayContaining(["comments", "nudges", "tasks"]));
  });
});

// La app guarda «lo leído» y «lo visto» con upsert de supabase-js. PostgREST lo convierte en
// `on conflict ... do update set` de TODAS las columnas que manda, llaves incluidas: sin permiso
// de update en user_id y task_id, la base responde «permission denied» (se vio en Enviados).
describe("Upsert como lo manda la app (PostgREST)", () => {
  it("abrir la conversación dos veces guarda lo leído sin «permission denied»", async () => {
    const ficha = await nuevaFicha(eyder, "Cotización del evento");
    await enviar(eyder, ficha, david);
    const upsert = () =>
      escribirComo(
        db,
        eyder,
        `insert into public.comment_reads (task_id, user_id, last_read_at) values ($1, $2, now())
         on conflict (task_id, user_id) do update
           set task_id = excluded.task_id, user_id = excluded.user_id, last_read_at = excluded.last_read_at`,
        [ficha, eyder],
      );
    await upsert();
    await expect(upsert()).resolves.toBe(1);
  });

  it("abrir Enviados dos veces guarda lo visto sin «permission denied»", async () => {
    const ficha = await nuevaFicha(eyder, "Fotos del salón");
    await enviar(eyder, ficha, david); // enviar_ficha ya deja una fila en sent_views
    await expect(
      escribirComo(
        db,
        eyder,
        `insert into public.sent_views (user_id, task_id, seen_col, seen_at) values ($1, $2, 'inbox', now())
         on conflict (user_id, task_id) do update
           set user_id = excluded.user_id, task_id = excluded.task_id, seen_col = excluded.seen_col, seen_at = excluded.seen_at`,
        [eyder, ficha],
      ),
    ).resolves.toBe(1);
  });

  it("con el upsert nadie se pasa lo leído o lo visto a una ficha ajena", async () => {
    const mia = await nuevaFicha(eyder, "Menú de la cena");
    await enviar(eyder, mia, david);
    const ajena = await nuevaFicha(lou, "Algo de Lou");
    await expect(
      escribirComo(db, eyder, "update public.comment_reads set task_id = $1 where user_id = $2", [ajena, eyder]),
    ).rejects.toThrow(/row-level security/);
    await expect(
      escribirComo(db, eyder, "update public.sent_views set task_id = $1 where task_id = $2", [ajena, mia]),
    ).rejects.toThrow(/row-level security/);
  });
});
