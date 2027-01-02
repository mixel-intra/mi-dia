// De punta a punta (docs/02, sección 54): las consultas de verdad de la app contra las migraciones, con un
// Google de mentiras del otro lado de la red. Solo se simulan las dos orillas: la API de Supabase, que
// aquí se traduce a SQL con la RLS puesta, y la de Google.
import type { PGlite } from "@electric-sql/pglite";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { avisarCitas, conectar, desconectar, guardarAqui, leerAgenda } from "../../src/lib/calendario/nucleo-calendario";
import type { EventoGoogle } from "../../src/lib/calendario/juntas";
import { apartar, quitarApartado } from "../../src/lib/tablero/nucleo-delegar";
import type { Sesion } from "../../src/lib/tablero/nucleo";
import { hoy as hoyEn, sumarDias, ZONA_DEL_EQUIPO } from "../../src/lib/tiempo/tiempo";
import { comoUsuario, crearBase, crearCuenta, escribirComo } from "./base-en-memoria";

const C = { id: "id", secreto: "secreto" };
const HOY = hoyEn(ZONA_DEL_EQUIPO);
const MANANA = sumarDias(HOY, 1);
let db: PGlite;
let ana: Sesion;
let lu: Sesion;

// ── La API de Supabase: lo que usa el calendario, nada más ──
const JSONES = { "content-type": "application/json" };
function rest(uid: string): typeof fetch {
  return async (entrada, o = {}) => {
    const url = new URL(String(entrada));
    const metodo = o.method ?? "GET";
    const nombre = url.pathname.split("/").at(-1)!;
    const valores: unknown[] = [];
    const v = (x: unknown) => `$${valores.push(x)}`;
    const donde: string[] = [];
    let [orden, columnas, conflicto] = ["", "*", ""];
    for (const [k, x] of url.searchParams) {
      const [, no, op, dato] = /^(not\.)?(\w+)\.(.*)$/s.exec(x) ?? [];
      if (k === "select") columnas = x;
      else if (k === "order") orden = ` order by ${x.replace(/\.(asc|desc)/g, " $1")}`;
      else if (k === "on_conflict") conflicto = x;
      else if (k === "columns") continue;
      else if (op === "is") donde.push(`${k} is ${no ? "not " : ""}${dato}`);
      else if (op === "in") donde.push(`${k}::text in (${dato.slice(1, -1).split(",").map((d) => v(d.replace(/^"|"$/g, ""))).join(",")})`);
      else if (op === "eq" || op === "neq") donde.push(`${k}::text ${op === "eq" ? "=" : "<>"} ${v(dato)}`);
      else throw new Error(`Sin simular: ${k}=${x}`);
    }
    const cuerpo = o.body ? (JSON.parse(String(o.body)) as Record<string, unknown>) : {};
    const c = Object.keys(cuerpo);
    const si = donde.length ? ` where ${donde.join(" and ")}` : "";
    const sql =
      nombre === "zona_horaria"
        ? "select public.zona_horaria() as r"
        : nombre === "anotar_citas"
          ? `select public.anotar_citas(${v(JSON.stringify(cuerpo.p_citas))}::jsonb) as r`
        : metodo === "GET"
          ? `select ${columnas} from public.${nombre}${si}${orden}`
          : metodo === "DELETE"
            ? `delete from public.${nombre}${si} returning *`
            : metodo === "PATCH"
              ? `update public.${nombre} set ${c.map((k) => `${k} = ${v(cuerpo[k])}`).join(", ")}${si} returning *`
              : `insert into public.${nombre} (${c.join(", ")}) values (${c.map((k) => v(cuerpo[k])).join(", ")}) on conflict (${conflicto}) do update set ${c.map((k) => `${k} = excluded.${k}`).join(", ")} returning *`;
    try {
      const filas = await comoUsuario(db, uid, async (tx) => (await tx.query<Record<string, unknown>>(sql, valores)).rows);
      // Las fechas viajan como texto.
      const listas = filas.map((f) => Object.fromEntries(Object.entries(f).map(([k, x]) => [k, k === "day" && x instanceof Date ? x.toISOString().slice(0, 10) : x])));
      return new Response(JSON.stringify(["zona_horaria", "anotar_citas"].includes(nombre) ? listas[0].r : listas), { headers: JSONES });
    } catch (e) {
      return new Response(JSON.stringify({ message: (e as Error).message }), { status: 400, headers: JSONES });
    }
  };
}

