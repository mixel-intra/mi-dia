// Reglas del tablero (docs/02-reglas-de-negocio.md, secciones 1 y 2), como funciones puras.
// Las usa el navegador para mostrar el cambio al instante y el servidor para guardarlo:
// así las fechas que se guardan salen de la misma regla, con el reloj del servidor.

import {
  COLUMNAS,
  type CambiosFicha,
  type ColumnaId,
  type Ficha,
  type Prioridad,
  type Reloj,
  type Resultado,
} from "./tipos";

/** El título es obligatorio y se limpian los espacios repetidos. */
export function limpiarTitulo(texto: string): string {
  return texto.replace(/\s+/g, " ").trim();
}

function porPosicion(a: Ficha, b: Ficha): number {
  return a.position - b.position || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

/** Las fichas de una columna, de arriba a abajo. */
export function deColumna(fichas: readonly Ficha[], col: ColumnaId): Ficha[] {
  return fichas.filter((f) => f.col === col).sort(porPosicion);
}

/** La primera ficha de una columna, sin contar `excepto`. */
export function primeraDe(fichas: readonly Ficha[], col: ColumnaId, excepto?: string): string | null {
  return deColumna(fichas, col).find((f) => f.id !== excepto)?.id ?? null;
}

/**
 * Pone una ficha en una columna y posición. Si cambia de columna: registra el día en que
 * entró (`sinceOn`) y apaga «nuevo». A Hecho: guarda de dónde venía y cuándo se terminó.
 * Al salir de Hecho: borra la fecha de terminado.
 * (La marca «Urge» del toque también se apaga al cambiar de columna; llega en la Fase 4.)
 */
export function colocar(ficha: Ficha, aCol: ColumnaId, position: number, reloj: Reloj): Ficha {
  if (aCol === ficha.col) return { ...ficha, position };
  const nueva: Ficha = { ...ficha, col: aCol, position, sinceOn: reloj.hoy, isNew: false };
  if (aCol === "done") {
    nueva.prevCol = ficha.col;
    nueva.doneAt = reloj.ahora;
    nueva.doneOn = reloj.hoy;
  } else if (ficha.col === "done") {
    nueva.doneAt = null;
    nueva.doneOn = null;
  }
  return nueva;
}

/** Separación mínima entre dos posiciones antes de reacomodar la columna entera. */
const HUECO_MINIMO = 1e-6;

function reemplazar(fichas: readonly Ficha[], cambiadas: readonly Ficha[]): Ficha[] {
  const porId = new Map(cambiadas.map((f) => [f.id, f]));
  return fichas.map((f) => porId.get(f.id) ?? f);
}

/**
 * Mueve una ficha para que quede justo antes de `antesDeId` en `aCol` (o al final si es nulo).
 * Devuelve nulo si no cambia nada o si el movimiento no se permite:
 * Recibidos solo recibe por envío; solo se puede reacomodar dentro de ella.
 */
export function mover(
  fichas: readonly Ficha[],
  id: string,
  aCol: ColumnaId,
  antesDeId: string | null,
  reloj: Reloj,
): Resultado | null {
  const ficha = fichas.find((f) => f.id === id);
  if (!ficha) return null;
  if (aCol === "inbox" && ficha.col !== "inbox") return null;

  const lista = deColumna(fichas, aCol).filter((f) => f.id !== id);
  let indice = antesDeId ? lista.findIndex((f) => f.id === antesDeId) : -1;
  if (indice < 0) indice = lista.length;

  if (ficha.col === aCol) {
    const dondeEsta = deColumna(fichas, aCol).findIndex((f) => f.id === id);
    if (dondeEsta === indice) return null;
  }

  const anterior = lista[indice - 1];
  const siguiente = lista[indice];
  let position: number;
  const reacomodadas: Ficha[] = [];

  if (!anterior && !siguiente) position = 0;
  else if (!anterior) position = siguiente.position - 1;
  else if (!siguiente) position = anterior.position + 1;
  else if (siguiente.position - anterior.position > HUECO_MINIMO) {
    position = (anterior.position + siguiente.position) / 2;
  } else {
    // Ya no cabe nada entre las dos: se numera la columna otra vez, de 0 en adelante.
    position = indice;
    lista.forEach((f, i) => {
      const nueva = i < indice ? i : i + 1;
      if (f.position !== nueva) reacomodadas.push({ ...f, position: nueva });
    });
  }

  const movida = colocar(ficha, aCol, position, reloj);
  const despues = [movida, ...reacomodadas];
  const antes = despues.map((d) => fichas.find((f) => f.id === d.id)!);
  return { fichas: reemplazar(fichas, despues), antes, despues, borradas: [] };
}

/** A dónde regresa una ficha al quitarle la palomita. */
export function columnaAlDesmarcar(ficha: Ficha): ColumnaId {
  const p = ficha.prevCol;
  return p && p !== "done" && p !== "inbox" ? p : "todo";
}

/**
 * Palomita: la manda a Hecho, arriba. Si ya está en Hecho, la regresa arriba de la columna de
 * donde venía; si venía de Recibidos o no se sabe, a Por hacer.
 */
export function alternarHecho(
  fichas: readonly Ficha[],
  id: string,
  reloj: Reloj,
): { resultado: Resultado; destino: ColumnaId } | null {
  const ficha = fichas.find((f) => f.id === id);
  if (!ficha) return null;
  const destino = ficha.col === "done" ? columnaAlDesmarcar(ficha) : "done";
  const resultado = mover(fichas, id, destino, primeraDe(fichas, destino, id), reloj);
  return resultado ? { resultado, destino } : null;
}

export interface NuevaFicha {
  id: string;
  col: ColumnaId;
  title: string;
  notes?: string;
  tagId?: string | null;
  priority?: Prioridad;
  dueOn?: string | null;
}

/**
 * Crea una ficha arriba de su columna. El título es obligatorio; la prioridad por defecto es
 * media; crearla directo en Hecho le pone fecha de terminado de hoy. No se crea en Recibidos.
 */
export function crear(fichas: readonly Ficha[], nueva: NuevaFicha, reloj: Reloj): Resultado | null {
  const title = limpiarTitulo(nueva.title);
  if (!title || nueva.col === "inbox") return null;
  if (fichas.some((f) => f.id === nueva.id)) return null;
  const primera = deColumna(fichas, nueva.col)[0];
  const hecha = nueva.col === "done";
  const ficha: Ficha = {
    id: nueva.id,
    col: nueva.col,
    position: primera ? primera.position - 1 : 0,
    title,
    notes: (nueva.notes ?? "").trim(),
    tagId: nueva.tagId ?? null,
    priority: nueva.priority ?? "media",
    dueOn: nueva.dueOn || null,
    prevCol: null,
    doneAt: hecha ? reloj.ahora : null,
    doneOn: hecha ? reloj.hoy : null,
    sinceOn: reloj.hoy,
    sentBy: null,
    sentAt: null,
    isNew: false,
  };
  return { fichas: [...fichas, ficha], antes: [], despues: [ficha], borradas: [] };
}

/** Cambia título, notas, etiqueta, prioridad o fecha. Un título vacío no borra el que había. */
export function editar(fichas: readonly Ficha[], id: string, cambios: CambiosFicha): Resultado | null {
  const ficha = fichas.find((f) => f.id === id);
  if (!ficha) return null;
  const titulo = cambios.title === undefined ? ficha.title : limpiarTitulo(cambios.title) || ficha.title;
  const nueva: Ficha = {
    ...ficha,
    title: titulo,
    notes: cambios.notes === undefined ? ficha.notes : cambios.notes.trim(),
    tagId: cambios.tagId === undefined ? ficha.tagId : cambios.tagId || null,
    priority: cambios.priority ?? ficha.priority,
    dueOn: cambios.dueOn === undefined ? ficha.dueOn : cambios.dueOn || null,
  };
  const igual =
    nueva.title === ficha.title &&
    nueva.notes === ficha.notes &&
    nueva.tagId === ficha.tagId &&
    nueva.priority === ficha.priority &&
    nueva.dueOn === ficha.dueOn;
  if (igual) return null;
  return { fichas: reemplazar(fichas, [nueva]), antes: [ficha], despues: [nueva], borradas: [] };
}

export function eliminar(fichas: readonly Ficha[], id: string): Resultado | null {
  const ficha = fichas.find((f) => f.id === id);
  if (!ficha) return null;
  return { fichas: fichas.filter((f) => f.id !== id), antes: [ficha], despues: [], borradas: [id] };
}

/** Une dos operaciones seguidas (p. ej. editar y luego cambiar de columna) en una sola para deshacer. */
export function combinar(primero: Resultado, segundo: Resultado): Resultado {
  const antes = [...primero.antes];
  for (const a of segundo.antes) if (!antes.some((x) => x.id === a.id)) antes.push(a);
  const despues = new Map(primero.despues.map((f) => [f.id, f]));
  for (const d of segundo.despues) despues.set(d.id, d);
  return {
    fichas: segundo.fichas,
    antes,
    despues: [...despues.values()],
    borradas: [...primero.borradas, ...segundo.borradas],
  };
}

/**
 * Deshacer: regresa cada ficha tocada a como estaba y quita las que la operación creó.
 * El tablero queda idéntico al de antes.
 */
export function deshacer(fichas: readonly Ficha[], resultado: Resultado): Ficha[] {
  const creadas = new Set(resultado.despues.map((f) => f.id));
  for (const a of resultado.antes) creadas.delete(a.id);
  const porId = new Map(fichas.filter((f) => !creadas.has(f.id)).map((f) => [f.id, f]));
  for (const a of resultado.antes) porId.set(a.id, a);
  return [...porId.values()];
}

/** Las fichas que una operación creó (deshacerla las borra). */
export function creadasPor(resultado: Resultado): string[] {
  return resultado.despues.filter((d) => !resultado.antes.some((a) => a.id === d.id)).map((d) => d.id);
}

export type Flecha = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";

/**
 * Mayús + flechas, sobre lo que se ve en cada columna: izquierda y derecha cambian de columna
 * a la misma altura; arriba y abajo la recorren dentro de su columna. Nada entra a Recibidos.
 */
export function destinoConTeclado(
  visibles: (col: ColumnaId) => readonly Ficha[],
  ficha: Ficha,
  flecha: Flecha,
): { col: ColumnaId; antesDeId: string | null } | null {
  const i = COLUMNAS.findIndex((c) => c.id === ficha.col);
  const lista = visibles(ficha.col);
  const fila = lista.findIndex((f) => f.id === ficha.id);

  let destino: ColumnaId | null = null;
  if (flecha === "ArrowLeft" && i > 1) destino = COLUMNAS[i - 1].id;
  else if (flecha === "ArrowRight" && i < COLUMNAS.length - 1) destino = COLUMNAS[i + 1].id;
  if (destino) {
    const otra = visibles(destino);
    return { col: destino, antesDeId: otra[fila]?.id ?? null };
  }
  if (flecha === "ArrowUp" && fila > 0) return { col: ficha.col, antesDeId: lista[fila - 1].id };
  if (flecha === "ArrowDown" && fila >= 0 && fila < lista.length - 1) {
    return { col: ficha.col, antesDeId: lista[fila + 2]?.id ?? null };
  }
  return null;
}

/** Filtros activos que importan al crear (los arma la Fase 3). */
export interface FiltrosActivos {
  etiquetas: string[];
  prioridades: Prioridad[];
  /** 'plan' | 'late' | 'today' | 'week' | 'none' */
  fechas: string[];
}

/**
 * Una ficha nueva hereda los filtros activos cuando son únicos (una etiqueta, una prioridad,
 * fecha de hoy), para que no desaparezca al crearse.
 */
export function valoresPorFiltro(
  filtros: FiltrosActivos,
  hoy: string,
): { tagId: string | null; priority: Prioridad; dueOn: string | null } {
  const f = filtros.fechas;
  return {
    tagId: filtros.etiquetas.length === 1 ? filtros.etiquetas[0] : null,
    priority: filtros.prioridades.length === 1 ? filtros.prioridades[0] : "media",
    dueOn: f.length && !f.includes("none") && (f.includes("today") || f.includes("week")) ? hoy : null,
  };
}
