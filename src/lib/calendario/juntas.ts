// De los eventos de Google a los de Mi día, y al revés (docs/02, sección 54). Funciones puras.

import { yaPaso, type Bloque, type Evento } from "@/lib/tablero/calendario";
import { diaLocal, minutosDelDia, sumarDias } from "@/lib/tiempo/tiempo";
import { detalleDe } from "./detalle";

interface Momento {
  date?: string;
  dateTime?: string;
}
/** Lo que se usa de un evento de Google. */
export interface EventoGoogle {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  iCalUID?: string;
  visibility?: string;
  transparency?: string;
  eventType?: string;
  hangoutLink?: string;
  recurringEventId?: string;
  recurrence?: string[];
  /** Cuándo se hizo. */
  created?: string;
  creator?: { email?: string };
  conferenceData?: { entryPoints?: { entryPointType?: string; uri?: string; label?: string; pin?: string; accessCode?: string; passcode?: string; password?: string }[] };
  attendees?: { self?: boolean; responseStatus?: string; email?: string; displayName?: string; organizer?: boolean; optional?: boolean; resource?: boolean; comment?: string }[];
  organizer?: { email?: string; displayName?: string; self?: boolean };
  attachments?: { title?: string; fileUrl?: string }[];
  source?: { title?: string; url?: string };
  reminders?: { useDefault?: boolean; overrides?: { method?: string; minutes?: number }[] };
  start?: Momento;
  end?: Momento;
  extendedProperties?: { private?: Record<string, string> };
}
export interface CalendarioGoogle {
  id: string;
  summary?: string;
  summaryOverride?: string;
  backgroundColor?: string;
  primary?: boolean;
  selected?: boolean;
  deleted?: boolean;
  accessRole?: string;
  defaultReminders?: { method?: string; minutes?: number }[];
}

/** Con esta marca se reconoce lo que apartó Mi día, y de quién es. */
export const MARCA = "miDia";
export const esMio = (e: EventoGoogle, uid: string) => e.extendedProperties?.private?.[MARCA] === uid;

// ── Color ──

