import "server-only";

// Hablar con Google Calendar: pedir permiso, renovarlo y leer o escribir eventos.
// https://developers.google.com/identity/protocols/oauth2/web-server
// https://developers.google.com/workspace/calendar/api/v3/reference

import { createHash } from "node:crypto";
import { sumarDias } from "@/lib/tiempo/tiempo";
import { MARCA, type CalendarioGoogle, type EventoGoogle } from "./juntas";

export interface Credenciales {
  id: string;
  secreto: string;
}
/** Sin las dos, conectar no se ofrece y nada falla (docs/despliegue.md). */
export function credenciales(id = process.env.GOOGLE_CALENDARIO_ID, secreto = process.env.GOOGLE_CALENDARIO_SECRETO): Credenciales | null {
  return id?.trim() && secreto?.trim() ? { id: id.trim(), secreto: secreto.trim() } : null;
}

/** Ver y cambiar eventos, y saber qué calendarios tiene. Nada más. */
export const PERMISOS = ["https://www.googleapis.com/auth/calendar.events", "https://www.googleapis.com/auth/calendar.calendarlist.readonly"] as const;

/** Quitó el permiso, o Google ya no lo acepta: hay que volver a conectar. */
export class SinPermiso extends Error {}
export class ErrorDeGoogle extends Error {
  constructor(
    readonly codigo: number,
    readonly motivo: string,
  ) {
    super(`Google Calendar respondió ${codigo}${motivo ? ` (${motivo})` : ""}`);
  }
}

const ESPERA = 12_000;

export function urlDePermiso(c: Credenciales, o: { regreso: string; estado: string; verificador: string }): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: c.id,
    redirect_uri: o.regreso,
    response_type: "code",
    scope: PERMISOS.join(" "),
    state: o.estado,
    code_challenge: createHash("sha256").update(o.verificador).digest("base64url"),
    code_challenge_method: "S256",
    // Para seguir leyendo sin que esté aquí; con `consent` Google lo da cada vez, no solo la primera.
    access_type: "offline",
    prompt: "select_account consent",
  }).toString();
  return url.toString();
}

interface Pase {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
}
async function pedirPase(c: Credenciales, cuerpo: Record<string, string>): Promise<Pase> {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ client_id: c.id, client_secret: c.secreto, ...cuerpo }),
    signal: AbortSignal.timeout(ESPERA),
    cache: "no-store",
  });
  const j = (await r.json().catch(() => ({}))) as Pase & { error?: string };
  if (j.error === "invalid_grant") throw new SinPermiso("Google ya no acepta el permiso");
  if (!r.ok) throw new ErrorDeGoogle(r.status, j.error ?? "");
  return j;
}

/** Cambia el código por el permiso. Nulo si no marcó todo lo que se pide. */
export async function canjear(c: Credenciales, codigo: string, verificador: string, regreso: string): Promise<{ permiso: string } | null> {
  const p = await pedirPase(c, { grant_type: "authorization_code", code: codigo, code_verifier: verificador, redirect_uri: regreso });
  const dados = (p.scope ?? "").split(" ");
  if (!p.refresh_token || !PERMISOS.every((x) => dados.includes(x))) {
    await revocar(p.refresh_token ?? p.access_token);
    return null;
  }
  return { permiso: p.refresh_token };
}

export async function revocar(permiso: string): Promise<void> {
  await fetch("https://oauth2.googleapis.com/revoke", { method: "POST", body: new URLSearchParams({ token: permiso }), signal: AbortSignal.timeout(ESPERA), cache: "no-store" }).catch(() => undefined);
}

/** El pase dura una hora: se guarda en la memoria del servidor, nunca en la base. */
const pases = new Map<string, { pase: string; vence: number }>();
async function paseDe(c: Credenciales, permiso: string): Promise<string> {
  const g = pases.get(permiso);
  if (g && g.vence > Date.now()) return g.pase;
  const p = await pedirPase(c, { grant_type: "refresh_token", refresh_token: permiso });
  if (pases.size > 200) pases.clear();
  pases.set(permiso, { pase: p.access_token, vence: Date.now() + (p.expires_in - 120) * 1000 });
  return p.access_token;
}

type Consulta = Record<string, string | readonly string[]>;

