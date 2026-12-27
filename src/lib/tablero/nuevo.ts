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
];

export function fondoDe(id: string | null): FondoNuevo {
  return FONDOS.find((f) => f.id === id) ?? FONDOS[0];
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

/** Dónde se guarda, en este equipo. */
export const CLAVES_NUEVO = { fondo: "mi-dia:n-fondo", tema: "mi-dia:n-tema", ver: "mi-dia:n-ver", anima: "mi-dia:n-anima" } as const;

/** Antes de pintar: la paleta elegida y la foto en camino, para que nada parpadee al abrir. */
export function scriptDelNuevo(): string {
  const ids = JSON.stringify(FONDOS.map((f) => f.id));
  return `(function(){var r=document.documentElement,t=null,f=null;try{t=localStorage.getItem("${CLAVES_NUEVO.tema}");f=localStorage.getItem("${CLAVES_NUEVO.fondo}")}catch(e){}r.dataset.nuevo=t==="claro"?"claro":"oscuro";new Image().src="/fondos/nuevo/"+(${ids}.indexOf(f)<0?"${FONDOS[0].id}":f)+".jpg"})()`;
}

// ── Lo que dice la tarjeta y la ficha ──

/** «Hoy», «Mañana», «3 dic»; ya pasada: «Era para ayer» o «Era para el 3 dic». */
export function paraCuando(fecha: string, hoy: string): { texto: string; vencida: boolean; esHoy: boolean } {
  const v = vencimiento(fecha, hoy);
  if (!v.vencida) return v;
  return { ...v, texto: diasEntre(hoy, fecha) === -1 ? "Era para ayer" : `Era para el ${diaYMes(fecha)}` };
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

/** El filtro de arriba es por etiqueta: nulo si no hay, o si lo que filtra es otra cosa. */
export function etiquetaFiltrada(f: Filtros): string | null {
  const solo = f.etiquetas.length === 1 && !f.texto && !f.enviadoPor.length && !f.fechas.length;
  return solo ? f.etiquetas[0] : null;
}

export const filtroPorEtiqueta = (id: string | null): Filtros => (id ? { ...SIN_FILTROS, etiquetas: [id] } : SIN_FILTROS);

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
