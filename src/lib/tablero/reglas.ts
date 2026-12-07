// Reglas del tablero (docs/02-reglas-de-negocio.md, secciones 1, 2, 6, 7 y 14), como funciones puras.
// Las usa el navegador para mostrar el cambio al instante y el servidor para guardarlo:
// así las fechas que se guardan salen de la misma regla, con el reloj del servidor.

import { diasEntre } from "@/lib/tiempo/tiempo";
import {
  COLUMNAS,
  PROPIOS,
  type CambiosFicha,
  type ColumnaId,
  type EntradaHistorial,
  type Ficha,
  type FiltroFecha,
  type Filtros,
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
  clientId?: string | null;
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
    clientId: nueva.clientId ?? null,
    recId: null,
    dueOn: nueva.dueOn || null,
    prevCol: null,
    doneAt: hecha ? reloj.ahora : null,
    doneOn: hecha ? reloj.hoy : null,
    sinceOn: reloj.hoy,
    sentBy: null,
    sentAt: null,
    isNew: false,
    statusText: "",
    statusAt: null,
    progress: null,
    progressOn: null,
    progressFrom: null,
    progressFromOn: null,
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
    clientId: cambios.clientId === undefined ? (ficha.clientId ?? null) : cambios.clientId || null,
    dueOn: cambios.dueOn === undefined ? ficha.dueOn : cambios.dueOn || null,
  };
  const igual =
    nueva.title === ficha.title &&
    nueva.notes === ficha.notes &&
    nueva.tagId === ficha.tagId &&
    nueva.clientId === (ficha.clientId ?? null) &&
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
 * El tablero queda idéntico al de antes. El estatus y el avance no se deshacen (como en el
 * prototipo): se quedan como están ahora, igual que su historial.
 */
export function deshacer(fichas: readonly Ficha[], resultado: Resultado): Ficha[] {
  const creadas = new Set(resultado.despues.map((f) => f.id));
  for (const a of resultado.antes) creadas.delete(a.id);
  const porId = new Map(fichas.filter((f) => !creadas.has(f.id)).map((f) => [f.id, f]));
  for (const a of resultado.antes) {
    const actual = porId.get(a.id);
    porId.set(a.id, actual ? { ...a, ...estatusYAvance(actual) } : a);
  }
  return [...porId.values()];
}