/** Lo que Mi día necesita del calendario de alguien. Outlook e iCloud entran con esta misma forma. */
export interface Cliente {
  calendarios(): Promise<CalendarioGoogle[]>;
  /** Los eventos que tocan esos días, ya con cada repetición por separado. */
  eventos(calendario: string, desde: string, hasta: string): Promise<EventoGoogle[]>;
  /** Lo de su calendario principal que cambió desde entonces y aún no pasa; lo que se repite, una vez. */
  recientes(desde: string, ahora: string): Promise<EventoGoogle[]>;
  /** Los que puso Mi día para esta persona, de `desde` en adelante, en su calendario principal. */
  mios(uid: string, desde: string): Promise<EventoGoogle[]>;
  uno(id: string): Promise<EventoGoogle | null>;
  crear(id: string, evento: object): Promise<void>;
  cambiar(id: string, evento: object): Promise<void>;
  quitar(id: string): Promise<void>;
}

export function clienteGoogle(c: Credenciales, permiso: string): Cliente {
  const pedir = async <T>(metodo: string, ruta: string, consulta: Consulta = {}, cuerpo?: object, otraVez = true): Promise<T> => {
    const url = new URL(`https://www.googleapis.com/calendar/v3/${ruta}`);
    for (const [k, v] of Object.entries(consulta)) for (const x of [v].flat()) url.searchParams.append(k, x);
    const r = await fetch(url, {
      method: metodo,
      headers: { authorization: `Bearer ${await paseDe(c, permiso)}`, ...(cuerpo ? { "content-type": "application/json" } : {}) },
      ...(cuerpo ? { body: JSON.stringify(cuerpo) } : {}),
      signal: AbortSignal.timeout(ESPERA),
      cache: "no-store",
    });
    if (r.ok) return (r.status === 204 ? undefined : await r.json()) as T;
    // El pase guardado pudo dejar de servir: se pide otro, una sola vez.
    if (r.status === 401) {
      pases.delete(permiso);
      if (otraVez) return pedir(metodo, ruta, consulta, cuerpo, false);
      throw new SinPermiso("Google no acepta el pase");
    }
    const j = (await r.json().catch(() => null)) as { error?: { errors?: { reason?: string }[] } } | null;
    const motivo = j?.error?.errors?.[0]?.reason ?? "";
    if (motivo === "insufficientPermissions") throw new SinPermiso(motivo);
    throw new ErrorDeGoogle(r.status, motivo);
  };
  const lista = async <T>(ruta: string, consulta: Consulta): Promise<T[]> => {
    const todo: T[] = [];
    let pagina: string | undefined;
    // Nadie llega a cuatro páginas en un mes; el tope evita dar vueltas si algo sale mal.
    for (let n = 0; n < 4; n++) {
      const r = await pedir<{ items?: T[]; nextPageToken?: string }>("GET", ruta, { ...consulta, ...(pagina ? { pageToken: pagina } : {}) });
      todo.push(...(r.items ?? []));
      pagina = r.nextPageToken;
      if (!pagina) break;
    }
    return todo;
  };
  const de = (calendario: string) => `calendars/${encodeURIComponent(calendario)}/events`;
  const sinAvisar = { sendUpdates: "none" };
  return {
    calendarios: () => lista<CalendarioGoogle>("users/me/calendarList", { maxResults: "250" }),
    // Un día de más por lado: los límites van en UTC y el día es el de la persona.
    eventos: (calendario, desde, hasta) =>
      lista<EventoGoogle>(de(calendario), { singleEvents: "true", orderBy: "startTime", maxResults: "2500", timeMin: `${sumarDias(desde, -1)}T00:00:00Z`, timeMax: `${sumarDias(hasta, 2)}T00:00:00Z` }),
    recientes: (desde, ahora) => lista<EventoGoogle>(de("primary"), { singleEvents: "false", showDeleted: "true", maxResults: "250", updatedMin: desde, timeMin: ahora }),
    mios: (uid, desde) => lista<EventoGoogle>(de("primary"), { privateExtendedProperty: `${MARCA}=${uid}`, singleEvents: "true", maxResults: "2500", timeMin: `${sumarDias(desde, -1)}T00:00:00Z` }),
    uno: async (id) => {
      try {
        return await pedir<EventoGoogle>("GET", `${de("primary")}/${id}`);
      } catch (e) {
        if (e instanceof ErrorDeGoogle && (e.codigo === 404 || e.codigo === 410)) return null;
        throw e;
      }
    },
    crear: (id, evento) => pedir("POST", de("primary"), sinAvisar, { ...evento, id }),
    cambiar: (id, evento) => pedir("PATCH", `${de("primary")}/${id}`, sinAvisar, evento),
    quitar: async (id) => {
      try {
        await pedir("DELETE", `${de("primary")}/${id}`, sinAvisar);
      } catch (e) {
        if (!(e instanceof ErrorDeGoogle && (e.codigo === 404 || e.codigo === 410))) throw e;
      }
    },
  };
}
