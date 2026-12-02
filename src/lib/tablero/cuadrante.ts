// Prioridad en cuadrante (propuesta, Fase 10 de 08): en lugar de alta, media y baja, un punto
// con dos números de 0 a 100. Impacto: de poco (0) a mucho (100). Esfuerzo: de rápido (0) a
// largo (100). La urgencia no entra: ya la dan la fecha de entrega y el toque.

import type { Prioridad } from "./tipos";

export interface Punto {
  impacto: number;
  esfuerzo: number;
}

export type Cuadrante = "primero" | "planear" | "rato" | "soltar";

export const CUADRANTES: Record<Cuadrante, { nombre: string; nota: string }> = {
  primero: { nombre: "Hazlo primero", nota: "Mucho impacto y sale rápido" },
  planear: { nombre: "Dale su tiempo", nota: "Mucho impacto, pero es largo" },
  rato: { nombre: "Si hay un rato", nota: "Poco impacto y sale rápido" },
  soltar: { nombre: "Piénsalo dos veces", nota: "Poco impacto y es largo" },
};

const acotar = (n: number) => Math.min(100, Math.max(0, Math.round(n)));

export function acotarPunto(p: Punto): Punto {
  return { impacto: acotar(p.impacto), esfuerzo: acotar(p.esfuerzo) };
}

/** En cuál de los cuatro cae. El centro exacto (50) cuenta como «mucho» y como «largo». */
export function cuadranteDe(p: Punto): Cuadrante {
  const mucho = p.impacto >= 50;
  const rapido = p.esfuerzo < 50;
  return mucho ? (rapido ? "primero" : "planear") : rapido ? "rato" : "soltar";
}

/**
 * Un solo número para ordenar y para las sugerencias de «Empezar mi día»: sube con el impacto y
 * baja con el esfuerzo; el impacto pesa el doble. De 0 a 100.
 */
export function puntaje(p: Punto): number {
  return Math.round((2 * p.impacto + (100 - p.esfuerzo)) / 3);
}

/** Lo que hoy es alta, media o baja, para no perder lo ya capturado al migrar. */
export function desdePrioridad(prioridad: Prioridad | null): Punto | null {
  if (prioridad === "alta") return { impacto: 85, esfuerzo: 50 };
  if (prioridad === "media") return { impacto: 55, esfuerzo: 50 };
  if (prioridad === "baja") return { impacto: 25, esfuerzo: 50 };
  return null;
}
