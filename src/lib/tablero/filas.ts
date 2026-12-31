// Traducción entre una fila de public.tasks (snake_case) y una Ficha (camelCase),
// y la validación de lo que llega del navegador antes de escribirlo en la base.

import { escribirGlobos, leerGlobos } from "./globos";
import { esDiasArchivo, esDuracion, esIconoEtiqueta, MAX_ESTADO, MAX_PUESTO, type Perfil } from "./configuracion";
import {
  esColumna,
  esVista,
  type CambiosFicha,
  type ColumnaId,
  type EntradaHistorial,
  type Etiqueta,
  type Ficha,
  type Vista,
} from "./tipos";
import { MAX_ETIQUETA } from "./etiquetas";
import { MAX_CADA, type CadaCuanto, type DiaDelMes, type Repeticion } from "./repetir";

/** Las columnas de public.tasks que usa el tablero. */
export const CAMPOS_FICHA =
  "id,col,position,title,notes,due_on,prev_col,done_at,done_on,since_on,sent_by,sent_at,is_new,needs_ok,ok_at,ok_by," +
  "status_text,status_at,progress,progress_on,progress_from,progress_from_on,doing_at,task_labels(label_id),task_recurrences(recurrence_id)";

/** Las columnas de public.recurrences (paquete 1, punto 6). */
export const CAMPOS_REPETICION = "id,title,notes,label_id,every,n,biz,days,mk,dom,nth,dow,anchor_on,last_on";

/** Las columnas de public.task_log que muestra el historial. */
export const CAMPOS_HISTORIAL = "id,kind,text,progress,col,created_at";

export interface FilaTarea {
  id: string;
  col: ColumnaId;
  position: number;
  title: string;
  notes: string;
  /** Mi etiqueta: la RLS de task_labels solo deja ver la mía, así que llega una o ninguna. */
  task_labels?: { label_id: string }[] | null;
  /** Mi regla de repetición: igual, la RLS de task_recurrences solo deja ver la mía. */
  task_recurrences?: { recurrence_id: string }[] | null;
  due_on: string | null;
  prev_col: ColumnaId | null;
  done_at: string | null;
  done_on: string | null;
  since_on: string;
  sent_by: string | null;
  sent_at: string | null;
  is_new: boolean;
  needs_ok?: boolean | null;
  ok_at?: string | null;
  ok_by?: string | null;
  status_text: string;
  status_at: string | null;
  progress: number | null;
  progress_on: string | null;
  progress_from?: number | null;
  progress_from_on?: string | null;
  doing_at?: string | null;
}

export interface FilaHistorial {
  id: string;
  kind: "status" | "progress";
  text: string;
  progress: number | null;
  col: ColumnaId | null;
  created_at: string;
}

export function filaAFicha(f: FilaTarea): Ficha {
  return {
    id: f.id,
    col: f.col,
    position: Number(f.position),
    title: f.title,
    notes: f.notes ?? "",
    tagId: f.task_labels?.[0]?.label_id ?? null,
    recId: f.task_recurrences?.[0]?.recurrence_id ?? null,
    dueOn: f.due_on,
    prevCol: f.prev_col,
    doneAt: f.done_at,
    doneOn: f.done_on,
    sinceOn: f.since_on,
    sentBy: f.sent_by,
    sentAt: f.sent_at,
    pideOk: f.needs_ok === true,
    okAt: f.ok_at ?? null,
    okBy: f.ok_by ?? null,
    isNew: f.is_new,
    statusText: f.status_text ?? "",
    statusAt: f.status_at,
    progress: f.progress === null || f.progress === undefined ? null : Number(f.progress),
    progressOn: f.progress_on,
    progressFrom: f.progress_from === null || f.progress_from === undefined ? null : Number(f.progress_from),
    progressFromOn: f.progress_from_on ?? null,
    doingAt: f.doing_at ?? null,
  };
}

