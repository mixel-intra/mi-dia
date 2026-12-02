// Lo que el tablero necesita del tiempo, además de src/lib/tiempo (Fase 1, docs/02 sección 0):
// el reloj del usuario para las operaciones y la fecha del encabezado.

import { diaLocal, diaYMes, diasEntre } from "@/lib/tiempo/tiempo";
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

/**
 * Cuándo pasó algo, para el último estatus y el historial: «hoy 9:30 a.m.», «ayer 12:45 p.m.»
 * o «29 nov». En la zona del usuario.
 */
export function momento(instante: string, zona: string, hoyLocal: string): string {
  const d = new Date(instante);
  const dia = diaLocal(zona, d);
  const dias = diasEntre(dia, hoyLocal);
  const hora = d.toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit", timeZone: zona });
  if (dias === 0) return `hoy ${hora}`;
  if (dias === 1) return `ayer ${hora}`;
  return diaYMes(dia);
}
