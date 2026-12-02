// Delegar (docs/02, secciones 3, 4 y 5): lo que se calcula de lo enviado y de la conversación.
// Funciones puras: las usan el panel de Enviados, la ficha y la hoja, con «hoy» del usuario.

import { diaLocal, diasEntre, haceCuanto } from "@/lib/tiempo/tiempo";
import { plegar } from "./reglas";
import { columna, COLUMNAS, type ColumnaId, type Ficha, type Reloj } from "./tipos";

/** Una línea de la conversación: un mensaje, o el toque («nudge»), que no cuenta como mensaje. */
export interface Mensaje {
  id: string;
  autor: string;
  tipo: "message" | "nudge";
  texto: string;
  /** Instante (ISO, UTC). */
  at: string;
}

/** Lo que la ficha recibida muestra de su conversación y de los toques. */
export interface Conversacion {
  /** Mensajes (sin contar los toques). */
  total: number;
  noLeidos: number;
  /** Quién dio el toque que sigue activo («Urge»); nulo si no hay. */
  urgePor: string | null;
  /** El toque activo todavía no se ve (la ficha no se ha abierto). */
  urgeSinVer: boolean;
}

export const SIN_CONVERSACION: Conversacion = { total: 0, noLeidos: 0, urgePor: null, urgeSinVer: false };

/** Una ficha que envié, como la ve el remitente (public.enviados() y su conversación). */
export interface Enviado {
  id: string;
  /** A quién se la mandé (dueño actual). */
  para: string;
  title: string;
  col: ColumnaId;
  sinceOn: string;
  doneOn: string | null;
  sentAt: string;
  statusText: string;
  statusAt: string | null;
  progress: number | null;
  mensajes: number;
  noLeidos: number;
  /** Día local del último toque que di; nulo si nunca. */
  toqueDia: string | null;
  /** Hay un toque mío que sigue activo (la ficha no ha cambiado de columna). */
  toqueActivo: boolean;
  /** Última columna que vi en Enviados; nulo si nunca lo abrí desde que la envié. */
  vistoCol: ColumnaId | null;
}

/** Mensajes de otros después de lo que leí. Los propios y los toques nunca cuentan. */
export function contarNoLeidos(mensajes: readonly Mensaje[], yo: string, leidoHasta: string | null): number {
  const desde = leidoHasta ? Date.parse(leidoHasta) : -Infinity;
  return mensajes.filter((m) => m.tipo === "message" && m.autor !== yo && Date.parse(m.at) > desde).length;
}

export function soloMensajes(mensajes: readonly Mensaje[]): Mensaje[] {
  return mensajes.filter((m) => m.tipo === "message");
}

export interface EstadoEnviado {
  /** «Recibido», el nombre de la columna o «Hecho». */
  texto: string;
  /** Lleva 2 días o más en Recibidos: se resalta. */
  rezagado: boolean;
  /** «aún sin acomodar», «sigue sin acomodar», «ahí desde ayer», «hecho ayer». */
  nota: string;
}

/** La nota de estado de una fila de Enviados (docs/02, sección 3). */
export function estadoEnviado(e: Enviado, hoy: string, zona: string): EstadoEnviado {
  const enviadoEl = diaLocal(zona, new Date(e.sentAt));
  if (e.col === "inbox") {
    const rezagado = diasEntre(enviadoEl, hoy) >= 2;
    return { texto: "Recibido", rezagado, nota: rezagado ? "sigue sin acomodar" : "aún sin acomodar" };
  }
  if (e.col === "done") return { texto: "Hecho", rezagado: false, nota: `hecho ${haceCuanto(e.doneOn ?? hoy, hoy)}` };
  return { texto: columna(e.col).nombre, rezagado: false, nota: `ahí desde ${haceCuanto(e.sinceOn, hoy)}` };
}

/** «Enviado hace 3 días», «Enviado ayer», «Enviado hoy». */
export function textoEnviado(e: Enviado, hoy: string, zona: string): string {
  return `Enviado ${haceCuanto(diaLocal(zona, new Date(e.sentAt)), hoy)}`;
}