export function filaAHistorial(f: FilaHistorial): EntradaHistorial {
  return {
    id: f.id,
    kind: f.kind,
    text: f.text,
    progress: f.progress === null ? null : Number(f.progress),
    col: f.col,
    at: f.created_at,
  };
}

/**
 * Lo que cambia al mover o al restaurar una ficha (nunca dueño, equipo ni remitente).
 * Tampoco estatus ni avance: esos solo cambian con su propia operación (cambiar_estatus,
 * cambiar_avance), que también deja la línea en el historial; deshacer no los toca.
 */
export function filaEditable(f: Ficha) {
  return {
    col: f.col,
    position: f.position,
    title: f.title,
    notes: f.notes,
    due_on: f.dueOn,
    prev_col: f.prevCol,
    done_at: f.doneAt,
    done_on: f.doneOn,
    since_on: f.sinceOn,
    is_new: f.isNew,
    doing_at: f.doingAt ?? null,
  };
}

// ── Validación: todo lo que manda el navegador se revisa antes de escribir ──

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MAX_TITULO = 500;
const MAX_NOTAS = 10_000;
const MAX_ESTATUS = 1_000;

export class DatoInvalido extends Error {}

function falla(que: string): never {
  throw new DatoInvalido(`Dato inválido: ${que}`);
}

export function validarId(valor: unknown): string {
  if (typeof valor !== "string" || !UUID.test(valor)) falla("id");
  return valor;
}

export function validarPosicion(valor: unknown): number {
  if (typeof valor !== "number" || !Number.isFinite(valor)) falla("posición");
  return valor;
}

export function validarColumna(valor: unknown): ColumnaId {
  if (!esColumna(valor)) falla("columna");
  return valor;
}

function validarFechaOpcional(valor: unknown, que: string): string | null {
  if (valor === null || valor === "") return null;
  if (typeof valor !== "string" || !FECHA.test(valor) || Number.isNaN(Date.parse(`${valor}T00:00:00Z`))) falla(que);
  return valor;
}

function validarInstanteOpcional(valor: unknown, que: string): string | null {
  if (valor === null) return null;
  if (typeof valor !== "string" || Number.isNaN(Date.parse(valor))) falla(que);
  return valor;
}

function validarTexto(valor: unknown, max: number, que: string): string {
  if (typeof valor !== "string" || valor.length > max) falla(que);
  return valor;
}

export function validarCambios(valor: unknown): CambiosFicha {
  if (!valor || typeof valor !== "object") falla("cambios");
  const c = valor as Record<string, unknown>;
  const cambios: CambiosFicha = {};
  if (c.title !== undefined) cambios.title = validarTexto(c.title, MAX_TITULO, "título");
  if (c.notes !== undefined) cambios.notes = validarTexto(c.notes, MAX_NOTAS, "notas");
  if (c.tagId !== undefined) cambios.tagId = c.tagId === null ? null : validarId(c.tagId);
  if (c.dueOn !== undefined) cambios.dueOn = validarFechaOpcional(c.dueOn, "fecha");
  return cambios;
}

const COLOR = /^#[0-9a-f]{6}$/;

/** Una etiqueta nueva: id, nombre de 1 a 24 letras (sin espacios de más) y color en hex. */
export function validarEtiqueta(valor: unknown): Etiqueta {
  if (!valor || typeof valor !== "object") falla("etiqueta");
  const e = valor as Record<string, unknown>;
  const name = typeof e.name === "string" ? e.name.replace(/\s+/g, " ").trim() : "";
  if (!name || name.length > MAX_ETIQUETA) falla("nombre de la etiqueta");
  if (typeof e.color !== "string" || !COLOR.test(e.color)) falla("color de la etiqueta");
  const icon = e.icon === undefined || e.icon === null ? "" : e.icon;
  if (!esIconoEtiqueta(icon)) falla("icono de la etiqueta");
  return { id: validarId(e.id), name, color: e.color, icon };
}

