// Grupos, chats fijos y silencio (docs/02, sección 57). Un grupo es un chat más: sus mensajes van en
// `chat`, con `otro` igual al id del grupo. Funciones puras.

import { diaLocal, sumarDias } from "@/lib/tiempo/tiempo";
import { horaDe, personasPorReciente, ultimos, type Movimiento } from "./chats";
import type { Persona } from "./tipos";

export interface Grupo {
  id: string;
  nombre: string;
  /** Con quien lo creó y conmigo. */
  miembros: string[];
  /** Opcional, y la cambia cualquiera del grupo. Sin ella salen las caras de su gente. */
  foto?: string | null;
}

/** Lo que pasa en un grupo y no es un mensaje. */
export type HechoDeGrupo = { que: "creo" } | { que: "agrego"; a: string[] } | { que: "salio" } | { que: "nombre"; nombre: string } | { que: "foto" } | { que: "robot" | "sinrobot"; nombre: string };

/** Lo que solo veo yo: qué chats van arriba, cuáles no suenan y hasta cuándo no me molestan. */
export interface Lado {
  fijos: string[];
  callados: string[];
  /** Instante (ISO). Nulo: me puede avisar. */
  calmaHasta: string | null;
}
export const SIN_LADO: Lado = { fijos: [], callados: [], calmaHasta: null };

/** Quien entra a un grupo ve lo de los últimos 30 días. Nadie administra: cualquiera agrega, y cada quien se sale. */
export const DIAS_DE_HISTORIAL = 30;

export const LARGO_DE_GRUPO = 40;
export const limpiarGrupo = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, LARGO_DE_GRUPO);

const primero = (n: string) => n.split(" ")[0] ?? n;
/** «Ana, Luis y Sofía». */
export function enLista(nombres: readonly string[]): string {
  const l = nombres.map(primero);
  if (l.length < 2) return l[0] ?? "";
  // «Luis e Inés».
  const y = /^h?[ií](?!e)/i.test(l.at(-1)!) ? "e" : "y";
  return `${l.slice(0, -1).join(", ")} ${y} ${l.at(-1)}`;
}

/** Sin nombre, se llama como su gente. */
export const nombreDelGrupo = (escrito: string, otros: readonly string[]) => limpiarGrupo(escrito) || limpiarGrupo(enLista(otros));

export function textoDeHecho(m: Movimiento, yo: string, nombre: (id: string) => string): string {
  const h = m.hecho;
  if (!h) return m.texto;
  const mio = m.autor === yo;
  const quien = primero(nombre(m.autor));
  switch (h.que) {
    case "creo":
      return mio ? "Creaste el grupo" : `${quien} creó el grupo`;
    case "agrego": {
      const a = enLista(h.a.map((id) => (id === yo ? "ti" : nombre(id))));
      return mio ? `Agregaste a ${a}` : h.a.length === 1 && h.a[0] === yo ? `${quien} te agregó` : `${quien} agregó a ${a}`;
    }
    case "salio":
      return mio ? "Saliste del grupo" : `${quien} salió del grupo`;
    case "robot":
      return mio ? `Agregaste al robot ${h.nombre}` : `${quien} agregó al robot ${h.nombre}`;
    case "sinrobot":
      return mio ? `Quitaste al robot ${h.nombre}` : `${quien} quitó al robot ${h.nombre}`;
    case "foto":
      return mio ? "Cambiaste la foto del grupo" : `${quien} cambió la foto del grupo`;
    case "nombre":
      return mio ? `Le pusiste «${h.nombre}»` : `${quien} le puso «${h.nombre}»`;
  }
}

/** El renglón bajo el nombre del grupo: siempre dice quién. */
export function lineaDeGrupo(m: Movimiento, yo: string, nombre: (id: string) => string): string {
  if (m.tipo === "grupo") return textoDeHecho(m, yo, nombre);
  return `${m.autor === yo ? "Tú" : primero(nombre(m.autor))}: ${m.texto}`;
}

export interface Renglon {
  id: string;
  nombre: string;
  grupo: Grupo | null;
  ultimo: Movimiento | null;
  fijo: boolean;
}

