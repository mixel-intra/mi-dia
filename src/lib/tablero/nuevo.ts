import type { Ficha } from "./tipos";
// El diseño nuevo (docs/02, sección 34): reglas puras de la mesa, el inicio y los menús.
// Lo que se guarda y cómo sigue siendo de reglas.ts; aquí solo va lo que el diseño nuevo dice distinto.

import { diasEntre, diaYMes, sumarDias, vencimiento } from "@/lib/tiempo/tiempo";
import { campoVacio, mismaRegla, reglaDelCampo, type ReglaRepetir } from "./repetir";
import { SIN_FILTROS, type Filtros } from "./tipos";

// ── Fondos y tema: son de este equipo, no de la cuenta ──

export interface FondoNuevo {
  id: string;
  nombre: string;
  /** Es de día: de noche se oscurece un poco. */
  deDia: boolean;
  /** Alto de la foto; todas miden 2000 de ancho. */
  alto: number;
  /** El color del panel en oscuro, tomado de la foto. */
  tono: string;
}

export const FONDOS: readonly FondoNuevo[] = [
  { id: "montana", nombre: "Montaña", deDia: true, alto: 1333, tono: "#12171e" },
  { id: "planeta", nombre: "Planeta", deDia: false, alto: 1333, tono: "#0f1114" },
  { id: "noche", nombre: "Ciudad de noche", deDia: false, alto: 1322, tono: "#0b171b" },
  { id: "tarde", nombre: "Atardecer", deDia: true, alto: 1333, tono: "#1a1412" },
  { id: "ciudad", nombre: "Ciudad", deDia: true, alto: 1243, tono: "#16151a" },
  { id: "nieve", nombre: "Nieve", deDia: true, alto: 1333, tono: "#111823" },
  { id: "fuegos", nombre: "Año nuevo", deDia: false, alto: 1125, tono: "#0c1018" },
];

/** El de quien no ha elegido. En enero hay que regresarlo a «montana» (decisión 268). */
const DE_FABRICA = "fuegos";

export function fondoDe(id: string | null): FondoNuevo {
  return FONDOS.find((f) => f.id === (id ?? DE_FABRICA)) ?? fondoDe(DE_FABRICA);
}

export type Tema = "oscuro" | "claro";
export const temaDe = (v: string | null): Tema => (v === "claro" ? "claro" : "oscuro");

/** Cuánto se ve el fondo, de 0 a 100. De fábrica, a la mitad. */
export function cuantoSeVe(v: string | null): number {
  const n = v === null || v === "" ? NaN : Number(v);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : 50;
}

/**
 * Las variables del vidrio. Hasta 50 solo cambia el tinte; de ahí en adelante el fondo se aclara
 * y las tarjetas se vuelven más sólidas, para que el texto se siga leyendo.
 */
export function vidrio(ver: number, claro: boolean): Record<string, string> {
  const t = Math.max(0, ver - 50) / 50;
  const v: Record<string, string> = {
    "--op": (ver <= 50 ? 0.92 - ver * 0.0064 : 0.6 - 0.42 * t).toFixed(3),
    "--opc": (ver <= 50 ? 0.9 - ver * 0.004 : 0.7 - 0.22 * t).toFixed(3),
  };
  if (!t) return v;
  const c = Math.round(255 - 232 * Math.min(1, t * 3));
  return {
    ...v,
    "--bo": `${(40 * (1 - t) ** 1.4).toFixed(1)}px`,
    "--sa": (1.85 - 0.85 * t).toFixed(2),
    "--card": claro ? `rgba(255,255,255,${(0.62 + 0.26 * t).toFixed(2)})` : `rgba(${c},${c},${c + 4},${(0.1 + 0.7 * t).toFixed(3)})`,
    "--lado": claro ? `rgba(245,247,250,${(0.7 * t).toFixed(2)})` : `rgba(14,17,22,${(0.74 * t).toFixed(2)})`,
    "--somb": (0.35 + 0.5 * t).toFixed(2),
  };
}

/** Lo que se ve en medio. */
export type VistaNueva = "dia" | "calendario" | "equipo";