/** Lo que cada quien cambia de su perfil (paquete 1, punto 12): solo lo que venga. */
export function validarPerfil(valor: unknown): Partial<Perfil> {
  if (!valor || typeof valor !== "object") falla("perfil");
  const p = valor as Record<string, unknown>;
  const cambios: Partial<Perfil> = {};
  const texto = (v: unknown, max: number, que: string) => {
    if (typeof v !== "string") falla(que);
    return (v as string).replace(/\s+/g, " ").trim().slice(0, max);
  };
  if (p.role !== undefined) cambios.role = texto(p.role, MAX_PUESTO, "puesto");
  if (p.status !== undefined) cambios.status = texto(p.status, MAX_ESTADO, "estado");
  if (p.statusDays !== undefined) {
    if (!esDuracion(p.statusDays)) falla("duración del estado");
    cambios.statusDays = p.statusDays as number;
  }
  if (p.bubbles !== undefined) {
    if (typeof p.bubbles !== "string") falla("color de los globos");
    // Lo que no se entienda queda como siempre.
    cambios.bubbles = escribirGlobos(leerGlobos(p.bubbles as string));
  }
  if (p.monito !== undefined) {
    if (typeof p.monito !== "string" || !/^\d{1,2}(-\d{1,2}){5,23}$/.test(p.monito)) falla("avatar");
    cambios.monito = p.monito as string;
  }
  if (p.photo !== undefined) {
    if (p.photo !== null && (typeof p.photo !== "string" || !p.photo.startsWith("data:image/jpeg;base64,") || p.photo.length > 120000)) falla("foto");
    cambios.photo = p.photo as string | null;
  }
  if (p.archiveDays !== undefined) {
    if (!esDiasArchivo(p.archiveDays)) falla("días de archivo");
    cambios.archiveDays = p.archiveDays as number;
  }
  return cambios;
}

export interface FilaRepeticion {
  id: string;
  title: string;
  notes: string;
  label_id: string | null;
  every: CadaCuanto;
  n: number;
  biz: boolean;
  days: number[];
  mk: DiaDelMes;
  dom: number;
  nth: number;
  dow: number;
  anchor_on: string;
  last_on: string | null;
}

export function filaARepeticion(f: FilaRepeticion): Repeticion {
  return {
    id: f.id,
    title: f.title,
    notes: f.notes ?? "",
    tagId: f.label_id,
    every: f.every,
    n: Number(f.n),
    biz: Boolean(f.biz),
    days: (f.days ?? []).map(Number),
    mk: f.mk,
    dom: Number(f.dom),
    nth: Number(f.nth),
    dow: Number(f.dow),
    anchorOn: f.anchor_on,
    lastOn: f.last_on,
  };
}

/** Lo que se escribe de una regla (nunca dueño ni `last_on`: ese lo lleva la base). */
export function filaDeRepeticion(r: Repeticion) {
  return {
    title: r.title,
    notes: r.notes,
    label_id: r.tagId,
    every: r.every,
    n: r.n,
    biz: r.biz,
    days: r.days,
    mk: r.mk,
    dom: r.dom,
    nth: r.nth,
    dow: r.dow,
    anchor_on: r.anchorOn,
  };
}

function entero(valor: unknown, min: number, max: number, que: string): number {
  if (typeof valor !== "number" || !Number.isInteger(valor) || valor < min || valor > max) falla(que);
  return valor;
}

