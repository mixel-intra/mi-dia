// Traducción entre una fila de public.tasks (snake_case) y una Ficha (camelCase),
// y la validación de lo que llega del navegador antes de escribirlo en la base.

import { esColumna, esPrioridad, type CambiosFicha, type ColumnaId, type Ficha, type Prioridad } from "./tipos";

/** Las columnas de public.tasks que usa el tablero. */
export const CAMPOS_FICHA =
  "id,col,position,title,notes,tag_id,priority,due_on,prev_col,done_at,done_on,since_on,sent_by,sent_at,is_new";

export interface FilaTarea {
  id: string;
  col: ColumnaId;
  position: number;
  title: string;
  notes: string;
  tag_id: string | null;
  priority: Prioridad;
  due_on: string | null;
  prev_col: ColumnaId | null;
  done_at: string | null;
  done_on: string | null;
  since_on: string;
  sent_by: string | null;
  sent_at: string | null;
  is_new: boolean;
}

export function filaAFicha(f: FilaTarea): Ficha {
  return {
    id: f.id,
    col: f.col,
    position: Number(f.position),
    title: f.title,
    notes: f.notes ?? "",
    tagId: f.tag_id,
    priority: f.priority,
    dueOn: f.due_on,
    prevCol: f.prev_col,
    doneAt: f.done_at,
    doneOn: f.done_on,
    sinceOn: f.since_on,
    sentBy: f.sent_by,
    sentAt: f.sent_at,
    isNew: f.is_new,
  };
}

/** Lo que cambia al mover o al restaurar una ficha (nunca dueño, equipo ni remitente). */
export function filaEditable(f: Ficha) {
  return {
    col: f.col,
    position: f.position,
    title: f.title,
    notes: f.notes,
    tag_id: f.tagId,
    priority: f.priority,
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
  if (c.priority !== undefined) {
    if (!esPrioridad(c.priority)) falla("prioridad");
    cambios.priority = c.priority;
  }
  if (c.dueOn !== undefined) cambios.dueOn = validarFechaOpcional(c.dueOn, "fecha");
  return cambios;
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
    priority: esPrioridad(f.priority) ? f.priority : falla("prioridad"),
    dueOn: validarFechaOpcional(f.dueOn, "fecha"),
    prevCol: f.prevCol === null ? null : validarColumna(f.prevCol),
    doneAt: validarInstanteOpcional(f.doneAt, "terminado"),
    doneOn: validarFechaOpcional(f.doneOn, "día de terminado"),
    sinceOn: validarFechaOpcional(f.sinceOn, "desde") ?? falla("desde"),
    sentBy: f.sentBy === null ? null : validarId(f.sentBy),
    sentAt: validarInstanteOpcional(f.sentAt, "enviado"),
    isNew: typeof f.isNew === "boolean" ? f.isNew : falla("nuevo"),
  };
  if (!ficha.title.trim()) falla("título");
  if ((ficha.col === "done") !== (ficha.doneAt !== null)) falla("terminado");
  return ficha;
}