// ── Google ──
interface CuentaFalsa {
  calendarios: { id: string; primary?: boolean; selected?: boolean; summary?: string; backgroundColor?: string; accessRole?: string }[];
  eventos: Map<string, EventoGoogle & { cal: string }>;
  quitado?: boolean;
}
const google = new Map<string, CuentaFalsa>();
const cuentaGoogle = (permiso: string, correo: string): CuentaFalsa => {
  const c: CuentaFalsa = { calendarios: [{ id: correo, primary: true, selected: true, summary: correo, backgroundColor: "#3f51b5" }], eventos: new Map() };
  google.set(permiso, c);
  return c;
};
const responder = (x: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(x), { status });
vi.stubGlobal("fetch", async (entrada: URL | string, o: RequestInit = {}) => {
  const url = new URL(String(entrada));
  const forma = new URLSearchParams(String(o.body ?? ""));
  if (url.pathname === "/token") {
    const permiso = forma.get("refresh_token")!;
    return google.get(permiso)?.quitado ? responder({ error: "invalid_grant" }, 400) : responder({ access_token: permiso, expires_in: 0 });
  }
  if (url.pathname === "/revoke") {
    google.get(forma.get("token")!)!.quitado = true;
    return responder({});
  }
  const cuenta = google.get(new Headers(o.headers).get("authorization")!.slice(7))!;
  if (url.pathname.endsWith("/calendarList")) return responder({ items: cuenta.calendarios });
  const [, cal0, id] = /calendars\/([^/]+)\/events(?:\/(.+))?$/.exec(url.pathname)!;
  const cal = cal0 === "primary" ? cuenta.calendarios.find((c) => c.primary)!.id : decodeURIComponent(cal0);
  const cuerpo = o.body ? (JSON.parse(String(o.body)) as EventoGoogle) : null;
  if (o.method === "POST") {
    if (cuenta.eventos.has(cuerpo!.id)) return responder({ error: { errors: [{ reason: "duplicate" }] } }, 409);
    cuenta.eventos.set(cuerpo!.id, { ...cuerpo!, cal });
    return responder(cuerpo);
  }
  if (!id) {
    const marca = url.searchParams.get("privateExtendedProperty")?.split("=");
    return responder({ items: [...cuenta.eventos.values()].filter((e) => e.cal === cal && (e.status !== "cancelled" || url.searchParams.has("showDeleted")) && (!marca || e.extendedProperties?.private?.[marca[0]] === marca[1])) });
  }
  const e = cuenta.eventos.get(id);
  if (!e) return responder({}, 404);
  if (o.method === "PATCH") cuenta.eventos.set(id, { ...e, ...cuerpo });
  if (o.method === "DELETE") cuenta.eventos.set(id, { ...e, status: "cancelled" });
  return o.method === "DELETE" ? responder(null, 204) : responder(cuenta.eventos.get(id));
});

beforeAll(async () => {
  db = await crearBase();
  const sesion = async (nombre: string): Promise<Sesion> => {
    const uid = await crearCuenta(db, { correo: `${nombre}@intralabs.ai`, nombre });
    return { uid, supabase: createClient("http://base", "publica", { global: { fetch: rest(uid) }, auth: { persistSession: false } }) };
  };
  [ana, lu] = [await sesion("ana"), await sesion("lu")];
});
afterAll(() => vi.unstubAllGlobals());

const ver = (s: Sesion) => leerAgenda(s, C, HOY, MANANA);
const vivos = (permiso: string) => [...google.get(permiso)!.eventos.values()].filter((e) => e.status !== "cancelled");
const ficha = async (s: Sesion, titulo: string) => {
  const id = randomUUID();
  await escribirComo(db, s.uid, `insert into public.tasks (id, workspace_id, owner_id, created_by, position, title, since_on, col) select $1, workspace_id, id, id, 0, $3, public.hoy(), 'todo' from public.users where id = $2`, [id, s.uid, titulo]);
  return id;
};

