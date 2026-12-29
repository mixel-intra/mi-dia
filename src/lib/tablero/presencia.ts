// Quién está en Mi día (docs/02, sección 41) y hace cuánto se fue (sección 47).

import { diaLocal, diasEntre, diaYMes } from "@/lib/tiempo/tiempo";

/** Cada cuánto avisa la app que sigo aquí. La base espera dos avisos y medio antes de darme por ido. */
export const CADA_CUANTO = 60_000;
/** Sin moverme este rato, ya no estoy. */
export const SIN_MOVERSE = 5 * 60_000;

export const sigoAqui = (ahora: number, movio: number): boolean => ahora - movio < SIN_MOVERSE;

/** «Hace 12 min», «Hace 3 h», «Ayer», «El 26 dic». */
export function haceCuanto(at: string, ahora: number, zona: string, hoy: string): string {
  const min = Math.max(1, Math.floor((ahora - Date.parse(at)) / 60_000));
  if (min < 60) return `Hace ${min} min`;
  const dia = diaLocal(zona, new Date(at));
  const dias = diasEntre(dia, hoy);
  if (dias <= 0 || min < 6 * 60) return `Hace ${Math.floor(min / 60)} h`;
  return dias === 1 ? "Ayer" : `El ${diaYMes(dia)}`;
}