/** Dónde se guarda, en este equipo. */
// La clave del fondo se estrenó con «Año nuevo»: lo elegido antes ya no cuenta y a todos les sale una vez.
export const CLAVES_NUEVO = { fondo: "mi-dia:n-fondo-27", tema: "mi-dia:n-tema", ver: "mi-dia:n-ver", anima: "mi-dia:n-anima", menos: "mi-dia:n-menos", preguntas: "mi-dia:n-preguntas", sorpresa: "mi-dia:n-sorpresa", finDeAno: "mi-dia:n-fin-de-ano", calendarios: "mi-dia:n-calendarios", colores: "mi-dia:n-colores" } as const;

/** Antes de pintar: la paleta elegida y la foto en camino, para que nada parpadee al abrir. */
export function scriptDelNuevo(): string {
  const ids = JSON.stringify(FONDOS.map((f) => f.id));
  return `(function(){var r=document.documentElement,t=null,f=null;try{t=localStorage.getItem("${CLAVES_NUEVO.tema}");f=localStorage.getItem("${CLAVES_NUEVO.fondo}")}catch(e){}r.dataset.nuevo=t==="claro"?"claro":"oscuro";new Image().src="/fondos/nuevo/"+(${ids}.indexOf(f)<0?"${DE_FABRICA}":f)+".jpg"})()`;
}

// ── Lo que dice la tarjeta y la ficha ──

/** «Hoy», «Mañana», «3 dic»; ya pasada: «Era para ayer» o «Era para el 3 dic». */
export function paraCuando(fecha: string, hoy: string): { texto: string; vencida: boolean; esHoy: boolean } {
  const v = vencimiento(fecha, hoy);
  if (!v.vencida) return v;
  return { ...v, texto: diasEntre(hoy, fecha) === -1 ? "Era para ayer" : `Era para el ${diaYMes(fecha)}` };
}

/** Lo mismo, dicho completo: «Para hoy», «Para el 3 dic», «Era para ayer». */
export function paraElDia(fecha: string, hoy: string): { texto: string; vencida: boolean } {
  const { texto, vencida } = paraCuando(fecha, hoy);
  return { texto: vencida ? texto : /^\d/.test(texto) ? `Para el ${texto}` : `Para ${texto.toLowerCase()}`, vencida };
}

/** El último estatus: «Ahora», «Hace 5 min», «Hace 3 h», «Ayer», «Hace 4 días». `dias`: días de calendario. */
export function haceRato(ms: number, dias: number): string {
  const m = Math.floor(ms / 60_000);
  if (m < 1) return "Ahora";
  if (m < 60) return `Hace ${m} min`;
  if (dias <= 0 || m < 360) return `Hace ${Math.floor(m / 60)} h`;
  return dias === 1 ? "Ayer" : `Hace ${dias} días`;
}

// ── Menús ──

/** Las fechas a un toque. El lunes que viene no se repite si es mañana. */
export function fechasRapidas(hoy: string): { texto: string; valor: string }[] {
  const manana = sumarDias(hoy, 1);
  const semana = new Date(`${hoy}T00:00:00Z`).getUTCDay();
  const lunes = sumarDias(hoy, ((8 - semana) % 7) || 7);
  return [
    { texto: "Hoy", valor: hoy },
    { texto: "Mañana", valor: manana },
    ...(lunes === manana ? [] : [{ texto: "El lunes", valor: lunes }]),
  ];
}

/** Repetir en cinco opciones. Lo personalizado se conserva y se sigue diciendo con sus palabras. */
export function repeticionesRapidas(ancla: string): { texto: string; regla: ReglaRepetir | null }[] {
  const campo = campoVacio(ancla);
  return [
    { texto: "No se repite", regla: null },
    { texto: "Cada día", regla: reglaDelCampo({ ...campo, cada: "day" }, ancla) },
    { texto: "Entre semana", regla: reglaDelCampo({ ...campo, cada: "day", biz: true }, ancla) },
    { texto: "Cada semana", regla: reglaDelCampo({ ...campo, cada: "week" }, ancla) },
    { texto: "Cada mes", regla: reglaDelCampo({ ...campo, cada: "month" }, ancla) },
  ];
}

export function esMismaRepeticion(a: ReglaRepetir | null, b: ReglaRepetir | null): boolean {
  return mismaRegla(a, b);
}