describe("Un calendario de Google conectado, de punta a punta", () => {
  it("sin conectar solo sale lo apartado; sin configurar, ni se ofrece", async () => {
    expect(await ver(ana)).toEqual({ ofrece: true, cuentas: [], calendarios: [], eventos: [], apartados: [] });
    expect((await leerAgenda(ana, null, HOY, MANANA)).ofrece).toBe(false);
  });

  it("conecto y salen mis juntas de los calendarios que tengo a la vista; nadie más las ve", async () => {
    const g = cuentaGoogle("p-ana", "ana@gmail.com");
    g.calendarios.push({ id: "equipo@group", selected: true, summary: "Equipo", backgroundColor: "#9fe1e7", accessRole: "reader" }, { id: "apagado@group", summary: "Apagado" });
    const a = { start: { dateTime: `${MANANA}T10:00:00-06:00` }, end: { dateTime: `${MANANA}T11:00:00-06:00` } };
    g.eventos.set("j1", { id: "j1", cal: "ana@gmail.com", iCalUID: "u1", summary: "Junta", hangoutLink: "https://meet.google.com/x", htmlLink: "https://www.google.com/calendar/event?eid=1", ...a });
    g.eventos.set("j1b", { id: "j1b", cal: "equipo@group", iCalUID: "u1", summary: "Junta", ...a });
    g.eventos.set("j2", { id: "j2", cal: "equipo@group", iCalUID: "u2", summary: "De todos", htmlLink: "https://www.google.com/calendar/event?eid=2", ...a });
    g.eventos.set("j3", { id: "j3", cal: "apagado@group", iCalUID: "u3", summary: "No se ve", ...a });
    await conectar(ana, C, "p-ana");
    const x = await ver(ana);
    expect(x.cuentas).toMatchObject([{ correo: "ana@gmail.com", falla: false, guarda: true }]);
    expect(x.calendarios.map((c) => c.nombre)).toEqual(["ana@gmail.com", "Equipo"]);
    expect(x.eventos.map((e) => [e.titulo, e.dia, e.de])).toEqual([["Junta", MANANA, 600], ["De todos", MANANA, 600]]);
    // El del equipo solo lo puede ver: no ofrece cambiarla.
    expect(x.eventos.map((e) => Boolean(e.url))).toEqual([true, false]);
    expect((await ver(lu)).cuentas).toEqual([]);
    expect(JSON.stringify(x)).not.toContain("p-ana");
  });

  it("aparto y se guarda en Google; lo muevo de un lado y del otro; lo quito y se va", async () => {
    const f = await ficha(ana, "Propuesta");
    await apartar(ana, { fichaId: f, dia: MANANA, de: 720, a: 780 });
    let x = await ver(ana);
    expect(x.apartados).toEqual([{ fichaId: f, dia: MANANA, de: 720, a: 780 }]);
    // Sale una sola vez: como apartado, no también como junta.
    expect((await ver(ana)).eventos.map((e) => e.titulo)).toEqual(["Junta", "De todos"]);
    const mio = () => vivos("p-ana").filter((e) => e.summary === "Propuesta");
    expect(mio()).toMatchObject([{ visibility: "private", start: { dateTime: `${MANANA}T12:00:00` } }]);

    await apartar(ana, { fichaId: f, dia: MANANA, de: 900, a: 960 });
    await ver(ana);
    expect(mio()).toMatchObject([{ start: { dateTime: `${MANANA}T15:00:00` } }]);

    const e = google.get("p-ana")!.eventos.get(mio()[0].id)!;
    google.get("p-ana")!.eventos.set(e.id, { ...e, start: { dateTime: `${MANANA}T09:00:00-06:00` }, end: { dateTime: `${MANANA}T09:45:00-06:00` } });
    x = await ver(ana);
    expect(x.apartados).toEqual([{ fichaId: f, dia: MANANA, de: 540, a: 585 }]);

    await quitarApartado(ana, f);
    await ver(ana);
    expect(mio()).toEqual([]);
  });

  it("si lo borro en Google se quita aquí; al terminar el pendiente se quita allá", async () => {
    const [f, g] = [await ficha(ana, "Uno"), await ficha(ana, "Dos")];
    for (const [id, de] of [[f, 600], [g, 720]] as const) await apartar(ana, { fichaId: id, dia: MANANA, de, a: de + 60 });
    await ver(ana);
    const uno = vivos("p-ana").find((e) => e.summary === "Uno")!;
    uno.status = "cancelled";
    await escribirComo(db, ana.uid, "update public.tasks set col = 'done', done_at = now(), done_on = public.hoy() where id = $1", [g]);
    const x = await ver(ana);
    expect(x.apartados.map((b) => b.fichaId)).toEqual([g]);
    expect(vivos("p-ana").filter((e) => e.extendedProperties)).toEqual([]);
    await quitarApartado(ana, g);
  });

  it("con dos cuentas elijo dónde se guarda; si una pierde el permiso lo dice y la otra sigue", async () => {
    cuentaGoogle("p-ana2", "ana@otra.com");
    await conectar(ana, C, "p-ana2");
    const otra = (await ver(ana)).cuentas.find((c) => c.correo === "ana@otra.com")!;
    expect(otra.guarda).toBe(false);
    await guardarAqui(ana, otra.id);
    const f = await ficha(ana, "En la otra");
    await apartar(ana, { fichaId: f, dia: MANANA, de: 600, a: 660 });
    await ver(ana);
    expect(vivos("p-ana2").map((e) => e.summary)).toEqual(["En la otra"]);

    google.get("p-ana")!.quitado = true;
    let x = await ver(ana);
    expect(x.cuentas.map((c) => [c.correo, c.falla])).toEqual([["ana@gmail.com", true], ["ana@otra.com", false]]);
    expect(x.calendarios.map((c) => c.nombre)).toEqual(["ana@otra.com"]);
    // La conecto otra vez: es la misma cuenta, no una más.
    google.set("p-ana-nuevo", { ...google.get("p-ana")!, quitado: false });
    await conectar(ana, C, "p-ana-nuevo");
    x = await ver(ana);
    expect(x.cuentas.map((c) => [c.correo, c.falla])).toEqual([["ana@gmail.com", false], ["ana@otra.com", false]]);

    // Quito la otra: se devuelve el permiso y lo apartado pasa a la que queda.
    await desconectar(ana, C, otra.id);
    expect(google.get("p-ana2")!.quitado).toBe(true);
    x = await ver(ana);
    expect(x.cuentas).toHaveLength(1);
    expect(x.apartados.map((b) => b.fichaId)).toEqual([f]);
    expect(vivos("p-ana-nuevo").filter((e) => e.extendedProperties).map((e) => e.summary)).toEqual(["En la otra"]);
  });

  it("invito a alguien del equipo y le llega a su chat una sola vez; si la cancelo, lo dice", async () => {
    const g = google.get("p-ana-nuevo")!;
    const en = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();
    g.eventos.set("cita1", {
      id: "cita1", cal: "ana@gmail.com", summary: "Arranque de enero", created: en(0.01), organizer: { email: "ana@intralabs.ai", self: true },
      attendees: [{ email: "ana@intralabs.ai", self: true }, { email: "lu@intralabs.ai" }, { email: "cliente@hotel.com" }], start: { dateTime: en(20) }, end: { dateTime: en(21) },
    });
    expect(await avisarCitas(ana, C)).toBe(true);
    expect(await avisarCitas(ana, C)).toBe(false);
    const suyas = async () => (await comoUsuario(db, lu.uid, async (tx) => (await tx.query<{ cita: { titulo: string; cancelada: boolean } }>("select cita from public.mis_tarjetas()")).rows)).map((f) => f.cita);
    expect(await suyas()).toMatchObject([{ titulo: "Arranque de enero", cancelada: false }]);
    g.eventos.set("cita1", { id: "cita1", cal: "ana@gmail.com", status: "cancelled" });
    await avisarCitas(ana, C);
    expect(await suyas()).toMatchObject([{ cancelada: true }]);
  });

  it("nadie quita ni usa la cuenta de otra persona", async () => {
    const suya = (await ver(ana)).cuentas[0].id;
    await desconectar(lu, C, suya);
    await guardarAqui(lu, suya);
    expect((await ver(ana)).cuentas).toHaveLength(1);
  });
});