/** «6 enviados · 1 hecho · 2 sin acomodar». */
export function resumenEnviados(lista: readonly Enviado[]): string {
  if (!lista.length) return "";
  const hechos = lista.filter((e) => e.col === "done").length;
  const sinAcomodar = lista.filter((e) => e.col === "inbox").length;
  return `${lista.length} ${lista.length === 1 ? "enviado" : "enviados"} · ${hechos} ${hechos === 1 ? "hecho" : "hechos"} · ${sinAcomodar} sin acomodar`;
}

export type FiltroEstadoEnviados = "open" | "done" | "all";

export interface GrupoEnviados {
  persona: string;
  /** Todos los que le mandé (para «0 de 2 hechos»). */
  total: number;
  hechos: number;
  /** Las filas que pasan el filtro, en el orden de las columnas. */
  filas: Enviado[];
}

/**
 * Un grupo por persona, en el orden en que vienen las personas. Por defecto, «Abiertos»
 * (lo que no está en Hecho). Las personas elegidas filtran (varias a la vez).
 */
export function agruparEnviados(
  lista: readonly Enviado[],
  personas: readonly string[],
  filtro: { personas: string[]; estado: FiltroEstadoEnviados },
): GrupoEnviados[] {
  const orden = (c: ColumnaId) => COLUMNAS.findIndex((x) => x.id === c);
  const grupos: GrupoEnviados[] = [];
  for (const persona of personas) {
    if (filtro.personas.length && !filtro.personas.includes(persona)) continue;
    const suyos = lista.filter((e) => e.para === persona);
    if (!suyos.length) continue;
    const filas = suyos
      .filter((e) => filtro.estado === "all" || (filtro.estado === "done") === (e.col === "done"))
      .sort((a, b) => orden(a.col) - orden(b.col));
    if (!filas.length) continue;
    grupos.push({ persona, total: suyos.length, hechos: suyos.filter((e) => e.col === "done").length, filas });
  }
  return grupos;
}

/**
 * Buscar en Enviados: por título, último estatus o nombre de la persona, sin acentos ni
 * mayúsculas. Cada palabra tiene que aparecer en alguno. Vacío: todo (decisión 117).
 */
export function buscarEnviados(lista: readonly Enviado[], texto: string, nombre: (id: string) => string): Enviado[] {
  const palabras = plegar(texto).split(/\s+/).filter(Boolean);
  if (!palabras.length) return [...lista];
  return lista.filter((e) => {
    const donde = plegar(`${e.title} ${e.statusText ?? ""} ${nombre(e.para)}`);
    return palabras.every((p) => donde.includes(p));
  });
}

/** Hay novedades en Enviados: algo cambió de columna desde la última vez, o hay mensajes sin leer. */
export function novedadesEnviados(lista: readonly Enviado[]): number {
  return lista.reduce((n, e) => n + (e.vistoCol !== e.col ? 1 : 0) + e.noLeidos, 0);
}

/** ¿Puedo dar un toque hoy? No en Hecho y solo uno por día. */
export function puedoDarToque(e: Enviado, hoy: string): boolean {
  return e.col !== "done" && e.toqueDia !== hoy;
}

/**
 * Retirar: la ficha regresa arriba de mi Por hacer, sin remitente (docs/02, sección 3).
 * Es la misma regla que public.retirar_ficha, para pintarla al instante.
 */
export function regresarRetirada(fichas: readonly Ficha[], ficha: Ficha, reloj: Reloj): Ficha[] {
  const primera = fichas.filter((f) => f.col === "todo").reduce((min, f) => Math.min(min, f.position), Infinity);
  const regresada: Ficha = {
    ...ficha,
    col: "todo",
    position: Number.isFinite(primera) ? primera - 1 : 0,
    sentBy: null,
    sentAt: null,
    sinceOn: reloj.hoy,
    isNew: false,
    prevCol: null,
    doneAt: null,
    doneOn: null,
  };
  return [...fichas.filter((f) => f.id !== ficha.id), regresada];
}