/** Una regla de repetición que manda el navegador (paquete 1, punto 6). */
export function validarRepeticion(valor: unknown): Repeticion {
  if (!valor || typeof valor !== "object") falla("repetición");
  const r = valor as Record<string, unknown>;
  const every = r.every === "day" || r.every === "week" || r.every === "month" ? r.every : falla("periodo");
  const mk = r.mk === "dom" || r.mk === "nth" || r.mk === "lastbiz" ? r.mk : falla("día del mes");
  if (!Array.isArray(r.days) || r.days.length > 7) falla("días de la semana");
  const days = [...new Set(r.days.map((d) => entero(d, 0, 6, "días de la semana")))];
  if (every === "week" && !days.length) falla("días de la semana");
  const nth = entero(r.nth, -1, 4, "semana del mes");
  if (nth === 0) falla("semana del mes");
  const title = validarTexto(r.title, MAX_TITULO, "título").replace(/\s+/g, " ").trim();
  if (!title) falla("título");
  return {
    id: validarId(r.id),
    title,
    notes: validarTexto(r.notes ?? "", MAX_NOTAS, "notas").trim(),
    tagId: r.tagId === null || r.tagId === undefined ? null : validarId(r.tagId),
    every,
    n: entero(r.n, 1, MAX_CADA, "cada cuántos"),
    biz: r.biz === true,
    days,
    mk,
    dom: entero(r.dom, 1, 31, "día del mes"),
    nth,
    dow: entero(r.dow, 0, 6, "día de la semana"),
    anchorOn: validarFechaOpcional(r.anchorOn, "fecha ancla") ?? falla("fecha ancla"),
    lastOn: null,
  };
}

export function validarEstatus(valor: unknown): string {
  return validarTexto(valor, MAX_ESTATUS, "estatus");
}

/** Nulo (sin avance) o de 0 a 100 en múltiplos de 5: el tablero ya lo acomodó al soltar. */
export function validarAvance(valor: unknown): number | null {
  if (valor === null) return null;
  if (typeof valor !== "number" || !Number.isInteger(valor) || valor < 0 || valor > 100 || valor % 5 !== 0) falla("avance");
  return valor;
}

export function validarVista(valor: unknown): Vista {
  if (!esVista(valor)) falla("vista");
  return valor;
}

/** Una ficha completa que regresa a como estaba (deshacer). */
export function validarFicha(valor: unknown): Ficha {
  if (!valor || typeof valor !== "object") falla("ficha");
  const f = valor as Record<string, unknown>;
  const col = validarColumna(f.col);
  const ficha: Ficha = {
    id: validarId(f.id),
    col,
    position: validarPosicion(f.position),
    title: validarTexto(f.title, MAX_TITULO, "título"),
    notes: validarTexto(f.notes, MAX_NOTAS, "notas"),
    tagId: f.tagId === null ? null : validarId(f.tagId),
    recId: f.recId === null || f.recId === undefined ? null : validarId(f.recId),
    dueOn: validarFechaOpcional(f.dueOn, "fecha"),
    prevCol: f.prevCol === null ? null : validarColumna(f.prevCol),
    doneAt: validarInstanteOpcional(f.doneAt, "terminado"),
    doneOn: validarFechaOpcional(f.doneOn, "día de terminado"),
    sinceOn: validarFechaOpcional(f.sinceOn, "desde") ?? falla("desde"),
    sentBy: f.sentBy === null ? null : validarId(f.sentBy),
    // Solo se leen: los pone la base al enviar y al dar el visto bueno.
    ...(f.pideOk === undefined ? {} : { pideOk: f.pideOk === true }),
    ...(f.okAt === undefined ? {} : { okAt: typeof f.okAt === "string" ? f.okAt : null }),
    ...(f.okBy === undefined ? {} : { okBy: typeof f.okBy === "string" ? f.okBy : null }),
    sentAt: validarInstanteOpcional(f.sentAt, "enviado"),
    isNew: typeof f.isNew === "boolean" ? f.isNew : falla("nuevo"),
    statusText: validarEstatus(f.statusText ?? ""),
    statusAt: validarInstanteOpcional(f.statusAt ?? null, "hora del estatus"),
    progress: validarAvance(f.progress ?? null),
    progressOn: validarFechaOpcional(f.progressOn ?? null, "día del avance"),
    progressFrom: validarAvance(f.progressFrom ?? null),
    progressFromOn: validarFechaOpcional(f.progressFromOn ?? null, "día del punto de partida"),
    doingAt: validarInstanteOpcional(f.doingAt ?? null, "desde cuándo se hace"),
  };
  if (!ficha.title.trim()) falla("título");
  if ((ficha.col === "done") !== (ficha.doneAt !== null)) falla("terminado");
  return ficha;
}