/** La etiqueta que se está filtrando; nulo si no hay o si además se busca otra cosa. */
export function etiquetaFiltrada(f: Filtros): string | null {
  const solo = f.etiquetas.length === 1 && !f.texto && !f.enviadoPor.length;
  return solo ? f.etiquetas[0] : null;
}

/** Etiqueta y atrasados se combinan: cambiar uno deja el otro como estaba. */
export const filtroPorEtiqueta = (id: string | null, f: Filtros = SIN_FILTROS): Filtros => ({ ...SIN_FILTROS, fechas: f.fechas, etiquetas: id ? [id] : [] });
export const filtroAtrasados = (si: boolean, f: Filtros): Filtros => ({ ...f, fechas: si ? ["late"] : [] });

// ── Teléfono (docs/02, sección 36) ──

/** Qué columna se ve: la que está más cerca de la orilla; hasta el final, la última. */
export function columnaALaVista(inicios: readonly number[], x: number, max: number): number {
  if (!inicios.length) return 0;
  if (max > 2 && x >= max - 2) return inicios.length - 1;
  let mejor = 0;
  inicios.forEach((n, i) => {
    if (Math.abs(n - x) < Math.abs(inicios[mejor] - x)) mejor = i;
  });
  return mejor;
}

export interface RastroScroll {
  y: number;
  /** Lo recorrido en el mismo sentido. */
  suma: number;
}

/** «sube» o «baja» cuando ya se recorrieron 24 px seguidos. El rebote del iPhone en las orillas no cuenta. */
export function sentidoDelScroll(a: RastroScroll, y: number, max: number): { r: RastroScroll; sentido: "sube" | "baja" | null } {
  const en = Math.min(Math.max(0, y), Math.max(0, max));
  const d = en - a.y;
  if (!d) return { r: a, sentido: null };
  const suma = Math.sign(d) === Math.sign(a.suma) ? a.suma + d : d;
  if (Math.abs(suma) < 24) return { r: { y: en, suma }, sentido: null };
  return { r: { y: en, suma: 0 }, sentido: suma < 0 ? "sube" : "baja" };
}

/** Con el teclado del teléfono abierto, el pedazo de página que queda a la vista. Sin teclado, null. */
export function huecoDelTeclado(altoPagina: number, altoVisible: number, arriba: number, zoom = 1): { arriba: number; alto: number } | null {
  // Menos de 120 px es la barra del navegador, no un teclado; con zoom, lo que cambia es la lupa.
  if (zoom > 1.01 || altoPagina - altoVisible < 120) return null;
  return { arriba: Math.max(0, Math.round(arriba)), alto: Math.round(altoVisible) };
}

// ── Inicio ──

export type DestinoInicio = "tablero" | "equipo" | "chats";

/** Lo que espera al llegar; solo lo que hay. */
export function cuentasDeInicio(c: { hoy: number; revisar: number; mensajes: number }): { n: number; texto: string; a: DestinoInicio }[] {
  const todas: { n: number; texto: string; a: DestinoInicio }[] = [
    { n: c.hoy, texto: "para hoy", a: "tablero" },
    { n: c.revisar, texto: "por revisar", a: "equipo" },
    { n: c.mensajes, texto: c.mensajes === 1 ? "mensaje" : "mensajes", a: "chats" },
  ];
  return todas.filter((x) => x.n > 0);
}

// ── El color de quien no puso foto ──

const TONOS = 10;

/**
 * Un tono (0 a 359) por persona. Sale de su id, así que es el mismo en todos lados; si ya lo tiene
 * alguien del equipo, toma el siguiente libre.
 */
export function tonosDe(ids: readonly string[]): Map<string, number> {
  const usos = Array<number>(TONOS).fill(0);
  const salida = new Map<string, number>();
  for (const id of [...new Set(ids)].sort()) {
    let n = 7;
    for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
    const menos = Math.min(...usos);
    let i = n % TONOS;
    while (usos[i] > menos) i = (i + 1) % TONOS;
    usos[i]++;
    salida.set(id, (i * 360) / TONOS + 20);
  }
  return salida;
}

/** Hoy quedó en ceros: ya no hay nada en Hoy y al menos una se cerró hoy. */
export function hoyEnCeros(fichas: readonly Ficha[], hoy: string): boolean {
  return fichas.every((f) => f.col !== "doing") && fichas.some((f) => f.col === "done" && f.doneOn === hoy);
}
