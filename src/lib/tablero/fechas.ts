// Lo que el tablero necesita del tiempo, además de src/lib/tiempo (Fase 1, docs/02 sección 0):
// el reloj del usuario para las operaciones y la fecha del encabezado.

import { diaLocal } from "@/lib/tiempo/tiempo";
import type { Reloj } from "./tipos";

function comoUTC(fecha: string): Date {
  return new Date(`${fecha}T00:00:00Z`);
}

/** Encabezado en escritorio: «martes, 1 de diciembre». */
export function fechaLarga(fecha: string): string {
  return comoUTC(fecha).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}

/** Encabezado en teléfono: «mar 1 de dic». */
export function fechaCorta(fecha: string): string {
  return comoUTC(fecha).toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

/** El reloj del usuario en este momento: su «hoy» en su zona y el instante en UTC. */
export function relojDe(zona: string, ahora: Date = new Date()): Reloj {
  return { hoy: diaLocal(zona, ahora), ahora: ahora.toISOString() };
}
