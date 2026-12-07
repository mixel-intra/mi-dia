// El tablero (docs/02-reglas-de-negocio.md, secciones 1, 2, 6, 7, 14 y 15).
// Una ficha tiene los mismos datos que una fila de public.tasks, en camelCase.

export type ColumnaId = "inbox" | "todo" | "doing" | "review" | "done";
export type Tono = "inbox" | "idle" | "accent" | "warn" | "ok";

export interface Columna {
  id: ColumnaId;
  nombre: string;
  /** Nombre corto: selector del teléfono y selector de columna de la ficha. */
  corto: string;
  tono: Tono;
}

export const COLUMNAS: readonly Columna[] = [
  { id: "inbox", nombre: "Recibidos", corto: "Recibidos", tono: "inbox" },
  { id: "todo", nombre: "Por hacer", corto: "Por hacer", tono: "idle" },
  { id: "doing", nombre: "Hoy", corto: "Hoy", tono: "accent" },
  { id: "review", nombre: "En revisión", corto: "Revisión", tono: "warn" },
  { id: "done", nombre: "Hecho", corto: "Hecho", tono: "ok" },
];

/** Las columnas a las que se puede pasar una ficha a mano (Recibidos solo recibe por envío). */
export const ETAPAS: readonly Columna[] = COLUMNAS.slice(1);

export function columna(id: ColumnaId): Columna {
  return COLUMNAS.find((c) => c.id === id) ?? COLUMNAS[1];
}

export function esColumna(valor: unknown): valor is ColumnaId {
  return typeof valor === "string" && COLUMNAS.some((c) => c.id === valor);
}

export interface Ficha {
  id: string;
  col: ColumnaId;
  /** Orden dentro de la columna: menor = más arriba (decisión 58). */
  position: number;
  title: string;
  notes: string;
  /** Mi etiqueta para esta ficha (cada quien tiene las suyas; no viaja al enviarla). */
  tagId: string | null;
  /** El cliente de la ficha (decisión 188): es de la ficha, viaja con ella al enviarla. */
  clientId?: string | null;
  /** Mi regla de repetición para esta ficha (paquete 1, punto 6); nulo si no se repite. */
  recId: string | null;
  /** Fecha de vencimiento, 'AAAA-MM-DD'. */
  dueOn: string | null;
  /** De qué columna venía al marcarse hecha. */
  prevCol: ColumnaId | null;
  /** Instante en que se terminó (ISO, UTC). */
  doneAt: string | null;
  /** Día local en que se terminó. */
  doneOn: string | null;
  /** Día local en que entró a la columna actual. */
  sinceOn: string;
  /** Quién la envió; nulo si es propia. */
  sentBy: string | null;
  sentAt: string | null;
  /** Llegó a Recibidos y no se ha abierto ni movido. */
  isNew: boolean;
  /** Último estatus (texto libre); vacío si no tiene. */
  statusText: string;
  /** Cuándo se puso el último estatus (ISO, UTC). */
  statusAt: string | null;
  /** Avance de 0 a 100, en múltiplos de 5; nulo = sin avance. */
  progress: number | null;
  /** Último día local en que el avance subió. */
  progressOn: string | null;
  /** Dónde estaba el avance antes del primer cambio de ese día (paquete 1, punto 9). */
  progressFrom: number | null;
  /** El día local de ese punto de partida. */
  progressFromOn: string | null;
}

/** Una línea del historial de la ficha (public.task_log): un estatus o un avance. */
export interface EntradaHistorial {
  id: string;
  kind: "status" | "progress";
  /** El estatus, o «Avance 55%». */
  text: string;
  progress: number | null;
  /** En qué columna estaba la ficha. */
  col: ColumnaId | null;
  /** Instante (ISO, UTC). */
  at: string;
}

/** Una persona del equipo (public.users): para «Enviado por» y para buscar por remitente. */
export interface Persona {
  id: string;
  name: string;
}

export type Vista = "full" | "compact";

export function esVista(valor: unknown): valor is Vista {
  return valor === "full" || valor === "compact";
}

/** Grupo «Fecha» de los filtros. */
export type FiltroFecha = "plan" | "late" | "today" | "week" | "none";

/** Valor de «Enviado por» para las fichas propias. */
export const PROPIOS = "-";

/**
 * Búsqueda y filtros (docs/02, sección 14). Varios valores en un grupo: cualquiera de ellos.
 * Entre grupos: todos deben cumplirse. No se guardan entre sesiones.
 */
export interface Filtros {
  texto: string;
  /** Ids de remitente, o PROPIOS. */
  enviadoPor: string[];
  fechas: FiltroFecha[];
  etiquetas: string[];
  clientes: string[];
}

export const SIN_FILTROS: Filtros = { texto: "", enviadoPor: [], fechas: [], etiquetas: [], clientes: [] };

/** Un cliente del catálogo del equipo (public.clients): lo lleva el administrador. */
export interface Cliente {
  id: string;
  name: string;
}

export interface Etiqueta {
  id: string;
  name: string;
  /** Hex, p. ej. #0a84ff. Solo pinta un punto junto al nombre. */
  color: string;
  /** Icono de línea en lugar del punto (paquete 1, punto 12); vacío o sin valor = el punto. */
  icon?: string;
}

/** Lo que se puede cambiar de una ficha desde su hoja. */
export interface CambiosFicha {
  title?: string;
  notes?: string;
  tagId?: string | null;
  clientId?: string | null;
  dueOn?: string | null;
}

/** «Hoy» y «ahora» del usuario: se pasan siempre, para poder probar con un reloj simulado. */
export interface Reloj {
  /** Fecha local del usuario, 'AAAA-MM-DD'. */
  hoy: string;
  /** Instante actual, ISO en UTC. */
  ahora: string;
}

/**
 * El resultado de una operación: el tablero nuevo, cómo estaban antes las fichas que tocó
 * (para deshacer) y cómo quedaron (para guardar). Una ficha creada no tiene «antes»;
 * una borrada no tiene «después».
 */
export interface Resultado {
  fichas: Ficha[];
  antes: Ficha[];
  despues: Ficha[];
  borradas: string[];
}
