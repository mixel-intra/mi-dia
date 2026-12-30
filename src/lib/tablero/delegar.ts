// Delegar (docs/02, secciones 3, 4 y 5): lo que se calcula de lo enviado y de la conversación.
// Funciones puras: las usan el panel de Enviados, la ficha y la hoja, con «hoy» del usuario.

import type { ArchivoSubido, LigaSubida } from "./adjuntos";
import { diaLocal, diasEntre, haceCuanto } from "@/lib/tiempo/tiempo";
import { columna, COLUMNAS, type ColumnaId, type Ficha, type Reloj } from "./tipos";

/** Una línea de la conversación: un mensaje, o el toque («nudge»), que no cuenta como mensaje. */
export interface Mensaje {
  id: string;
  autor: string;
  tipo: "message" | "nudge";
  texto: string;
  /** Instante (ISO, UTC). */
  at: string;
  /** Si es una nota de voz: cuántos segundos dura. El texto dice «Nota de voz». */
  voz?: number;
  /** Mío y la otra persona ya lo vio (abrió la conversación o la despachó). */
  visto?: boolean;
}

/** Marca como vistos mis mensajes hasta donde la otra persona leyó (docs/02, sección 31). */
export function marcarVistos(mensajes: readonly Mensaje[], yo: string, vistoHasta: string | null): Mensaje[] {
  if (!vistoHasta) return [...mensajes];
  const hasta = Date.parse(vistoHasta);
  return mensajes.map((m) => (m.autor === yo && m.tipo === "message" && Date.parse(m.at) <= hasta ? { ...m, visto: true } : m));
}

/** El mensaje que lleva «Visto»: el último de la conversación, si es mío y ya lo vieron. */
export function mensajeVisto(mensajes: readonly Mensaje[], yo: string): string | null {
  const ultimo = mensajes.filter((m) => m.tipo === "message").at(-1);
  return ultimo && ultimo.autor === yo && ultimo.visto ? ultimo.id : null;
}

// ── Notas de voz (docs/02, sección 25) ──

/** Una nota dura hasta 2 minutos. */
export const MAX_SEGUNDOS_DE_VOZ = 120;
/** Y pesa hasta 2.2 MB: es lo que cabe en una petición con holgura. */
export const MAX_BYTES_DE_VOZ = 2_200_000;
export const TEXTO_DE_VOZ = "Nota de voz";
/** Lo que graban los navegadores: webm (Chrome, Firefox), mp4 (Safari) u ogg. */
export const TIPOS_DE_VOZ = ["audio/webm", "audio/mp4", "audio/ogg"] as const;
export type TipoDeVoz = (typeof TIPOS_DE_VOZ)[number];

/** El audio que viaja: en base64, con su tipo y su duración. */
export interface NotaDeVoz {
  audio: string;
  mime: TipoDeVoz;
  segundos: number;
}

/** «audio/webm;codecs=opus» → «audio/webm»; lo que no se conoce, nulo. */
export function tipoDeVoz(mime: string): TipoDeVoz | null {
  const base = mime.split(";")[0]?.trim().toLowerCase() ?? "";
  return (TIPOS_DE_VOZ as readonly string[]).includes(base) ? (base as TipoDeVoz) : null;
}

/** Los segundos que se guardan: enteros, de 1 a 120. */
export function segundosDeVoz(ms: number): number {
  return Math.max(1, Math.min(MAX_SEGUNDOS_DE_VOZ, Math.round(ms / 1000)));
}