/** La lista de Chats: lo fijo arriba, en el orden en que se fijó; lo demás, por lo más reciente. */
export function renglones(personas: readonly Persona[], grupos: readonly Grupo[], chat: readonly Movimiento[], fijos: readonly string[]): Renglon[] {
  const u = ultimos(chat);
  const at = (r: Renglon) => (r.ultimo ? Date.parse(r.ultimo.at) : 0);
  const lista: Renglon[] = [
    ...grupos.map((g) => ({ id: g.id, nombre: g.nombre, grupo: g, ultimo: u.get(g.id) ?? null, fijo: fijos.includes(g.id) })),
    ...personasPorReciente(personas, chat).map(({ persona: p, ultimo }) => ({ id: p.id, nombre: p.name, grupo: null, ultimo, fijo: fijos.includes(p.id) })),
  ];
  return lista.sort((a, b) => Number(b.fijo) - Number(a.fijo) || (a.fijo ? fijos.indexOf(a.id) - fijos.indexOf(b.id) : at(b) - at(a)));
}

// ── No molestar ──

export const CALMAS = [
  { id: "1h", texto: "1 hora" },
  { id: "3h", texto: "3 horas" },
  { id: "manana", texto: "Hasta mañana" },
] as const;
export type Calma = (typeof CALMAS)[number]["id"];

/** «Hasta mañana» termina a las 8, en la zona de la persona. */
export function hastaCuando(c: Calma, ahora: Date, zona: string): string {
  if (c !== "manana") return new Date(ahora.getTime() + (c === "1h" ? 1 : 3) * 3_600_000).toISOString();
  const dia = sumarDias(diaLocal(zona, ahora), 1);
  // Las 8 de allá: se parte de las 8 UTC y se corrige con la hora que ve esa zona.
  const utc = new Date(`${dia}T08:00:00Z`);
  const [h, m] = utc.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: zona }).split(":").map(Number);
  const dif = h * 60 + m - 480 - (diaLocal(zona, utc) < dia ? 1440 : 0) + (diaLocal(zona, utc) > dia ? 1440 : 0);
  return new Date(utc.getTime() - dif * 60_000).toISOString();
}

export const enCalma = (l: Lado, ahora: number) => l.calmaHasta !== null && Date.parse(l.calmaHasta) > ahora;

/** «Hasta las 14:30» o «Hasta mañana». */
export function dichoHasta(at: string, zona: string, hoy: string): string {
  return diaLocal(zona, new Date(at)) > hoy ? "Hasta mañana" : `Hasta ${articulo(horaDe(at, zona))}`;
}
export const articulo = (h: string) => `${h.startsWith("1:") ? "la" : "las"} ${h}`;

// ── En junta ──

export interface Ocupado {
  que: "junta" | "solo" | "calma";
  hasta: string;
}
/** `solo`: apartó ese rato para trabajar. `calma`: no molestar. */
export const COMO_ESTA = { junta: "En junta", solo: "Ocupado", calma: "No molestar" } as const;
export const dichoOcupado = (o: Ocupado, zona: string) => `${COMO_ESTA[o.que]} hasta ${articulo(horaDe(o.hasta, zona))}`;


// ── Etiquetar con «@» ──

/** Cómo se etiqueta a cada quien: su primer nombre o, si hay dos iguales, completo. */
export function arrobas(ids: readonly string[], nombre: (id: string) => string): { id: string; dice: string }[] {
  const n = ids.map((id) => primero(nombre(id)));
  return ids.map((id, i) => ({ id, dice: `@${n.filter((x) => x === n[i]).length > 1 ? nombre(id) : n[i]}` }));
}

/** El texto partido: cada etiqueta lleva de quién es. */
export function partirArrobas(texto: string, de: readonly { id: string; dice: string }[]): { texto: string; id?: string }[] {
  // La más larga primero: «@Ana Ríos» antes que «@Ana».
  const orden = [...de].sort((a, b) => b.dice.length - a.dice.length);
  const salida: { texto: string; id?: string }[] = [];
  let suelto = "";
  for (let i = 0; i < texto.length; ) {
    const va = texto[i] === "@" && !/[\p{L}\p{N}]/u.test(texto[i - 1] ?? "") ? orden.find((x) => texto.startsWith(x.dice, i) && !/[\p{L}\p{N}]/u.test(texto[i + x.dice.length] ?? "")) : undefined;
    if (!va) {
      suelto += texto[i++];
      continue;
    }
    if (suelto) salida.push({ texto: suelto });
    suelto = "";
    salida.push({ texto: va.dice, id: va.id });
    i += va.dice.length;
  }
  if (suelto) salida.push({ texto: suelto });
  return salida;
}

/** Me etiquetaron en ese mensaje. */
export const meEtiqueta = (m: Movimiento, g: Grupo, yo: string, nombre: (id: string) => string) =>
  m.tipo === "mensaje" && m.autor !== yo && partirArrobas(m.texto, arrobas(g.miembros, nombre)).some((p) => p.id === yo);
