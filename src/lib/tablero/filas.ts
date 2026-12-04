// Traducción entre una fila de public.tasks (snake_case) y una Ficha (camelCase),
// y la validación de lo que llega del navegador antes de escribirlo en la base.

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

/** Las columnas de public.tasks que usa el tablero. */
export const CAMPOS_FICHA =
  "id,col,position,title,notes,due_on,prev_col,done_at,done_on,since_on,sent_by,sent_at,is_new," +
  "status_text,status_at,progress,progress_on,task_labels(label_id)";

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
  due_on: string | null;
  prev_col: ColumnaId | null;
  done_at: string | null;
  done_on: string | null;
  since_on: string;
  sent_by: string | null;
  sent_at: string | null;
  is_new: boolean;
  status_text: string;
  status_at: string | null;
  progress: number | null;
  progress_on: string | null;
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
    dueOn: f.due_on,
    prevCol: f.prev_col,
    doneAt: f.done_at,
    doneOn: f.done_on,
    sinceOn: f.since_on,
    sentBy: f.sent_by,
    sentAt: f.sent_at,
    isNew: f.is_new,
    statusText: f.status_text ?? "",
    statusAt: f.status_at,
    progress: f.progress === null || f.progress === undefined ? null : Number(f.progress),
    progressOn: f.progress_on,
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
  return { id: validarId(e.id), name, color: e.color };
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
    dueOn: validarFechaOpcional(f.dueOn, "fecha"),
    prevCol: f.prevCol === null ? null : validarColumna(f.prevCol),
    doneAt: validarInstanteOpcional(f.doneAt, "terminado"),
    doneOn: validarFechaOpcional(f.doneOn, "día de terminado"),
    sinceOn: validarFechaOpcional(f.sinceOn, "desde") ?? falla("desde"),
    sentBy: f.sentBy === null ? null : validarId(f.sentBy),
    sentAt: validarInstanteOpcional(f.sentAt, "enviado"),
    isNew: typeof f.isNew === "boolean" ? f.isNew : falla("nuevo"),
    statusText: validarEstatus(f.statusText ?? ""),
    statusAt: validarInstanteOpcional(f.statusAt ?? null, "hora del estatus"),
    progress: validarAvance(f.progress ?? null),
    progressOn: validarFechaOpcional(f.progressOn ?? null, "día del avance"),
  };
  if (!ficha.title.trim()) falla("título");
  if ((ficha.col === "done") !== (ficha.doneAt !== null)) falla("terminado");
  return ficha;
}
