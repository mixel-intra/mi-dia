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
  /** `day`: solo de lunes a viernes. */
  biz: boolean;
  /** `week`: días de la semana (0 = domingo). */
  days: number[];
  /** `month`: qué día. */
  mk: DiaDelMes;
  /** `month` con `dom`: día del mes (1 a 31). */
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
  const a = partes(r.anchorOn);
  const t = (x.anio - a.anio) * 12 + x.mes - a.mes;
  if (n > 1 && (t < 0 || t % n !== 0)) return false;
  if (r.mk === "lastbiz") return x.dia === ultimoDiaHabil(x.anio, x.mes);
  if (r.mk === "nth") {
    if (x.semana !== r.dow) return false;
    return r.nth === -1 ? x.dia + 7 > diasDelMes(x.anio, x.mes) : Math.ceil(x.dia / 7) === r.nth;
  }
  return x.dia === r.dom;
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
  return `el día ${r.dom}`;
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

export type OpcionRepetir = "" | "d" | "wd" | "w" | "m" | "mn" | "custom";

/** Lo que tiene puesto el campo: la opción elegida y, si es «Personalizado», sus controles. */
export interface CampoRepetir {
  opcion: OpcionRepetir;
  n: number;
  unidad: CadaCuanto;
  biz: boolean;
  days: number[];
  mk: DiaDelMes;
}

/** Las opciones rápidas, nombradas con el día ancla (la Entrega deseada si hay; si no, hoy). */
export function opcionesRepetir(ancla: string): { valor: OpcionRepetir; texto: string }[] {
  const x = partes(ancla);
  const k = semanaDelMes(x.dia);
  return [
    { valor: "", texto: "No se repite" },
    { valor: "d", texto: "Cada día" },
    { valor: "wd", texto: "De lunes a viernes" },
    { valor: "w", texto: `Cada semana, el ${DIAS[x.semana]}` },
    { valor: "m", texto: `Cada mes, el día ${x.dia}` },
    { valor: "mn", texto: `Cada mes, el ${k === -1 ? "último" : ORDINAL[k]} ${DIAS[x.semana]}` },
    { valor: "custom", texto: "Personalizado…" },
  ];
}

/** Las tres opciones de «mes» en Personalizado. */
export function opcionesDelMes(ancla: string): { valor: DiaDelMes; texto: string }[] {
  const x = partes(ancla);
  const k = semanaDelMes(x.dia);
  return [
    { valor: "dom", texto: `El día ${x.dia}` },
    { valor: "nth", texto: `El ${k === -1 ? "último" : ORDINAL[k]} ${DIAS[x.semana]}` },
    { valor: "lastbiz", texto: "El último día hábil" },
  ];
}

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

/** El campo sin regla: «No se repite», y Personalizado listo en «cada semana, el día ancla». */
export function campoVacio(ancla: string): CampoRepetir {
  return { opcion: "", n: 1, unidad: "week", biz: false, days: [partes(ancla).semana], mk: "dom" };
}

/** La regla que describe el campo ahora mismo; nula si «No se repite». */
export function reglaDelCampo(c: CampoRepetir, ancla: string): ReglaRepetir | null {
  const x = partes(ancla);
  const base: ReglaRepetir = { every: "day", n: 1, biz: false, days: [], mk: "dom", dom: x.dia, nth: semanaDelMes(x.dia), dow: x.semana, anchorOn: ancla };
  switch (c.opcion) {
    case "":
      return null;
    case "d":
      return base;
    case "wd":
      return { ...base, biz: true };
    case "w":
      return { ...base, every: "week", days: [x.semana] };
    case "m":
      return { ...base, every: "month", mk: "dom" };
    case "mn":
      return { ...base, every: "month", mk: "nth" };
  }
  const n = acotarCada(c.n);
  if (c.unidad === "day") return { ...base, n, biz: c.biz };
  if (c.unidad === "week") return { ...base, every: "week", n, days: c.days.length ? ordenados(c.days) : [x.semana] };
  return { ...base, every: "month", n, mk: c.mk };
}

/** Cómo se muestra una regla guardada: como opción rápida si lo es con este día ancla; si no, Personalizado. */
export function campoDeRegla(r: ReglaRepetir | null, ancla: string): CampoRepetir {
  const vacio = campoVacio(ancla);
  if (!r) return vacio;
  const x = partes(ancla);
  const uno = Math.max(1, r.n) === 1;
  let opcion: OpcionRepetir = "custom";
  if (uno && r.every === "day") opcion = r.biz ? "wd" : "d";
  else if (uno && r.every === "week" && r.days.length === 1 && r.days[0] === x.semana) opcion = "w";
  else if (uno && r.every === "month" && r.mk === "dom" && r.dom === x.dia) opcion = "m";
  else if (uno && r.every === "month" && r.mk === "nth" && r.dow === x.semana && r.nth === semanaDelMes(x.dia)) opcion = "mn";
  if (opcion !== "custom") return { ...vacio, opcion };
  return { opcion, n: Math.max(1, r.n), unidad: r.every, biz: r.biz, days: r.days.length ? [...r.days] : vacio.days, mk: r.mk };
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
