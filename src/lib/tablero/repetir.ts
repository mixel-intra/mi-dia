// Repetir (paquete 1, punto 6). Una regla es de la persona, no de la ficha: cuando su día «toca»,
// al abrir la app o al cambiar de día se crea sola una ficha nueva arriba de Hoy. Aquí, las reglas
// puras: cuándo toca, cómo se dice en palabras y lo que muestra el campo «Repetir» de la ficha.
// Las fechas son de calendario ('AAAA-MM-DD'), siempre en la zona del usuario.

import { diasEntre, sumarDias, vencimiento } from "@/lib/tiempo/tiempo";

export type CadaCuanto = "day" | "week" | "month";
/** Qué día del mes: el día `dom`, el `nth`-ésimo `dow`, o el último día hábil. */
export type DiaDelMes = "dom" | "nth" | "lastbiz";

/** Cuándo se repite. Solo cuentan los campos de su periodo (`every`). */
export interface ReglaRepetir {
  every: CadaCuanto;
  /** Cada cuántos (1 a 30). */
  n: number;
  /** `day`: solo de lunes a viernes. `month` con `dom`: si cae en sábado o domingo, pasa al lunes. */
  biz: boolean;
  /** `week`: días de la semana (0 = domingo). */
  days: number[];
  /** `month`: qué día. */
  mk: DiaDelMes;
  /** `month` con `dom`: día del mes (1 a 31). En un mes más corto, su último día. */
  dom: number;
  /** `month` con `nth`: 1 a 4, o -1 = último. */
  nth: number;
  /** `month` con `nth`: día de la semana (0 = domingo). */
  dow: number;
  /** Fecha ancla, para contar los intervalos cuando `n` > 1. */
  anchorOn: string;
}

/** Una regla guardada (public.recurrences): lo que copia de la ficha y cuándo se revisó. */
export interface Repeticion extends ReglaRepetir {
  id: string;
  title: string;
  notes: string;
  /** Mi etiqueta para las fichas que cree. */
  tagId: string | null;
  /** Último día en que se revisó (ese día ya no vuelve a crear). */
  lastOn: string | null;
}

export const MAX_CADA = 30;
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const ORDINAL = ["", "primer", "segundo", "tercer", "cuarto"];

function partes(fecha: string): { anio: number; mes: number; dia: number; semana: number } {
  const d = new Date(`${fecha}T00:00:00Z`);
  return { anio: d.getUTCFullYear(), mes: d.getUTCMonth(), dia: d.getUTCDate(), semana: d.getUTCDay() };
}

function diasDelMes(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
}

/** El último día hábil (lunes a viernes) de ese mes. */
export function ultimoDiaHabil(anio: number, mes: number): number {
  let dia = diasDelMes(anio, mes);
  for (;;) {
    const semana = new Date(Date.UTC(anio, mes, dia)).getUTCDay();
    if (semana !== 0 && semana !== 6) return dia;
    dia--;
  }
}

/** El lunes de la semana de esa fecha. */
function lunesDe(fecha: string): string {
  return sumarDias(fecha, -((partes(fecha).semana + 6) % 7));
}

/** En qué semana del mes cae: 1 a 4, o -1 si es la quinta («el último sábado»). */
function semanaDelMes(dia: number): number {
  const k = Math.ceil(dia / 7);
  return k > 4 ? -1 : k;
}

/** ¿Ese día toca? */
export function toca(r: ReglaRepetir, fecha: string): boolean {
  const x = partes(fecha);
  const n = Math.max(1, r.n);
  if (r.every === "day") {
    if (r.biz && (x.semana === 0 || x.semana === 6)) return false;
    if (n === 1) return true;
    const t = diasEntre(r.anchorOn, fecha);
    return t >= 0 && t % n === 0;
  }
  if (r.every === "week") {
    if (!r.days.includes(x.semana)) return false;
    if (n === 1) return true;
    const t = diasEntre(lunesDe(r.anchorOn), lunesDe(fecha)) / 7;
    return t >= 0 && t % n === 0;
  }
  if (r.mk !== "dom" || !r.biz) return tocaEnElMes(r, fecha);
  // Con «pasa al lunes»: nunca en fin de semana; el lunes responde por su sábado y su domingo.
  if (x.semana === 0 || x.semana === 6) return false;
  if (tocaEnElMes(r, fecha)) return true;
  return x.semana === 1 && (tocaEnElMes(r, sumarDias(fecha, -1)) || tocaEnElMes(r, sumarDias(fecha, -2)));
}

