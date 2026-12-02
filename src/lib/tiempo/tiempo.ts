// El tiempo de Mi día (docs/02-reglas-de-negocio.md, sección 0).
//
// Todo se calcula en la zona horaria del usuario, nunca en UTC ni en la del navegador o
// el servidor. Las funciones reciben la zona (IANA) y el instante, para poder probarlas
// con un reloj simulado. Las fechas de calendario son texto 'AAAA-MM-DD'.
//
// En la base, la misma regla es public.dia_local() / public.hoy(): las fechas que se
// guardan (since_on, done_on, local_day) las pone el servidor. Las dos pasan los mismos
// casos (casos.ts).

export const ZONA_DEL_EQUIPO = "America/Merida";

// El día va de 6:00 a 19:00; el resto es de noche (minutos desde la medianoche local).
export const INICIO_DEL_DIA = 6 * 60;
export const FIN_DEL_DIA = 19 * 60;

const formatos = new Map<string, Intl.DateTimeFormat>();

function enLaZona(zona: string, instante: Date): { fecha: string; minutos: number } {
  let formato = formatos.get(zona);
  if (!formato) {
    formato = new Intl.DateTimeFormat("en-CA", {
      timeZone: zona,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    formatos.set(zona, formato);
  }
  const p: Record<string, string> = {};
  for (const { type, value } of formato.formatToParts(instante)) p[type] = value;
  return { fecha: `${p.year}-${p.month}-${p.day}`, minutos: Number(p.hour) * 60 + Number(p.minute) };
}

/** Fecha local ('AAAA-MM-DD') de un instante en una zona. */
export function diaLocal(zona: string, instante: Date): string {
  return enLaZona(zona, instante).fecha;
}

/** «Hoy» del usuario: su fecha local en este momento. */
export function hoy(zona: string, ahora: Date = new Date()): string {
  return diaLocal(zona, ahora);
}

/** Minutos desde la medianoche local (0 a 1439). */
export function minutosDelDia(zona: string, instante: Date): number {
  return enLaZona(zona, instante).minutos;
}

// Una fecha de calendario como medianoche UTC, solo para hacer cuentas de días.
function comoUTC(fecha: string): number {
  return Date.parse(`${fecha}T00:00:00Z`);
}

/** Días hábiles: lunes a viernes. Sin días festivos por ahora. */
export function esDiaHabil(fecha: string): boolean {
  const dia = new Date(comoUTC(fecha)).getUTCDay();
  return dia > 0 && dia < 6;
}

/** De 19:00 a 6:00 es de noche: reloj con luna y paleta nocturna. */
export function esDeNoche(
  zona: string,
  instante: Date,
  inicio: number = INICIO_DEL_DIA,
  fin: number = FIN_DEL_DIA,
): boolean {
  const minutos = minutosDelDia(zona, instante);
  return minutos < inicio || minutos >= fin;
}

/** Saludo por hora local: antes de 12:00, antes de 19:00, después. */
export function saludo(zona: string, instante: Date): string {
  const minutos = minutosDelDia(zona, instante);
  if (minutos < 12 * 60) return "Buenos días";
  if (minutos < FIN_DEL_DIA) return "Buenas tardes";
  return "Buenas noches";
}

/** Días de `desde` a `hasta` (positivo si `hasta` es después). */
export function diasEntre(desde: string, hasta: string): number {
  return Math.round((comoUTC(hasta) - comoUTC(desde)) / 86_400_000);
}

/** Suma días a una fecha de calendario. */
export function sumarDias(fecha: string, dias: number): string {
  return new Date(comoUTC(fecha) + dias * 86_400_000).toISOString().slice(0, 10);
}

/** Fecha relativa: «hoy», «ayer», «hace N días». */
export function haceCuanto(fecha: string, hoyLocal: string): string {
  const dias = diasEntre(fecha, hoyLocal);
  if (dias <= 0) return "hoy";
  if (dias === 1) return "ayer";
  return `hace ${dias} días`;
}

const fechaCorta = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" });

/** «3 dic» */
export function diaYMes(fecha: string): string {
  return fechaCorta.format(new Date(comoUTC(fecha))).replace(".", "");
}

export type Vencimiento = { texto: string; vencida: boolean; esHoy: boolean };

/** Vencimiento: «Hoy», «Mañana», «Ayer», «3 dic»; si ya pasó y no está hecha, «Venció ayer» o «Venció 3 dic». */
export function vencimiento(fecha: string, hoyLocal: string, hecha = false): Vencimiento {
  const dias = diasEntre(hoyLocal, fecha);
  const vencida = dias < 0 && !hecha;
  let texto = dias === 0 ? "Hoy" : dias === 1 ? "Mañana" : dias === -1 ? "Ayer" : diaYMes(fecha);
  if (vencida) texto = dias === -1 ? "Venció ayer" : `Venció ${diaYMes(fecha)}`;
  return { texto, vencida, esHoy: dias === 0 && !hecha };
}
