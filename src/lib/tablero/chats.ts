// Un chat por persona y la vista Equipo (docs/02, sección 35). Funciones puras: qué dice cada
// renglón, qué va junto, qué falta por leer y a quién se enseña primero.

import type { Cita } from "./cita";
import { diaLocal, diasEntre, diaYMes } from "@/lib/tiempo/tiempo";
import { esFoto, textoDeArchivo, type Archivo, type Liga } from "./adjuntos";
import { esperaVistoBueno, type Enviado, type PendienteEnviado } from "./delegar";
import type { HechoDeGrupo } from "./grupos";
import type { Persona } from "./tipos";

/** Un mensaje, o algo que pasó con una ficha entre los dos. */
export interface Movimiento {
  id: string;
  tipo: "mensaje" | "urge" | "pide" | "fin" | "ok" | "falta" | "grupo";
  /** La persona o el grupo con quien es el chat. */
  otro: string;
  autor: string;
  fichaId: string | null;
  titulo: string;
  texto: string;
  /** Instante (ISO, UTC). */
  at: string;
  respondeA: string | null;
  /** Segundos, si es nota de voz. */
  voz: number | null;
  destacado: boolean;
  sinLeer: boolean;
  /** Es el porqué de «Le falta». */
  regreso: boolean;
  archivo?: Archivo;
  liga?: Liga;
  /** Una cita a la que invita (cita.ts): se ve como un aviso, no como globo. */
  cita?: Cita;
  /** Lo escribió Claude por esa persona, desde el conector. */
  claude?: boolean;
  /** Qué reacción puso cada quien. */
  reacciones?: Readonly<Record<string, string>>;
  /** Se corrigió después de mandarlo. */
  editado?: boolean;
  /** De mi chat (tu-chat.ts): su tema, el pendiente que salió de aquí y los renglones palomeados. */
  tema?: string | null;
  pendiente?: string | null;
  palomeados?: readonly number[];
  /** De un grupo: lo que pasó, si no es un mensaje (grupos.ts). */
  hecho?: HechoDeGrupo;
}

/** Las reacciones (docs/02, sección 48). La base acepta estas y ninguna más. */
export const REACCIONES = [
  { r: "❤️", nombre: "Me encanta" },
  { r: "👍", nombre: "De acuerdo" },
  { r: "🎉", nombre: "A celebrar" },
  { r: "👀", nombre: "Lo estoy viendo" },
  { r: "🚀", nombre: "Vamos" },
  { r: "🙏", nombre: "Gracias" },
  // El bichito de Claude, dibujado (iconos.tsx).
  { r: "claude", nombre: "Claude" },
] as const;
export type Reaccion = (typeof REACCIONES)[number]["r"];
export const esReaccion = (r: unknown): r is Reaccion => REACCIONES.some((x) => x.r === r);

/** Con mi reacción puesta, o sin ella. */
export function conReaccion(m: Movimiento, quien: string, r: Reaccion | null): Movimiento {
  const reacciones = { ...m.reacciones };
  if (r) reacciones[quien] = r;
  else delete reacciones[quien];
  return { ...m, reacciones: Object.keys(reacciones).length ? reacciones : undefined };
}

/** Lo que su perfil dice de alguien (docs/02, sección 47). */
export interface DatosDePersona {
  foto: string | null;
  puesto: string;
  estado: string;
  correo: string;
  monito?: string;
}

export const MOVIMIENTO_VACIO: Omit<Movimiento, "id" | "tipo" | "otro" | "autor" | "at"> = {
  fichaId: null,
  titulo: "",
  texto: "",
  respondeA: null,
  voz: null,
  destacado: false,
  sinLeer: false,
  regreso: false,
};

/** Lo que tengo para editar o eliminar un mensaje mío (docs/02, sección 46). La base da un minuto más. */
export const MINUTOS_PARA_CAMBIAR = 15;

export function puedoCambiar(m: Movimiento, yo: string, ahora: number): boolean {
  if (m.tipo !== "mensaje" || m.autor !== yo || m.id.startsWith("tmp-")) return false;
  // Lo que me mando a mí nadie más lo leyó: se cambia cuando sea.
  return m.otro === yo || ahora - Date.parse(m.at) < MINUTOS_PARA_CAMBIAR * 60_000;
}

