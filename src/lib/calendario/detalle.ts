// Todo lo que Google sabe de una junta, listo para leerse en Mi día (docs/02, sección 54). Funciones puras.

import type { Detalle, Invitado } from "@/lib/tablero/calendario";
import type { EventoGoogle } from "./juntas";

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const sinEntidades = (s: string) =>
  s.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));/gi, (todo, n?: string, hex?: string, nombre?: string) => {
    if (nombre) return ENTIDADES[nombre.toLowerCase()] ?? todo;
    const c = n ? Number(n) : parseInt(hex!, 16);
    return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : "";
  });

/** Google envuelve algunas ligas en una suya. */
function sinEnvolver(url: string): string {
  if (!URL.canParse(url)) return url;
  const u = new URL(url);
  const de = /^www\.google\.[a-z.]+$/.test(u.hostname) && u.pathname === "/url" ? (u.searchParams.get("q") ?? u.searchParams.get("url")) : null;
  return de && /^https?:\/\//i.test(de) ? de : url;
}

/** La descripción llega con formato de página o tal cual la escribieron: aquí queda en texto, con sus renglones y sus ligas a la vista. */
export function enTexto(html: string): string {
  const texto = html
    .replace(/\r\n?/g, "\n")
    // Lo que no se lee.
    .replace(/<(style|script)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<a\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a\s*>/gi, (_, doble?: string, simple?: string, dentro = "") => {
      const url = sinEnvolver(sinEntidades(doble ?? simple ?? "").trim());
      const dice = String(dentro).replace(/<[^>]*>/g, "").trim();
      if (!/^https?:\/\//i.test(url)) return dice;
      const limpio = (s: string) => sinEntidades(s).replace(/^https?:\/\/(www\.)?|\/$/gi, "");
      const seguro = url.replace(/&/g, "&amp;");
      return !dice || limpio(dice) === limpio(url) || limpio(url).startsWith(limpio(dice).replace(/(…|\.{3})$/, "")) ? seguro : `${dice}: ${seguro}`;
    })
    // Outlook y Teams las mandan así: «Unirse<https://…>».
    .replace(/<(https?:\/\/[^\s<>]+)>/gi, " $1 ")
    .replace(/<li\b[^>]*>/gi, "\n• ")
    .replace(/<br\s*\/?>|<\/(?:p|div|h[1-6]|tr|ul|ol|table|blockquote)\s*>/gi, "\n")
    .replace(/<\/?[a-z][a-z0-9]*(?:\s[^<>]*)?\/?>/gi, "");
  return (
    sinEntidades(texto)
      .replace(/\u00a0/g, " ")
      // Las rayas que separan la invitación de Teams.
      .replace(/^[ \t]*[_\-=─]{5,}[ \t]*$/gm, "")
      .replace(/[ \t]+$/gm, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

const RESPUESTAS: Record<string, Invitado["va"]> = { accepted: "si", declined: "no", tentative: "talvez" };
const ORDEN: Invitado["va"][] = ["si", "talvez", "sin", "no"];
const CABEN = 60;

function invitadosDe(e: EventoGoogle): Pick<Detalle, "invitados" | "faltan"> {
  // Las salas también vienen como invitadas; su nombre ya va en el lugar.
  const todos = (e.attendees ?? []).filter((x) => !x.resource && (x.email || x.displayName));
  if (!todos.some((x) => !x.self)) return {};
  const lista = todos
    .map((x): Invitado => {
      const nombre = x.displayName?.trim() || x.email!;
      return {
        nombre,
        ...(x.email && x.email !== nombre ? { correo: x.email } : {}),
        va: RESPUESTAS[x.responseStatus ?? ""] ?? "sin",
        ...(x.self ? { yo: true as const } : {}),
        ...(x.organizer ? { organiza: true as const } : {}),
        ...(x.optional ? { opcional: true as const } : {}),
        ...(x.comment?.trim() ? { dice: x.comment.trim() } : {}),
      };
    })
    .sort((a, b) => Number(b.organiza ?? false) - Number(a.organiza ?? false) || ORDEN.indexOf(a.va) - ORDEN.indexOf(b.va));
  return { invitados: lista.slice(0, CABEN), ...(lista.length > CABEN ? { faltan: lista.length - CABEN } : {}) };
}

function llamadaDe(e: EventoGoogle): Pick<Detalle, "telefono" | "clave"> {
  const entradas = e.conferenceData?.entryPoints ?? [];
  const tel = entradas.find((p) => p.entryPointType === "phone" && p.uri?.startsWith("tel:"));
  const video = entradas.find((p) => p.entryPointType === "video");
  const clave = video?.passcode ?? video?.password ?? video?.accessCode;
  const pin = tel?.pin ?? tel?.passcode ?? tel?.accessCode;
  return {
    ...(tel ? { telefono: { dice: tel.label?.trim() || tel.uri!.slice(4), marcar: tel.uri!, ...(pin ? { pin } : {}) } } : {}),
    ...(clave ? { clave } : {}),
  };
}

function archivosDe(e: EventoGoogle): Pick<Detalle, "archivos"> {
  const lista = [...(e.attachments ?? []).map((a) => ({ nombre: a.title, url: a.fileUrl })), { nombre: e.source?.title, url: e.source?.url }].flatMap(({ nombre, url }) =>
    url && /^https:\/\//i.test(url) ? [{ nombre: nombre?.trim() || new URL(url).hostname, url }] : [],
  );
  return lista.length ? { archivos: lista } : {};
}

/** Lo que falta por decir de una junta además de su título, su hora y su liga. `avisos`: los que ese calendario pone siempre. */
export function detalleDe(e: EventoGoogle, avisos: readonly number[] = []): Detalle | undefined {
  const lugar = e.location?.trim();
  const notas = enTexto(e.description ?? "");
  const [quien, me] = [e.organizer, e.attendees?.find((x) => x.self)];
  // Lo de un calendario compartido (días festivos) lo «organiza» el calendario: no es nadie.
  const organiza = quien && !quien.self && !quien.email?.endsWith("calendar.google.com") ? quien.displayName?.trim() || quien.email : undefined;
  const antes = e.start?.dateTime ? [...new Set((e.reminders?.useDefault === false ? (e.reminders.overrides ?? []).map((r) => r.minutes ?? 0) : e.reminders ? avisos : []).toSorted((a, b) => a - b))] : [];
  const d: Detalle = {
    ...(lugar ? { lugar } : {}),
    ...(notas ? { notas } : {}),
    ...(organiza ? { organiza } : {}),
    ...invitadosDe(e),
    ...archivosDe(e),
    ...llamadaDe(e),
    ...(antes.length ? { avisos: antes } : {}),
    ...(e.recurringEventId ? { repite: true as const } : {}),
    ...(e.visibility === "private" || e.visibility === "confidential" ? { privada: true as const } : {}),
    ...(e.status === "tentative" || me?.responseStatus === "tentative" ? { porConfirmar: true as const } : {}),
  };
  return Object.keys(d).length ? d : undefined;
}