/** Los campos de una ficha que solo cambian con su propia operación (y quedan en el historial). */
export function estatusYAvance(f: Ficha): Pick<Ficha, "statusText" | "statusAt" | "progress" | "progressOn" | "progressFrom" | "progressFromOn"> {
  return {
    statusText: f.statusText,
    statusAt: f.statusAt,
    progress: f.progress,
    progressOn: f.progressOn,
    progressFrom: f.progressFrom,
    progressFromOn: f.progressFromOn,
  };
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

/** Filtros activos que importan al crear (un subconjunto de `Filtros`). */
export interface FiltrosActivos {
  etiquetas: string[];
  /** 'plan' | 'late' | 'today' | 'week' | 'none' */
  fechas: string[];
  clientes?: string[];
}

/**
 * Una ficha nueva hereda los filtros activos cuando son únicos (una etiqueta, una prioridad,
 * fecha de hoy), para que no desaparezca al crearse.
 */
export function valoresPorFiltro(
  filtros: FiltrosActivos,
  hoy: string,
): { tagId: string | null; clientId: string | null; dueOn: string | null } {
  const f = filtros.fechas;
  return {
    tagId: filtros.etiquetas.length === 1 ? filtros.etiquetas[0] : null,
    clientId: filtros.clientes?.length === 1 ? filtros.clientes[0] : null,
    dueOn: f.length && !f.includes("none") && (f.includes("today") || f.includes("week")) ? hoy : null,
  };
}

// ── Último estatus (sección 6) ──

/** Una línea nueva del historial, sin id (lo pone quien la guarda). */
export type LineaHistorial = Omit<EntradaHistorial, "id">;

export interface CambioConHistorial {
  ficha: Ficha;
  /** Lo que se agrega al historial; nulo si el cambio no deja línea (quitar el avance). */
  linea: LineaHistorial | null;
}

/**
 * Reemplaza el estatus. Se limpian los espacios repetidos; vacío o igual al actual no cambia
 * nada (no se puede dejar en blanco, solo reemplazar). Cada estatus nuevo va al historial con
 * su hora y la columna donde estaba la ficha.
 */
export function cambiarEstatus(ficha: Ficha, texto: string, reloj: Reloj): CambioConHistorial | null {
  const limpio = limpiarTitulo(texto);
  if (!limpio || limpio === ficha.statusText) return null;
  return {
    ficha: { ...ficha, statusText: limpio, statusAt: reloj.ahora },
    linea: { kind: "status", text: limpio, progress: null, col: ficha.col, at: reloj.ahora },
  };
}

// ── Avance (sección 7) ──

/** Al soltar, el avance se acomoda al múltiplo de 5 más cercano, de 0 a 100. */
export function acomodarAvance(valor: number): number {
  if (!Number.isFinite(valor)) return 0;
  return Math.min(100, Math.max(0, Math.round(valor / 5) * 5));
}

/**
 * Subir el avance cuenta como haber trabajado el pendiente ese día; bajarlo no. Agregar la
 * barra en 0% tampoco: cuenta solo si el porcentaje sube de verdad (decisión 82).
 */
export function subioElAvance(antes: number | null, despues: number | null): boolean {
  return despues !== null && despues > (antes ?? 0);
}

export interface CambioDeAvance extends CambioConHistorial {
  /** Subió: cuenta como avanzado hoy. */
  subio: boolean;
  /** Llegó a 100% fuera de Hecho: la ficha pasa a Hecho. */
  aHecho: boolean;
}

/**
 * Pone, cambia o quita (nulo) el avance. Se guarda siempre en múltiplos de 5. Si sube,
 * `progressOn` es hoy; si baja, se queda como estaba; al quitarlo se borra. Cada cambio queda en
 * el historial («Avance 55%»), menos quitarlo.
 */
export function cambiarAvance(ficha: Ficha, valor: number | null, reloj: Reloj): CambioDeAvance | null {
  const nuevo = valor === null ? null : acomodarAvance(valor);
  if (nuevo === ficha.progress) return null;
  const subio = subioElAvance(ficha.progress, nuevo);
  const progressOn = nuevo === null ? null : subio ? reloj.hoy : ficha.progressOn;
  // El primer cambio del día guarda dónde estaba (paquete 1, punto 9): de ahí sale la marca.
  const progressFrom = ficha.progressFromOn === reloj.hoy ? ficha.progressFrom : (ficha.progress ?? 0);
  return {
    ficha: { ...ficha, progress: nuevo, progressOn, progressFrom, progressFromOn: reloj.hoy },
    linea:
      nuevo === null ? null : { kind: "progress", text: `Avance ${nuevo}%`, progress: nuevo, col: ficha.col, at: reloj.ahora },
    subio,
    aHecho: nuevo === 100 && ficha.col !== "done",
  };
}

/**
 * Dónde empezó hoy el avance, para la marca fina de la barra (paquete 1, punto 9): solo si el
 * punto de partida es de hoy, es mayor que 0 y quedó por debajo del avance actual.
 */
export function partidaDeHoy(
  f: { progress: number | null; progressFrom: number | null; progressFromOn: string | null },
  hoy: string,
): number | null {
  if (f.progress === null || f.progressFrom === null || f.progressFromOn !== hoy) return null;
  return f.progressFrom > 0 && f.progressFrom < f.progress ? f.progressFrom : null;
}

/** Lo que dice la barra de avance: «Avance 80%, hoy empezaste en 40%» y «Hoy: de 40% a 80%». */
export function textosDeAvance(avance: number, partida: number | null): { nombre: string; pista: string | undefined } {
  return partida === null
    ? { nombre: `Avance ${avance}%`, pista: undefined }
    : { nombre: `Avance ${avance}%, hoy empezaste en ${partida}%`, pista: `Hoy: de ${partida}% a ${avance}%` };
}

/** El avance que marca el cursor o el dedo sobre la barra: de 0 a 100, en saltos de 5. */
export function avanceEnBarra(x: number, izquierda: number, ancho: number): number {
  if (!(ancho > 0)) return 0;
  return Math.max(0, Math.min(100, Math.round(((x - izquierda) / ancho) * 20) * 5));
}

/** «Avanzó hoy»: tiene avance y subió hoy (docs/05). */
export function avanzoHoy(ficha: Ficha, hoy: string): boolean {
  return ficha.progress !== null && ficha.progressOn === hoy;
}

// ── Búsqueda y filtros (sección 14) ──

/** Sin acentos y en minúsculas, para buscar. */
export function plegar(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export interface ContextoFiltros {
  /** «Hoy» del usuario. */
  hoy: string;
  /** Nombre de una etiqueta por id. */
  etiqueta: (id: string) => string;
  /** Nombre de un cliente por id. */
  cliente?: (id: string) => string;
  /** Nombre de una persona por id. */
  persona: (id: string) => string;
  /** ¿Está en el plan de hoy? (Fase 6) */
  enPlan?: (id: string) => boolean;
}

/** Cuántos valores hay elegidos en los grupos (sin contar la búsqueda). */
export function valoresElegidos(f: Filtros): number {
  return f.enviadoPor.length + f.fechas.length + f.etiquetas.length + f.clientes.length;
}

export function hayFiltros(f: Filtros): boolean {
  return Boolean(f.texto.trim()) || valoresElegidos(f) > 0;
}

export function coincideFecha(ficha: Ficha, clave: FiltroFecha, ctx: ContextoFiltros): boolean {
  if (clave === "plan") return ctx.enPlan?.(ficha.id) ?? false;
  if (clave === "none") return !ficha.dueOn;
  if (!ficha.dueOn) return false;
  const dias = diasEntre(ctx.hoy, ficha.dueOn);
  if (clave === "late") return dias < 0 && ficha.col !== "done";
  if (clave === "today") return dias === 0;
  return dias >= 0 && dias <= 7;
}

/**
 * ¿La ficha pasa los filtros? Varios valores en un grupo: cualquiera de ellos. Entre grupos:
 * todos. La búsqueda va por título, notas, etiqueta y nombre del remitente, sin acentos ni
 * mayúsculas.
 */
export function coincide(ficha: Ficha, f: Filtros, ctx: ContextoFiltros): boolean {
  if (f.enviadoPor.length && !f.enviadoPor.includes(ficha.sentBy ?? PROPIOS)) return false;
  if (f.etiquetas.length && !(ficha.tagId && f.etiquetas.includes(ficha.tagId))) return false;
  if (f.clientes.length && !(ficha.clientId && f.clientes.includes(ficha.clientId))) return false;
  if (f.fechas.length && !f.fechas.some((k) => coincideFecha(ficha, k, ctx))) return false;
  const q = plegar(f.texto.trim());
  if (q) {
    const donde = [
      ficha.title,
      ficha.notes,
      ficha.tagId ? ctx.etiqueta(ficha.tagId) : "",
      ficha.clientId ? (ctx.cliente?.(ficha.clientId) ?? "") : "",
      ficha.sentBy ? ctx.persona(ficha.sentBy) : "",
    ].join(" ");
    if (!plegar(donde).includes(q)) return false;
  }
  return true;
}

/** Cuántas fichas quedan con los filtros, de cuántas hay. */
export function contarVisibles(fichas: readonly Ficha[], f: Filtros, ctx: ContextoFiltros): { visibles: number; total: number } {
  const total = fichas.length;
  if (!hayFiltros(f)) return { visibles: total, total };
  return { visibles: fichas.filter((x) => coincide(x, f, ctx)).length, total };
}
