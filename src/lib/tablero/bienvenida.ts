// La bienvenida y el fondo del tablero (paquete 2, docs/02 §18): qué dice el home, qué foto toca
// hoy, cuándo un deslizón entra al tablero y cuánto se nota la columna detrás de las fichas.
// Funciones puras: lo que se guarda por equipo (foto del día, fondo de columna) lo lee y lo
// escribe quien las usa.

import { FIN_DEL_DIA, INICIO_DEL_DIA } from "@/lib/tiempo/tiempo";
import { HORA_DE_CIERRE } from "./dia";

// ── La foto ──────────────────────────────────────────────────────

/** Los tres lugares, en el orden en que se turnan. */
export const LUGARES = ["silla", "nube", "ramas"] as const;
export type Lugar = (typeof LUGARES)[number];

export type ParteDelDia = "manana" | "tarde" | "noche";

/** Mañana de 6:00 a 11:59, tarde de 12:00 a 18:59, noche de 19:00 a 5:59. */
export function parteDelDia(minutos: number): ParteDelDia {
  if (minutos < INICIO_DEL_DIA || minutos >= FIN_DEL_DIA) return "noche";
  return minutos < 12 * 60 ? "manana" : "tarde";
}

/** Lo que se guarda en el equipo: qué día se eligió y cuál de las tres. */
export interface FotoGuardada {
  dia: string;
  indice: number;
}

/** Lee lo guardado; cualquier otra cosa cuenta como «nunca se ha abierto». */
export function leerFoto(texto: string | null): FotoGuardada | null {
  if (!texto) return null;
  try {
    const v: unknown = JSON.parse(texto);
    if (!v || typeof v !== "object") return null;
    const { dia, indice } = v as Record<string, unknown>;
    if (typeof dia !== "string" || typeof indice !== "number" || !Number.isInteger(indice)) return null;
    if (indice < 0 || indice >= LUGARES.length) return null;
    return { dia, indice };
  } catch {
    return null;
  }
}

/** Una foto por día, en orden: la de hoy es la siguiente a la del último día que se abrió. */
export function fotoDeHoy(guardada: FotoGuardada | null, hoy: string): FotoGuardada {
  if (!guardada) return { dia: hoy, indice: 0 };
  if (guardada.dia === hoy) return guardada;
  return { dia: hoy, indice: (guardada.indice + 1) % LUGARES.length };
}

/** «Cambiar el fondo»: pasa a la siguiente y esa se queda por hoy. */
export function siguienteFoto(actual: FotoGuardada): FotoGuardada {
  return { dia: actual.dia, indice: (actual.indice + 1) % LUGARES.length };
}

/** El archivo de `public/fondos/`. Solo la silla tiene corte vertical para el teléfono. */
export function archivoDeFoto(lugar: Lugar, parte: ParteDelDia, vertical: boolean): string {
  return `${lugar}${vertical && lugar === "silla" ? "-vertical" : ""}-${parte}.jpg`;
}

// ── El saludo ────────────────────────────────────────────────────

/** «Sábado 5 de diciembre», a partir de «sábado, 5 de diciembre». */
export function fechaDeBienvenida(fechaLarga: string): string {
  const sinComa = fechaLarga.replace(",", "");
  return sinComa.charAt(0).toUpperCase() + sinComa.slice(1);
}

/** «Buenos días, Eyder»; si hoy ya había entrado, «Qué bueno que regresas, Eyder». */
export function tituloDeBienvenida(saludo: string, primerNombre: string, yaEntroHoy: boolean): string {
  const frase = yaEntroHoy ? "Qué bueno que regresas" : saludo;
  return primerNombre ? `${frase}, ${primerNombre}` : frase;
}

export interface LineaDeBienvenida {
  n: number;
  texto: string;
  /** La única que se puede tocar: entra y abre Enviados. */
  abre?: "enviados";
}

/**
 * Lo que espera, hasta tres líneas y solo las que no están en cero: primero lo que otros ya
 * cerraron y falta aprobar, luego lo recibido, y lo de Hoy si todavía cabe. Vacío = «Nada pendiente.»
 */
export function lineasDeBienvenida(c: { vistoBueno: number; recibidos: number; paraHoy: number }): LineaDeBienvenida[] {
  const lineas: LineaDeBienvenida[] = [];
  if (c.vistoBueno > 0) {
    lineas.push({ n: c.vistoBueno, texto: c.vistoBueno === 1 ? "espera tu visto bueno" : "esperan tu visto bueno", abre: "enviados" });
  }
  if (c.recibidos > 0) lineas.push({ n: c.recibidos, texto: c.recibidos === 1 ? "recibido nuevo" : "recibidos nuevos" });
  if (c.paraHoy > 0 && lineas.length < 3) lineas.push({ n: c.paraHoy, texto: "para hoy" });
  return lineas.slice(0, 3);
}

export const NADA_PENDIENTE = "Nada pendiente.";

/**
 * El botón: «Empezar mi día» abre el ritual de siempre. Desde las 17:00, o si el día ya se
 * empezó o no hay nada que planear, dice «Ver mi tablero» y solo entra.
 */
export function botonDeBienvenida(minutos: number, sePuedeEmpezar: boolean): { texto: string; planea: boolean } {
  const planea = sePuedeEmpezar && minutos < HORA_DE_CIERRE;
  return { texto: planea ? "Empezar mi día" : "Ver mi tablero", planea };
}

// ── Deslizar hacia arriba ────────────────────────────────────────

/** Cuántos píxeles de recorrido desenfocan la foto por completo. */
export const RECORRIDO_COMPLETO = 240;

/** Mientras el dedo sube: el saludo sube el 60 % y se apaga; la foto se desenfoca; la flecha se va en el primer tercio. */
export function alDeslizar(dy: number): { sube: number; saludo: number; suave: number; flecha: number } {
  const subio = Math.max(0, -dy);
  const p = Math.min(1, subio / RECORRIDO_COMPLETO);
  return { sube: subio === 0 ? 0 : -subio * 0.6, saludo: Math.max(0, 1 - p * 1.15), suave: p, flecha: Math.max(0, 1 - p * 3) };
}

/** Al soltar: entra si subió más de 96 px, o más de 36 px en menos de 260 ms. */
export function entraAlSoltar(dy: number, ms: number): boolean {
  const subio = -dy;
  return subio > 96 || (subio > 36 && ms < 260);
}

// ── Fondo de columna ─────────────────────────────────────────────

export const FONDO_DE_FABRICA = 35;

/** De 0 a 100 en pasos de 5. */
export function acomodarFondo(valor: number): number {
  if (!Number.isFinite(valor)) return FONDO_DE_FABRICA;
  return Math.max(0, Math.min(100, Math.round(valor / 5) * 5));
}

/** Lo guardado en el equipo; vacío o raro, el de fábrica. */
export function leerFondo(texto: string | null): number {
  if (texto === null || texto.trim() === "" || Number.isNaN(Number(texto))) return FONDO_DE_FABRICA;
  return acomodarFondo(Number(texto));
}

export function textoDeFondo(valor: number): string {
  return `${valor}%`;
}
