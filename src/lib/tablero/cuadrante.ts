// El cuadrante (propuesta, Fase 10 de 08; ejes de Eyder, decisión 120): en lugar de alta, media
// y baja, un punto con dos números de 0 a 100 que se contestan con hechos, no con opiniones.
// Espera: de «nadie espera» (0) a «alguien espera» (100). Rapidez: de «lleva tiempo» (0) a
// «rápido» (100). En pantalla: arriba alguien espera, a la derecha lo rápido.

import type { Prioridad } from "./tipos";

export interface Punto {
  espera: number;
  rapidez: number;
}

export type Cuadrante = "ya" | "bloque" | "hueco" | "fecha";

/** En el orden en que se pintan: arriba (alguien espera) de izquierda a derecha, y luego abajo. */
export const ORDEN_CUADRANTES: Cuadrante[] = ["bloque", "ya", "fecha", "hueco"];

export const CUADRANTES: Record<Cuadrante, { nombre: string; nota: string }> = {
  ya: { nombre: "Sácalo ya", nota: "Alguien espera y es rápido" },
  bloque: { nombre: "Dale un bloque hoy", nota: "Alguien espera y lleva tiempo" },
  hueco: { nombre: "Para un hueco libre", nota: "Nadie espera y es rápido" },
  fecha: { nombre: "Ponle fecha o suéltalo", nota: "Nadie espera y lleva tiempo" },
};

const acotar = (n: number) => Math.min(100, Math.max(0, Math.round(n)));

export function acotarPunto(p: Punto): Punto {
  return { espera: acotar(p.espera), rapidez: acotar(p.rapidez) };
}

/** En cuál de los cuatro cae. El centro exacto (50) cuenta como «alguien espera» y como «rápido». */
export function cuadranteDe(p: Punto): Cuadrante {
  const espera = p.espera >= 50;
  const rapido = p.rapidez >= 50;
  return espera ? (rapido ? "ya" : "bloque") : rapido ? "hueco" : "fecha";
}

/** La frase bajo el cuadro: qué es y qué hacer. «Alguien espera y lleva tiempo: dale un bloque hoy.» */
export function consejo(p: Punto): string {
  const c = CUADRANTES[cuadranteDe(p)];
  return `${c.nota}: ${c.nombre.charAt(0).toLowerCase()}${c.nombre.slice(1)}.`;
}

/**
 * Un solo número para ordenar y para las sugerencias de «Empezar mi día»: sube si alguien espera
 * y si es rápido; que alguien espere pesa el doble. De 0 a 100.
 */
export function puntaje(p: Punto): number {
  return Math.round((2 * p.espera + p.rapidez) / 3);
}

/** Lo que hoy es alta, media o baja, para no perder lo ya capturado al migrar. */
export function desdePrioridad(prioridad: Prioridad | null): Punto | null {
  if (prioridad === "alta") return { espera: 85, rapidez: 50 };
  if (prioridad === "media") return { espera: 55, rapidez: 50 };
  if (prioridad === "baja") return { espera: 25, rapidez: 50 };
  return null;
}