/** El día del mes que dice la regla, sin recorrer fines de semana. */
function tocaEnElMes(r: ReglaRepetir, fecha: string): boolean {
  const x = partes(fecha);
  const n = Math.max(1, r.n);
  const a = partes(r.anchorOn);
  const t = (x.anio - a.anio) * 12 + x.mes - a.mes;
  if (n > 1 && (t < 0 || t % n !== 0)) return false;
  if (r.mk === "lastbiz") return x.dia === ultimoDiaHabil(x.anio, x.mes);
  if (r.mk === "nth") {
    if (x.semana !== r.dow) return false;
    return r.nth === -1 ? x.dia + 7 > diasDelMes(x.anio, x.mes) : Math.ceil(x.dia / 7) === r.nth;
  }
  // El 31 en un mes de 30 (o de 28) es su último día.
  return x.dia === Math.min(r.dom, diasDelMes(x.anio, x.mes));
}

function juntar(lista: string[]): string {
  return lista.length < 2 ? lista.join("") : `${lista.slice(0, -1).join(", ")} y ${lista[lista.length - 1]}`;
}

/** Los días de la semana de lunes a domingo. */
function ordenados(dias: readonly number[]): number[] {
  return [...new Set(dias)].sort((p, q) => ((p + 6) % 7) - ((q + 6) % 7));
}

function diaDelMesEnPalabras(r: ReglaRepetir): string {
  if (r.mk === "lastbiz") return "el último día hábil";
  if (r.mk === "nth") return `el ${r.nth === -1 ? "último" : ORDINAL[r.nth]} ${DIAS[r.dow]}`;
  return `el día ${r.dom}${r.biz ? " (o el lunes, si cae en fin de semana)" : ""}`;
}

/** La regla en palabras: «Cada sábado», «Cada 2 semanas, lunes y sábado», «Cada mes, el día 5». */
export function textoRegla(r: ReglaRepetir): string {
  const n = Math.max(1, r.n);
  if (r.every === "day") {
    if (n === 1) return r.biz ? "De lunes a viernes" : "Cada día";
    return `Cada ${n} días${r.biz ? " hábiles" : ""}`;
  }
  if (r.every === "week") {
    const dias = ordenados(r.days);
    if (n === 1 && dias.join() === "1,2,3,4,5") return "De lunes a viernes";
    return (n === 1 ? "Cada " : `Cada ${n} semanas, `) + juntar(dias.map((k) => DIAS[k]));
  }
  return (n === 1 ? "Cada mes, " : `Cada ${n} meses, `) + diaDelMesEnPalabras(r);
}

/** El primer día que toca después de hoy; vacío si no hay en 400 días. */
export function proximaDespues(r: ReglaRepetir, hoy: string): string {
  for (let i = 1; i < 400; i++) {
    const dia = sumarDias(hoy, i);
    if (toca(r, dia)) return dia;
  }
  return "";
}

/** La frase bajo el campo: «Se crea sola en Hoy: cada 2 semanas, lunes y sábado. Próxima: mañana.» */
export function fraseRegla(r: ReglaRepetir, hoy: string): string {
  const texto = textoRegla(r);
  const proxima = proximaDespues(r, hoy);
  return (
    `Se crea sola en Hoy: ${texto.charAt(0).toLowerCase()}${texto.slice(1)}.` +
    (proxima ? ` Próxima: ${vencimiento(proxima, hoy, true).texto.toLowerCase()}.` : "")
  );
}

/** Lo que queda en el historial de la ficha que se creó sola: «Creada sola: cada sábado». */
export function textoCreadaSola(r: ReglaRepetir): string {
  return `Creada sola: ${textoRegla(r).toLowerCase()}`;
}

// ── El campo «Repetir» de la ficha ──

/** «No se repite» o cada cuánto. */
export type Frecuencia = "" | CadaCuanto;

/** Lo que tiene puesto el campo: la frecuencia y los controles de cada una. */
export interface CampoRepetir {
  cada: Frecuencia;
  n: number;
  /** Diario: solo de lunes a viernes. */
  biz: boolean;
  /** Semanal: qué días. */
  days: number[];
  /** Mensual: qué día. */
  mk: DiaDelMes;
  dom: number;
  nth: number;
  dow: number;
  /** Mensual, un día fijo: si cae en sábado o domingo, pasa al lunes. */
  alLunes: boolean;
}

export const FRECUENCIAS: { valor: Frecuencia; texto: string }[] = [
  { valor: "", texto: "No se repite" },
  { valor: "day", texto: "Diario" },
  { valor: "week", texto: "Semanal" },
  { valor: "month", texto: "Mensual" },
];

/** «Primer», «Segundo»… «Último», para «el primer viernes». */
export const ORDINALES: { valor: number; texto: string }[] = [
  { valor: 1, texto: "primer" },
  { valor: 2, texto: "segundo" },
  { valor: 3, texto: "tercer" },
  { valor: 4, texto: "cuarto" },
  { valor: -1, texto: "último" },
];