const canal = (n: number) => (n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
const luz = ([r, g, b]: number[]) => 0.2126 * canal(r / 255) + 0.7152 * canal(g / 255) + 0.0722 * canal(b / 255);
const LETRA = luz([0x1d, 0x27, 0x36]);

/** El color de Google, aclarado hasta que la letra oscura de «la que sigue» se lea encima. */
export function legible(hex: string | undefined): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex ?? "");
  if (!m) return "#7db7ff";
  let c = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  while ((luz(c) + 0.05) / (LETRA + 0.05) < 4.7) c = c.map((n) => Math.min(255, Math.round(n + (255 - n) * 0.1) + 1));
  return `#${c.map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

// ── Lo que se ve ──

const VIDEO = /https:\/\/(?:[\w-]+\.)*(?:meet\.google\.com|zoom\.us|teams\.microsoft\.com|teams\.live\.com|webex\.com)\/[^\s<>"')\]]+/i;
function ligaDe(e: EventoGoogle): string | undefined {
  const l = e.hangoutLink ?? e.conferenceData?.entryPoints?.find((p) => p.entryPointType === "video")?.uri ?? VIDEO.exec(`${e.location ?? ""} ${e.description ?? ""}`)?.[0];
  return l?.startsWith("https://") ? l.replace(/&amp;/g, "&") : undefined;
}

/** De cuándo a cuándo, en la zona de la persona. Sin hora: de tal día a tal otro, sin incluirlo. */
function ratosDe(e: EventoGoogle, zona: string): { dia: string; de: number; a: number }[] {
  const [i, f] = [e.start, e.end];
  if (i?.date && f?.date) {
    const dias = [];
    for (let d = i.date; d < f.date || d === i.date; d = sumarDias(d, 1)) dias.push({ dia: d, de: 0, a: 1440 });
    return dias;
  }
  if (!i?.dateTime || !f?.dateTime) return [];
  const [ini, fin] = [new Date(i.dateTime), new Date(f.dateTime)];
  const [primero, ultimo] = [diaLocal(zona, ini), diaLocal(zona, fin)];
  const [de, a] = [minutosDelDia(zona, ini), minutosDelDia(zona, fin)];
  const ratos = [];
  for (let d = primero; d <= ultimo; d = sumarDias(d, 1)) {
    const r = { dia: d, de: d === primero ? de : 0, a: d === ultimo ? a : 1440 };
    // Si acaba a medianoche, el día siguiente no lleva nada; si no dura nada, se ve un cuarto de hora.
    if (r.a > r.de) ratos.push(r);
    else if (primero === ultimo) ratos.push({ ...r, a: Math.min(1440, r.de + 15) });
  }
  return ratos;
}

/** Una junta de Google, un evento por cada día que toca. Lo que rechacé o ya se canceló no sale. */
export function aEventos(e: EventoGoogle, cal: { id: string; color: string; soloOcupado?: boolean; soloVer?: boolean; avisos?: readonly number[] }, zona: string): Evento[] {
  if (e.status === "cancelled" || e.eventType === "workingLocation") return [];
  if (e.attendees?.some((x) => x.self && x.responseStatus === "declined")) return [];
  const titulo = e.summary?.trim() || (cal.soloOcupado || e.visibility === "private" ? "Ocupado" : "Sin título");
  const liga = ligaDe(e);
  const ratos = ratosDe(e, zona);
  const [r1, rn] = [ratos[0], ratos.at(-1)!];
  const detalle = { ...detalleDe(e, cal.avisos), ...(ratos.length > 1 ? { dura: { del: r1.dia, de: r1.de, al: rn.dia, a: rn.a } } : {}) };
  return ratos.map((r) => ({
    // Sirve también como nombre de transición, que solo acepta letras, números y guiones.
    id: `${e.id}-${r.dia}`.replace(/[^\w-]/g, "_"),
    ...r,
    titulo,
    cal: cal.id,
    color: cal.color,
    ...(r.de === 0 && r.a === 1440 ? { todo: true as const } : {}),
    ...(e.transparency === "transparent" ? { libre: true as const } : {}),
    ...(liga ? { liga } : {}),
    // La liga es para cambiarla: en un calendario que solo puedo ver (días festivos) no lleva a nada.
    ...(!cal.soloVer && e.htmlLink?.startsWith("https://") ? { url: e.htmlLink } : {}),
    ...(Object.keys(detalle).length ? { detalle } : {}),
  }));
}

/** La misma junta en dos calendarios sale una vez: gana la primera. */
export function sinRepetir<T extends { e: EventoGoogle }>(lista: readonly T[]): T[] {
  const vistas = new Set<string>();
  return lista.filter(({ e }) => {
    const clave = `${e.iCalUID ?? e.id}|${e.start?.dateTime ? Date.parse(e.start.dateTime) : e.start?.date}`;
    if (vistas.has(clave)) return false;
    vistas.add(clave);
    return true;
  });
}

// ── Lo que se guarda ──

const momento = (dia: string, min: number, zona: string) => {
  const d = min === 1440 ? sumarDias(dia, 1) : dia;
  const m = min % 1440;
  return { dateTime: `${d}T${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}:00`, timeZone: zona };
};

/** El tiempo apartado, como evento de Google. Va privado: en un calendario compartido los demás solo ven «Ocupado». */
export function comoEvento(b: Pick<Bloque, "dia" | "de" | "a">, titulo: string, zona: string, uid: string) {
  return {
    summary: titulo,
    status: "confirmed",
    visibility: "private",
    start: momento(b.dia, b.de, zona),
    end: momento(b.dia, b.a, zona),
    extendedProperties: { private: { [MARCA]: uid } },
  };
}

/** Lo que aparté, como está guardado. */
export interface Apartado extends Bloque {
  /** Su evento en Google y la cuenta donde está. */
  eventoId: string | null;
  cuentaId: string | null;
  /** Google ya tiene esta hora. */
  listo: boolean;
  /** Nulo si el pendiente ya no es mío o ya lo terminé: su rato queda libre. */
  titulo: string | null;
}
/** Un evento mío en Google. Sin `rato` si allá lo volvieron de todo el día. */
export interface EnGoogle {
  id: string;
  rato: { dia: string; de: number; a: number } | null;
}
export function comoEnGoogle(e: EventoGoogle, zona: string): EnGoogle {
  const r = e.start?.dateTime ? ratosDe(e, zona)[0] : undefined;
  return { id: e.id, rato: r ? { dia: r.dia, de: r.de, a: r.a } : null };
}

export interface Plan {
  /** Mandarlo a Google, nuevo o con otra hora. */
  poner: Apartado[];
  /** Allá lo movieron: aquí también. */
  mover: { b: Apartado; a: { dia: string; de: number; a: number } }[];
  /** Debería estar en Google y no salió: hay que preguntar por él. */
  buscar: Apartado[];
  /** Ya no hace falta: se quita de Google y aquí queda por mandar, por si el pendiente regresa. */
  soltar: Apartado[];
  /** Están en Google y aquí ya no. */
  sobran: { cuentaId: string; eventoId: string }[];
}

/**
 * Qué falta para que Mi día y Google digan lo mismo. Lo que acabo de cambiar aquí gana (`listo` en
 * falso); si no hay nada por mandar, gana lo que diga Google.
 */
export function planear(apartados: readonly Apartado[], enGoogle: ReadonlyMap<string, readonly EnGoogle[]>, hoy: string, ahora: number): Plan {
  const plan: Plan = { poner: [], mover: [], buscar: [], soltar: [], sobran: [] };
  for (const b of apartados) {
    const suyos = b.cuentaId ? enGoogle.get(b.cuentaId) : undefined;
    const alla = suyos?.find((e) => e.id === b.eventoId);
    const paso = yaPaso(b, hoy, ahora);
    if (b.titulo === null) {
      if (!paso && b.eventoId && suyos) plan.soltar.push(b);
    } else if (!b.listo || !b.cuentaId) {
      if (!paso) plan.poner.push(b);
    } else if (alla) {
      if (alla.rato && (alla.rato.dia !== b.dia || alla.rato.de !== b.de || alla.rato.a !== b.a)) plan.mover.push({ b, a: alla.rato });
    } else if (suyos && !paso) plan.buscar.push(b);
  }
  const conocidos = new Set(apartados.map((b) => `${b.cuentaId}/${b.eventoId}`));
  for (const [cuentaId, lista] of enGoogle) for (const e of lista) if (!conocidos.has(`${cuentaId}/${e.id}`) && e.rato && e.rato.dia >= hoy) plan.sobran.push({ cuentaId, eventoId: e.id });
  return plan;
}