/** Una nota de voz o un archivo sin nada escrito no tienen texto que corregir. */
/** Un mensaje conserva sus renglones, su sangría y un renglón vacío entre párrafos. */
export function limpiarMensaje(texto: string): string {
  return texto
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((r) => /^[ \t]*/.exec(r)![0] + r.trim().replace(/\s+/g, " "))
    .map((r) => r.trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const seEdita = (m: Movimiento) => m.voz === null && !m.cita && !(m.archivo && m.texto === textoDeArchivo(m.archivo));

const primero = (n: string) => n.split(" ")[0] ?? n;
const t = (m: Movimiento) => Date.parse(m.at);

/** Del más viejo al más nuevo. Lo que se regresó lleva después su renglón «Se lo regresaste». */
export function enOrden(chat: readonly Movimiento[]): Movimiento[] {
  const salida: Movimiento[] = [];
  for (const m of [...chat].sort((a, b) => t(a) - t(b))) {
    salida.push(m);
    if (m.regreso) salida.push({ ...m, id: `falta-${m.id}`, tipo: "falta", texto: "", voz: null, respondeA: null, destacado: false, sinLeer: false, regreso: false });
  }
  return salida;
}

/** Lo que se ve mientras el aviso todavía se puede deshacer. */
export function conPendiente(chat: readonly Movimiento[], p: PendienteEnviado | null, e: Enviado | undefined, yo: string, ahora: string): Movimiento[] {
  if (!p) return [...chat];
  if (p.tipo === "eliminar") return chat.filter((m) => m.fichaId !== p.id);
  if (!e || !esperaVistoBueno(e)) return [...chat];
  const base = { ...MOVIMIENTO_VACIO, otro: e.para, autor: yo, fichaId: e.id, titulo: e.title, at: ahora };
  return p.tipo === "ok" ? [...chat, { ...base, id: `ok-${e.id}`, tipo: "ok" }] : [...chat, { ...base, id: `regreso-${e.id}`, tipo: "mensaje", texto: p.motivo ?? "", regreso: true }];
}

export function textoDeEvento(m: Movimiento, yo: string, otro: string): string {
  const mio = m.autor === yo;
  const quien = primero(otro);
  if (m.cita) return mio ? `Invitaste a ${quien}` : `${quien} te invitó`;
  switch (m.tipo) {
    case "pide":
      return mio ? "Se lo pediste" : `${quien} te lo pidió`;
    case "fin":
      return mio ? "Lo terminaste" : `${quien} lo terminó`;
    case "ok":
      return mio ? "Quedó, lo aprobaste" : `${quien} lo aprobó`;
    case "falta":
      return mio ? "Se lo regresaste" : `${quien} te lo regresó`;
    case "urge":
      return mio ? "Avisaste que urge" : `${quien} avisó que urge`;
    default:
      return m.texto;
  }
}

/** El renglón bajo el nombre: «Tú: Va, lo veo» o «Ana lo terminó: Banner para la feria». */
export function ultimaLinea(m: Movimiento, yo: string, otro: string): string {
  if (m.cita) return `${textoDeEvento(m, yo, otro)}: ${m.cita.titulo}`;
  if (m.tipo === "mensaje") return (m.autor === yo ? "Tú: " : "") + m.texto;
  return `${textoDeEvento(m, yo, otro)}: ${m.titulo}`;
}

export function horaDe(at: string, zona: string): string {
  // Safari ya manda «0:07» y Chrome «00:07»: solo se quita el cero que sobra.
  return new Date(at).toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit", hourCycle: "h23", timeZone: zona }).replace(/^0(?=\d)/, "");
}

/** «Hoy», «Ayer», «23 dic». */
export function diaDe(at: string, zona: string, hoy: string): string {
  const dia = diaLocal(zona, new Date(at));
  const n = diasEntre(dia, hoy);
  return n <= 0 ? "Hoy" : n === 1 ? "Ayer" : diaYMes(dia);
}

/** La hora si es de hoy; si no, el día. */
export function cuandoCorto(at: string, zona: string, hoy: string): string {
  const dia = diaDe(at, zona, hoy);
  return dia === "Hoy" ? horaDe(at, zona) : dia;
}

/** El último movimiento con cada persona. */
export function ultimos(chat: readonly Movimiento[]): Map<string, Movimiento> {
  const m = new Map<string, Movimiento>();
  for (const x of chat) {
    const u = m.get(x.otro);
    if (!u || t(x) >= t(u)) m.set(x.otro, x);
  }
  return m;
}

/** La lista de Chats: con quien hablé al último, arriba. */
export function personasPorReciente(personas: readonly Persona[], chat: readonly Movimiento[]): { persona: Persona; ultimo: Movimiento | null }[] {
  const u = ultimos(chat);
  return personas
    .map((persona) => ({ persona, ultimo: u.get(persona.id) ?? null }))
    .sort((a, b) => (b.ultimo ? t(b.ultimo) : 0) - (a.ultimo ? t(a.ultimo) : 0) || a.persona.name.localeCompare(b.persona.name, "es"));
}

/** ¿Termina en pregunta? Cuenta aunque después lleve un emoji, comillas o un punto suelto. */
export function preguntaAlgo(texto: string): boolean {
  return /\?[^\p{L}\p{N}?]*$/u.test(texto);
}

/**
 * Con quién tengo una pregunta sin contestar (docs/02, sección 51): su pregunta es más nueva que lo
 * último que le escribí. Una reacción mía a esa pregunta también contesta.
 */
export function preguntasSinContestar(chat: readonly Movimiento[], yo: string): Set<string> {
  const contestado = new Map<string, number>();
  for (const m of chat) if (m.tipo === "mensaje" && m.autor === yo) contestado.set(m.otro, Math.max(contestado.get(m.otro) ?? 0, t(m)));
  return new Set(
    chat
      .filter((m) => m.tipo === "mensaje" && m.autor !== yo && m.voz === null && !m.reacciones?.[yo] && t(m) > (contestado.get(m.otro) ?? 0) && preguntaAlgo(m.texto))
      .map((m) => m.otro),
  );
}

/** Para buscar sin acentos ni mayúsculas. */
export function llano(s: string): string {
  return s.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/** Los mensajes que dicen eso: los 12 más nuevos. */
export function buscarMensajes(chat: readonly Movimiento[], texto: string): Movimiento[] {
  const q = llano(texto);
  if (!q) return [];
  return chat.filter((m) => m.tipo === "mensaje" && m.voz === null && llano(m.texto).includes(q)).slice(-12).reverse();
}

// ── La plática ──

export type Parte =
  | { tipo: "dia"; clave: string; texto: string }
  /** Mensajes seguidos de la misma persona sobre la misma ficha: una sola burbuja con su título. */
  | { tipo: "mensajes"; clave: string; fichaId: string | null; titulo: string; mio: boolean; mensajes: Movimiento[]; hora: string | null }
  | { tipo: "evento"; clave: string; m: Movimiento }
  | { tipo: "revisar"; clave: string; m: Movimiento };

/**
 * El chat en partes. `porRevisar`: fichas que esperan mi respuesta (su «lo terminó» lleva los
 * botones). `recien`: la que acabo de aprobar, mientras se ve «Quedó».
 */
export function partesDelChat(
  lista: readonly Movimiento[],
  o: { yo: string; zona: string; hoy: string; porRevisar: ReadonlySet<string>; recien?: string | null; juntar?: boolean },
): Parte[] {
  const partes: Parte[] = [];
  let dia = "";
  lista.forEach((m, i) => {
    const suDia = diaDe(m.at, o.zona, o.hoy);
    if (m.tipo !== "mensaje" || m.cita) {
      const despues = lista.slice(i + 1).filter((x) => x.fichaId === m.fichaId && x.tipo !== "mensaje");
      if (m.tipo === "ok" && m.fichaId === o.recien) return;
      // Terminado y aprobado el mismo día es una sola cosa: queda la aprobación.
      if (m.tipo === "fin" && m.fichaId !== o.recien && despues[0]?.tipo === "ok" && diaDe(despues[0].at, o.zona, o.hoy) === suDia) return;
      if (suDia !== dia) partes.push({ tipo: "dia", clave: `d-${m.id}`, texto: (dia = suDia) });
      const espera = m.tipo === "fin" && m.autor !== o.yo && m.fichaId !== null && (o.porRevisar.has(m.fichaId) || m.fichaId === o.recien) && !despues.some((x) => x.tipo === "fin");
      partes.push({ tipo: espera ? "revisar" : "evento", clave: m.id, m });
      return;
    }
    const nuevoDia = suDia !== dia;
    if (nuevoDia) partes.push({ tipo: "dia", clave: `d-${m.id}`, texto: (dia = suDia) });
    const mio = m.autor === o.yo;
    const sig = lista[i + 1];
    const cierra = !sig || sig.tipo !== "mensaje" || sig.cita || sig.autor !== m.autor || diaDe(sig.at, o.zona, o.hoy) !== suDia;
    const hora = cierra ? horaDe(m.at, o.zona) : null;
    const previa = partes.at(-1);
    const juntas = o.juntar !== false && m.fichaId !== null;
    if (previa?.tipo === "mensajes" && previa.fichaId === m.fichaId && previa.mensajes[0].autor === m.autor && (juntas || (soloFoto(m) && soloFoto(previa.mensajes[0])))) {
      previa.mensajes.push(m);
      previa.hora = hora;
      return;
    }
    partes.push({ tipo: "mensajes", clave: `m-${m.id}`, fichaId: m.fichaId, titulo: m.titulo, mio, mensajes: [m], hora });
  });
  return partes;
}

export type Mensajes = Extract<Parte, { tipo: "mensajes" }>;
/** Mensajes seguidos sobre la misma ficha, de los dos, bajo el nombre de la ficha. */
export type Tema = { tipo: "tema"; clave: string; fichaId: string; titulo: string; partes: Mensajes[]; ocultos: number };

const TEMA_LARGO = 5;
const TEMA_ALCANZA = 4;

/**
 * Junta por tema. Si un tema pasa de 5 mensajes seguidos quedan los últimos 4 y el resto se cuenta
 * en `ocultos`. Lo que no se había leído (`nuevos`) nunca se esconde, ni lo que le sigue.
 */
export function porTemas(partes: readonly Parte[], nuevos: ReadonlySet<string>): (Parte | Tema)[] {
  const salida: (Parte | Tema)[] = [];
  for (const p of partes) {
    const previa = salida.at(-1);
    if (p.tipo !== "mensajes" || !p.fichaId) salida.push(p);
    else if (previa?.tipo === "tema" && previa.fichaId === p.fichaId) previa.partes.push(p);
    else salida.push({ tipo: "tema", clave: `t-${p.clave}`, fichaId: p.fichaId, titulo: p.titulo, partes: [p], ocultos: 0 });
  }
  return salida.map((x) => {
    if (x.tipo !== "tema") return x;
    const todos = x.partes.flatMap((p) => p.mensajes);
    if (todos.length <= TEMA_LARGO) return x;
    const nuevo = todos.findIndex((m) => m.sinLeer || nuevos.has(m.id));
    const ocultos = Math.min(todos.length - TEMA_ALCANZA, nuevo < 0 ? Infinity : nuevo);
    let faltan = ocultos;
    const visibles = x.partes.flatMap((p) => {
      const quita = Math.min(faltan, p.mensajes.length);
      faltan -= quita;
      return quita === p.mensajes.length ? [] : [{ ...p, mensajes: p.mensajes.slice(quita) }];
    });
    return { ...x, partes: visibles, ocultos };
  });
}

/** A qué responde, si hace falta decirlo: no cuando es justo el mensaje de arriba. */
export function citaDe(m: Movimiento, lista: readonly Movimiento[]): Movimiento | null {
  if (!m.respondeA) return null;
  const i = lista.findIndex((x) => x.id === m.id);
  if (lista[i - 1]?.id === m.respondeA) return null;
  return lista.find((x) => x.id === m.respondeA) ?? null;
}

// ── Visto ──

/** Hasta cuándo leyó la otra persona: todo el chat, o solo una ficha. */
export interface VistoHasta {
  otro: string;
  fichaId: string | null;
  at: string;
  /** En un grupo: de quién es y desde cuándo está. Los robots no leen: no salen aquí. */
  quien?: string;
  desde?: string;
}

/**
 * En un grupo: mi último mensaje que ya leyó alguien, quién sí y a quién le falta (docs/02 §64).
 * Sigue ahí aunque alguien conteste: los demás pueden no haberlo leído. Quien entró después no cuenta.
 */
export function leidoPor(lista: readonly Movimiento[], yo: string, vistos: readonly VistoHasta[]): { id: string; leyeron: string[]; faltan: string[] } | null {
  for (let i = lista.length - 1; i >= 0; i--) {
    const m = lista[i];
    if (m.tipo !== "mensaje" || m.autor !== yo || m.id.startsWith("tmp-")) continue;
    const estaban = vistos.filter((v) => v.otro === m.otro && v.quien && v.quien !== yo && !(v.desde && Date.parse(v.desde) > t(m)));
    const leyeron = estaban.filter((v) => Date.parse(v.at) >= t(m)).map((v) => v.quien!);
    if (leyeron.length) return { id: m.id, leyeron, faltan: estaban.map((v) => v.quien!).filter((q) => !leyeron.includes(q)) };
  }
  return null;
}

/** «Visto por Ana», «por Ana y Luis», «por Ana y 2 más» o «por todos». */
export function textoVistoPor(nombres: readonly string[], faltan: number): string {
  const [a, b] = nombres;
  if (nombres.length === 1) return `Visto por ${a}`;
  if (!faltan) return "Visto por todos";
  return nombres.length === 2 ? `Visto por ${a} y ${b}` : `Visto por ${a} y ${nombres.length - 1} más`;
}

/**
 * El mensaje que lleva «Visto»: el último mío que ya leyó. Solo uno, y ninguno si después ya me
 * contestó: ahí se sabe que lo vio.
 */
export function ultimoVisto(lista: readonly Movimiento[], yo: string, vistos: readonly VistoHasta[]): string | null {
  for (let i = lista.length - 1; i >= 0; i--) {
    const m = lista[i];
    if (m.tipo !== "mensaje" || m.cita) continue;
    if (m.autor !== yo) return null;
    if (m.id.startsWith("tmp-")) continue;
    if (vistos.some((v) => v.otro === m.otro && (v.fichaId === null || v.fichaId === m.fichaId) && Date.parse(v.at) >= t(m))) return m.id;
  }
  return null;
}

// ── Equipo ──

export type FiltroEquipo = "" | "revisar" | "atrasados";

export interface OpcionesEquipo {
  hoy: string;
  etiqueta: string | null;
  filtro: FiltroEquipo;
  /** Fichas con un mensaje que no he leído. */
  conMensaje: ReadonlySet<string>;
  recien?: string | null;
}

export function atrasado(e: Pick<Enviado, "col" | "dueOn">, hoy: string): boolean {
  return e.col !== "done" && Boolean(e.dueOn) && e.dueOn! < hoy;
}

/** Qué tanto me necesita: por revisar, mensaje sin leer, atrasado. */
export function pesoDe(e: Enviado, o: OpcionesEquipo): number {
  if (esperaVistoBueno(e) || e.id === o.recien) return 3;
  if (o.conMensaje.has(e.id)) return 2;
  return atrasado(e, o.hoy) ? 1 : 0;
}

/** Lo que hace esa persona para mí: lo abierto y lo que falta revisar, lo que me necesita arriba. */
export function loQueHace(enviados: readonly Enviado[], persona: string, o: OpcionesEquipo): Enviado[] {
  return enviados
    .filter((e) => {
      const revisar = esperaVistoBueno(e) || e.id === o.recien;
      if (e.para !== persona || (e.col === "done" && !revisar)) return false;
      if (o.etiqueta && e.tagId !== o.etiqueta) return false;
      return o.filtro === "revisar" ? revisar : o.filtro === "atrasados" ? atrasado(e, o.hoy) : true;
    })
    .sort((a, b) => pesoDe(b, o) - pesoDe(a, o));
}

/** Primero quien tiene algo para mí; después, con quien hablé al último. Solo quien tiene pendientes. */
export function ordenDelEquipo(personas: readonly Persona[], enviados: readonly Enviado[], chat: readonly Movimiento[], o: OpcionesEquipo): string[] {
  const u = ultimos(chat);
  return personas
    .map((p, i) => {
      const suyas = loQueHace(enviados, p.id, o);
      const ultimo = u.get(p.id);
      return { id: p.id, i, n: suyas.length, peso: Math.max(-1, ...suyas.map((e) => pesoDe(e, o))), at: ultimo ? t(ultimo) : 0 };
    })
    .filter((x) => x.n > 0)
    .sort((a, b) => b.peso - a.peso || b.at - a.at || a.i - b.i)
    .map((x) => x.id);
}

/**
 * Cuántas personas caben con su columna y de qué ancho. `ancho`: el de la mesa, sin márgenes. Si no
 * caben todas, las demás van en «Más personas» (190 px). En un monitor grande la columna crece hasta
 * un quinto de la mesa, como las de Mi día.
 */
export function repartoDelEquipo(total: number, ancho: number, telefono: boolean): { visibles: number; columna: number } {
  const caben = (w: number) => Math.max(1, Math.min(5, Math.floor(w / 264)));
  const visibles = Math.min(total, telefono ? 5 : total <= caben(ancho + 16) ? total : caben(ancho - 190));
  const resto = visibles < total;
  const libre = (ancho - (resto ? 206 : 0) - 16 * (visibles - 1)) / Math.max(1, visibles);
  const tope = Math.max(resto ? 400 : 320, (ancho - 16 * 4) / 5);
  return { visibles, columna: Math.floor(Math.max(248, Math.min(tope, libre))) };
}

/** Trae a alguien de «Más personas» al último lugar a la vista. */
export function traerAlFrente(orden: readonly string[], persona: string, visibles: number): string[] {
  const i = orden.indexOf(persona);
  if (i < visibles || visibles < 1) return [...orden];
  const nuevo = [...orden];
  [nuevo[visibles - 1], nuevo[i]] = [nuevo[i], nuevo[visibles - 1]];
  return nuevo;
}

/** En qué va, dicho para quien lo pidió. */
export function estadoParaMi(e: Enviado): string {
  if (esperaVistoBueno(e)) return "Terminado, falta que lo revises";
  return { inbox: "Sin empezar", todo: "Sin empezar", doing: "Lo trabaja hoy", review: "Casi listo", done: "Terminado" }[e.col];
}

// ── Fotos juntas, y todo lo que se han mandado (docs/02, sección 47) ──

/** Una foto sola, sin nada escrito ni respuesta: puede ir junto a otra. */
const soloFoto = (m: Movimiento) => Boolean(m.archivo && esFoto(m.archivo) && m.texto === textoDeArchivo(m.archivo) && !m.respondeA && !m.claude && !m.editado);

/** Mensajes seguidos; dos fotos solas o más van juntas en una cuadrícula. */
export function fotosJuntas(mensajes: readonly Movimiento[]): Movimiento[][] {
  const salida: Movimiento[][] = [];
  for (const m of mensajes) {
    const antes = salida.at(-1);
    if (antes && soloFoto(m) && soloFoto(antes[0]) && antes[0].fichaId === m.fichaId) antes.push(m);
    else salida.push([m]);
  }
  return salida;
}

/** De cuántas fotos es cada renglón: de tres, y de dos arriba lo que sobre. Nunca queda una sola. */
export const deADos = (n: number): number => (n % 3 === 0 ? 0 : n % 3 === 1 ? 4 : 2);

/** Los archivos de unos mensajes, del más viejo al más nuevo. */
export function archivosDelChat(chat: readonly Movimiento[]): Archivo[] {
  return chat.flatMap((m) => (m.archivo && m.archivo.avance === undefined ? [{ ...m.archivo, de: m.autor, at: m.at }] : []));
}

/** Lo que nos hemos mandado: en el chat y en los pendientes entre los dos. */
export function juntarArchivos(deChat: readonly Archivo[], deFichas: readonly Archivo[]): Archivo[] {
  return [...deChat, ...deFichas].sort((a, b) => Date.parse(a.at ?? "") - Date.parse(b.at ?? ""));
}

/** «Hoy, 13:06». */
export const cuandoLargo = (at: string, zona: string, hoy: string) => `${diaDe(at, zona, hoy)}, ${horaDe(at, zona)}`;