/** «0:07», «1:45». */
export function duracionDeVoz(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Por qué no se puede mandar, o nulo si sí. */
export function errorDeVoz(n: { bytes: number; ms: number; mime: string }): string | null {
  if (!tipoDeVoz(n.mime)) return "Este navegador no graba un audio que se pueda mandar.";
  if (n.ms < 600 || n.bytes === 0) return "La nota quedó vacía. Mantén la grabación un poco más.";
  if (n.bytes > MAX_BYTES_DE_VOZ) return "La nota pesa demasiado. Graba una más corta.";
  return null;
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
  /** El último mensaje es de la otra persona y no lo he despachado (docs/02, sección 30). */
  teToca?: boolean;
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
  /** Pedí mi visto bueno al enviarla (paquete 1, punto 7). */
  pideOk: boolean;
  /** Cuándo di el visto bueno; nulo si no lo he dado. */
  okAt: string | null;
  /** Punto de partida del avance y su día (paquete 1, punto 9). */
  progressFrom: number | null;
  progressFromOn: string | null;
  /** Mi etiqueta en esta ficha (es mía aunque la ficha ya sea de otra persona); para buscar. */
  tagId?: string | null;
  /** El detalle de la ficha, para volver a leerlo desde Enviados (decisión 153). */
  notes?: string;
  dueOn?: string | null;
  /** No la envié yo: es de la otra persona y solo me pide el visto bueno (docs/02 §33). */
  pedida?: boolean;
}

/** Lo que puedo corregir de algo que envié (docs/02, sección 35). La etiqueta es la mía. */
export interface CambiosEnviada {
  title?: string;
  notes?: string;
  dueOn?: string | null;
  pideOk?: boolean;
  tagId?: string | null;
}

/** Lo que se manda al chat de alguien: texto o nota de voz, sobre una ficha o en respuesta a algo. */
export interface MensajeNuevo {
  texto?: string;
  nota?: NotaDeVoz;
  fichaId?: string | null;
  respondeA?: string | null;
  /** Ya subidos: el archivo, o la vista previa de la liga que trae el texto. */
  archivo?: ArchivoSubido;
  liga?: LigaSubida;
  /** Solo en mi chat. */
  tema?: string | null;
}

/** La cerraron y falta mi respuesta: «Ana ya lo cerró. ¿Quedó bien?». */
export function esperaVistoBueno(e: Pick<Enviado, "pideOk" | "okAt" | "col">): boolean {
  return e.pideOk && e.col === "done" && e.okAt === null;
}

/**
 * Del otro lado: ya la cerré, pero quien me la envió pidió su visto bueno y no lo ha dado.
 * La tarjeta dice «En espera» y no se archiva hasta que responda (docs/02, sección 29).
 */
export function enEspera(f: Pick<Ficha, "sentBy" | "col" | "pideOk" | "okAt"> & { okBy?: string | null }): boolean {
  return (f.sentBy !== null || Boolean(f.okBy)) && f.col === "done" && f.pideOk === true && !f.okAt;
}

/** Quién da el visto bueno de una ficha de mi tablero: quien la envió o a quien se lo pedí. */
export function quienAprueba(f: Pick<Ficha, "sentBy"> & { okBy?: string | null }): string | null {
  return f.sentBy ?? f.okBy ?? null;
}

/** Al regresar algo hay que decir qué le falta: ese texto llega como comentario. */
export const MAX_MOTIVO = 500;

/** El porqué de «Regresarlo», limpio; vacío si no dice nada. */
export function motivoDeRegreso(texto: string): string {
  return texto.replace(/\s+/g, " ").trim().slice(0, MAX_MOTIVO);
}

/** Lo que pasa con una enviada mientras su aviso todavía se puede deshacer. */
export type PendienteEnviado = { id: string; tipo: "eliminar" | "ok" | "regresar"; motivo?: string };

/** La lista de Enviados como se ve con esa operación ya aplicada. */
export function aplicarPendiente(lista: readonly Enviado[], p: PendienteEnviado | null, hoy: string, ahora: string): Enviado[] {
  if (!p) return [...lista];
  if (p.tipo === "eliminar") return lista.filter((e) => e.id !== p.id);
  return lista.map((e) => {
    if (e.id !== p.id || !esperaVistoBueno(e)) return e;
    return p.tipo === "ok" ? { ...e, okAt: ahora } : { ...e, col: "doing" as const, sinceOn: hoy, doneOn: null };
  });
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

// ── Enviados rediseñado (paquete 2, punto 6; docs/02 §18) ──

/** «1 de 16 resueltos» y qué tanto se llena la barra verde (hechos entre enviados). */
export function avanceDeEnviados(lista: readonly Pick<Enviado, "col">[]): { texto: string; fraccion: number } {
  const hechos = lista.filter((e) => e.col === "done").length;
  const total = lista.length;
  return { texto: `${hechos} de ${total} ${total === 1 ? "resuelto" : "resueltos"}`, fraccion: total ? hechos / total : 0 };
}

/** «Te toca»: lo que ya cerraron y falta mi visto bueno, o trae respuestas que no he leído. */
export function meToca(e: Pick<Enviado, "pideOk" | "okAt" | "col" | "noLeidos">): boolean {
  return esperaVistoBueno(e) || e.noLeidos > 0;
}

/**
 * La segunda línea de una fila: en qué va y cuándo se envió, sin color (decisión 165). «Sin
 * acomodar · enviado hace 3 días» (atorada: 2 días o más en Recibidos), «Enviado hoy», «Hoy ·
 * enviado ayer», «Hecho ayer», o que falta mi visto bueno.
 */
export function lineaDeEnviado(e: Enviado, hoy: string, zona: string): { texto: string; atorada: boolean } {
  if (esperaVistoBueno(e)) return { texto: "Ya lo cerró: falta tu visto bueno", atorada: false };
  const estado = estadoEnviado(e, hoy, zona);
  if (e.col === "inbox") {
    const enviado = haceCuanto(diaLocal(zona, new Date(e.sentAt)), hoy);
    return estado.rezagado ? { texto: `Sin acomodar · enviado ${enviado}`, atorada: true } : { texto: `Enviado ${enviado}`, atorada: false };
  }
  if (e.col === "done") return { texto: `Hecho ${haceCuanto(e.doneOn ?? hoy, hoy)}`, atorada: false };
  return { texto: `${columna(e.col).nombre} · enviado ${haceCuanto(diaLocal(zona, new Date(e.sentAt)), hoy)}`, atorada: false };
}

/**
 * Bajo el nombre de cada persona, lo que importa de sus filas a la vista: «2 sin acomodar» si
 * hay atoradas (sin color: el rojo es solo para lo vencido, decisión 165); si no, «1 recién enviado», «3 en marcha» o «2 hechos».
 */
export function resumenDePersona(filas: readonly Enviado[], hoy: string, zona: string): { texto: string; atorada: boolean } {
  const recibidas = filas.filter((e) => e.col === "inbox");
  const atoradas = recibidas.filter((e) => estadoEnviado(e, hoy, zona).rezagado).length;
  if (atoradas) return { texto: `${atoradas} sin acomodar`, atorada: true };
  if (recibidas.length) return { texto: `${recibidas.length} ${recibidas.length === 1 ? "recién enviado" : "recién enviados"}`, atorada: false };
  const abiertas = filas.filter((e) => e.col !== "done").length;
  if (abiertas) return { texto: `${abiertas} en marcha`, atorada: false };
  return { texto: `${filas.length} ${filas.length === 1 ? "hecho" : "hechos"}`, atorada: false };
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
  /** El buscador de Enviados (paquete 1, punto 13): solo las filas que pasan; los totales no cambian. */
  pasa: (e: Enviado) => boolean = () => true,
): GrupoEnviados[] {
  const orden = (c: ColumnaId) => COLUMNAS.findIndex((x) => x.id === c);
  const grupos: GrupoEnviados[] = [];
  for (const persona of personas) {
    if (filtro.personas.length && !filtro.personas.includes(persona)) continue;
    const suyos = lista.filter((e) => e.para === persona);
    if (!suyos.length) continue;
    const filas = suyos
      .filter((e) => (filtro.estado === "all" || (filtro.estado === "done") === (e.col === "done")) && pasa(e))
      .sort((a, b) => orden(a.col) - orden(b.col));
    if (!filas.length) continue;
    grupos.push({ persona, total: suyos.length, hechos: suyos.filter((e) => e.col === "done").length, filas });
  }
  return grupos;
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

/**
 * Mis etiquetas que llevan las fichas enviadas, para filtrar Enviados (decisión 186): una vez
 * cada una, por nombre. Las que ya no existen (sin nombre) no salen.
 */
export function etiquetasDeEnviados(enviados: readonly Pick<Enviado, "tagId">[], nombre?: (id: string) => string): { id: string; nombre: string }[] {
  const vistas = new Map<string, string>();
  for (const e of enviados) {
    if (!e.tagId || vistas.has(e.tagId)) continue;
    const n = nombre?.(e.tagId) ?? "";
    if (n) vistas.set(e.tagId, n);
  }
  return [...vistas].map(([id, n]) => ({ id, nombre: n })).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}
