// Fechas de calendario ('AAAA-MM-DD') a texto, en español de México (docs/02, sección 0).
// Las cuentas de días se hacen con medianoche UTC: una fecha de calendario no tiene zona.

import { diaLocal } from "./tiempo-temporal";
import type { Reloj } from "./tipos";

function comoUTC(fecha: string): Date {
  return new Date(`${fecha}T00:00:00Z`);
}

/** Días de `desde` a `hasta` (positivo si `hasta` es después). */
export function diasEntre(desde: string, hasta: string): number {
  return Math.round((comoUTC(hasta).getTime() - comoUTC(desde).getTime()) / 864e5);
}

/** «3 dic» */
export function fechaCortita(fecha: string): string {
  return comoUTC(fecha).toLocaleDateString("es-MX", { day: "numeric", month: "short", timeZone: "UTC" }).replace(".", "");
}

/** Encabezado en escritorio: «martes, 1 de diciembre». */
export function fechaLarga(fecha: string): string {
  return comoUTC(fecha).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}

/** Encabezado en teléfono: «mar 1 de dic». */
export function fechaCorta(fecha: string): string {
  return comoUTC(fecha).toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

export interface Vencimiento {
  texto: string;
  vencido: boolean;
  esHoy: boolean;
}

/** «Hoy», «Mañana», «Ayer» o «3 dic»; vencido: «Venció ayer» o «Venció 3 dic». Lo hecho no vence. */
export function vencimiento(dueOn: string | null, hoy: string, hecho: boolean): Vencimiento | null {
  if (!dueOn) return null;
  const dias = diasEntre(hoy, dueOn);
  const corta = fechaCortita(dueOn);
  const vencido = dias < 0 && !hecho;
  let texto = dias === 0 ? "Hoy" : dias === 1 ? "Mañana" : dias === -1 ? "Ayer" : corta;
  if (vencido) texto = dias === -1 ? "Venció ayer" : `Venció ${corta}`;
  return { texto, vencido, esHoy: dias === 0 && !hecho };
}

/** El reloj del usuario en este momento: su «hoy» en su zona y el instante en UTC. */
export function relojDe(zona: string, ahora: Date = new Date()): Reloj {
  return { hoy: diaLocal(zona, ahora), ahora: ahora.toISOString() };
}

/** Suma días a una fecha de calendario. */
export function sumarDias(fecha: string, dias: number): string {
  const d = comoUTC(fecha);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
