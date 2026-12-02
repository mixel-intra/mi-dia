// TEMPORAL: equivalente mínimo de src/lib/tiempo (Fase 1), que todavía no está en main.
// Al rebasar sobre la Fase 1 este archivo se borra y se importa de "@/lib/tiempo/tiempo".
// Misma regla (docs/02, sección 0): la fecha local de un instante en una zona IANA.

export const ZONA_DEL_EQUIPO = "America/Merida";

const formatos = new Map<string, Intl.DateTimeFormat>();

/** Fecha local ('AAAA-MM-DD') de un instante en una zona. */
export function diaLocal(zona: string, instante: Date): string {
  let formato = formatos.get(zona);
  if (!formato) {
    formato = new Intl.DateTimeFormat("en-CA", { timeZone: zona, year: "numeric", month: "2-digit", day: "2-digit" });
    formatos.set(zona, formato);
  }
  const p: Record<string, string> = {};
  for (const { type, value } of formato.formatToParts(instante)) p[type] = value;
  return `${p.year}-${p.month}-${p.day}`;
}

/** «Hoy» del usuario: su fecha local en este momento. */
export function hoy(zona: string, ahora: Date = new Date()): string {
  return diaLocal(zona, ahora);
}