export function nombreDelDia(dia: number): string {
  return DIAS[dia];
}

/** «día», «semanas»: en plural cuando el número es mayor a 1. */
export function nombreUnidad(unidad: CadaCuanto, n: number): string {
  const muchos = n > 1;
  if (unidad === "day") return muchos ? "días" : "día";
  if (unidad === "week") return muchos ? "semanas" : "semana";
  return muchos ? "meses" : "mes";
}

export function acotarCada(valor: number): number {
  return Math.max(1, Math.min(MAX_CADA, Math.round(valor) || 1));
}

export function acotarDiaDelMes(valor: number): number {
  return Math.max(1, Math.min(31, Math.round(valor) || 1));
}

/** El campo sin regla: «No se repite», con los controles listos en el día ancla. */
export function campoVacio(ancla: string): CampoRepetir {
  const x = partes(ancla);
  return { cada: "", n: 1, biz: false, days: [x.semana], mk: "dom", dom: x.dia, nth: semanaDelMes(x.dia), dow: x.semana, alLunes: false };
}

/** La regla que describe el campo ahora mismo; nula si «No se repite». */
export function reglaDelCampo(c: CampoRepetir, ancla: string): ReglaRepetir | null {
  if (c.cada === "") return null;
  const x = partes(ancla);
  const n = acotarCada(c.n);
  const base: ReglaRepetir = { every: c.cada, n, biz: false, days: [], mk: "dom", dom: x.dia, nth: semanaDelMes(x.dia), dow: x.semana, anchorOn: ancla };
  if (c.cada === "day") return { ...base, biz: c.biz };
  if (c.cada === "week") return { ...base, days: c.days.length ? ordenados(c.days) : [x.semana] };
  if (c.mk === "dom") return { ...base, dom: acotarDiaDelMes(c.dom), biz: c.alLunes };
  if (c.mk === "nth") return { ...base, mk: "nth", nth: c.nth, dow: c.dow };
  return { ...base, mk: "lastbiz" };
}

/** Cómo se muestra una regla guardada. Lo que la regla no usa se queda en el día ancla. */
export function campoDeRegla(r: ReglaRepetir | null, ancla: string): CampoRepetir {
  const vacio = campoVacio(ancla);
  if (!r) return vacio;
  const campo: CampoRepetir = { ...vacio, cada: r.every, n: Math.max(1, r.n) };
  if (r.every === "day") return { ...campo, biz: r.biz };
  if (r.every === "week") return { ...campo, days: r.days.length ? [...r.days] : vacio.days };
  if (r.mk === "dom") return { ...campo, mk: "dom", dom: r.dom, alLunes: r.biz };
  if (r.mk === "nth") return { ...campo, mk: "nth", nth: r.nth, dow: r.dow };
  return { ...campo, mk: "lastbiz" };
}

/** ¿Las dos reglas dicen lo mismo? (sin contar la fecha ancla) */
export function mismaRegla(a: ReglaRepetir | null, b: ReglaRepetir | null): boolean {
  if (!a || !b) return a === b;
  return textoRegla(a) === textoRegla(b) && a.every === b.every;
}

/**
 * La regla que se guarda. Si dice lo mismo que la que ya había, se queda la anterior con su
 * fecha ancla: guardar la ficha otro día no debe correr el conteo de «cada 2 semanas».
 */
export function reglaAGuardar(anterior: ReglaRepetir | null, nueva: ReglaRepetir | null): ReglaRepetir | null {
  if (!nueva) return null;
  return anterior && mismaRegla(anterior, nueva) ? soloRegla(anterior) : nueva;
}

export function soloRegla(r: ReglaRepetir): ReglaRepetir {
  return { every: r.every, n: r.n, biz: r.biz, days: [...r.days], mk: r.mk, dom: r.dom, nth: r.nth, dow: r.dow, anchorOn: r.anchorOn };
}

// ── Crear las de hoy ──

/**
 * Las reglas que hoy crean ficha: tocan hoy, no se han revisado hoy y su ficha anterior ya no
 * está abierta. `abiertas`: ids de reglas con una ficha fuera de Hecho en mi tablero.
 * `revisadas` son todas las que tocan hoy (creen o no): hoy ya no se vuelven a mirar.
 */
export function repeticionesDeHoy(
  reglas: readonly Repeticion[],
  abiertas: ReadonlySet<string>,
  hoy: string,
): { crear: Repeticion[]; revisadas: Repeticion[] } {
  const revisadas = reglas.filter((r) => r.lastOn !== hoy && toca(r, hoy));
  return { crear: revisadas.filter((r) => !abiertas.has(r.id)), revisadas };
}
