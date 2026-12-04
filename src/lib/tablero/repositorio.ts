// Dónde se guarda el tablero. La interfaz no sabe de Supabase: el tablero la usa igual con
// la base real (acciones de servidor) que en memoria (pruebas y la página /prueba).
// Cada operación regresa las fichas como quedaron guardadas.

import { cambiarAvance, cambiarEstatus, colocar, crear, estatusYAvance, type LineaHistorial } from "./reglas";
import { relojDe } from "./fechas";
import type { Repeticion } from "./repetir";
import type { CambiosFicha, ColumnaId, EntradaHistorial, Etiqueta, Ficha, Vista } from "./tipos";

export interface Reacomodo {
  id: string;
  position: number;
}

export interface RepositorioTablero {
  cargar(): Promise<Ficha[]>;
  crear(ficha: Ficha): Promise<Ficha[]>;
  mover(id: string, col: ColumnaId, position: number, reacomodo: Reacomodo[]): Promise<Ficha[]>;
  editar(id: string, cambios: CambiosFicha): Promise<Ficha[]>;
  eliminar(id: string): Promise<void>;
  /** Deshacer: deja estas fichas tal como vienen (menos estatus y avance) y borra las de `borrar`. */
  restaurar(fichas: Ficha[], borrar: string[]): Promise<Ficha[]>;
  /** Reemplaza el último estatus y lo agrega al historial. */
  estatus(id: string, texto: string): Promise<Ficha[]>;
  /** Pone, cambia o quita (nulo) el avance; múltiplo de 5. */
  avance(id: string, valor: number | null): Promise<Ficha[]>;
  /** El historial de estatus y avance de una ficha, del más viejo al más nuevo. */
  historial(id: string): Promise<EntradaHistorial[]>;
  /** Guarda la vista preferida (expandida o compacta). */
  vista(vista: Vista): Promise<void>;
  /** Crea una etiqueta mía (el id ya viene puesto, para pintarla antes de guardar). */
  crearEtiqueta(etiqueta: Etiqueta): Promise<void>;
  /** Guarda o quita (nulo) la regla de repetición de una ficha. */
  repetir(id: string, regla: Repeticion | null): Promise<void>;
  /** Al cambiar de día: crea las fichas de las reglas que tocan hoy. */
  crearRepetidas(): Promise<{ fichas: Ficha[]; repeticiones: Repeticion[] } | null>;
}

/**
 * En memoria, para pruebas y para /prueba. Aplica las mismas reglas que el servidor, con el
 * reloj del navegador. Nada sale de la página.
 */
export function repositorioEnMemoria(
  iniciales: readonly Ficha[],
  zona: string,
  historialInicial: Record<string, EntradaHistorial[]> = {},
): RepositorioTablero {
  const guardadas = new Map(iniciales.map((f) => [f.id, f]));
  const historiales = new Map(Object.entries(historialInicial).map(([id, h]) => [id, [...h]]));
  let siguiente = 0;
  const copia = (f: Ficha) => ({ ...f });
  const buscar = (id: string) => {
    const f = guardadas.get(id);
    if (!f) throw new Error("No existe esa ficha");
    return f;
  };
  const anotar = (id: string, linea: LineaHistorial | null) => {
    if (!linea) return;
    const lista = historiales.get(id) ?? [];
    lista.push({ id: `historial-${++siguiente}`, ...linea });
    historiales.set(id, lista);
  };
  return {
    async cargar() {
      return [...guardadas.values()].map(copia);
    },
    async crear(ficha) {
      const r = crear([], { ...ficha }, relojDe(zona));
      if (!r) throw new Error("No se pudo crear");
      const nueva = { ...r.despues[0], position: ficha.position };
      guardadas.set(nueva.id, nueva);
      return [copia(nueva)];
    },
    async mover(id, col, position, reacomodo) {
      const ficha = buscar(id);
      if (col === "inbox" && ficha.col !== "inbox") throw new Error("Recibidos solo recibe por envío");
      const movida = colocar(ficha, col, position, relojDe(zona));
      guardadas.set(id, movida);
      const otras = reacomodo.map((r) => {
        const f = { ...buscar(r.id), position: r.position };
        guardadas.set(f.id, f);
        return f;
      });
      return [movida, ...otras].map(copia);
    },
    async editar(id, cambios) {
      const f = { ...buscar(id), ...cambios } as Ficha;
      guardadas.set(id, f);
      return [copia(f)];
    },
    async eliminar(id) {
      guardadas.delete(id);
      historiales.delete(id);
    },
    async restaurar(fichas, borrar) {
      for (const id of borrar) {
        guardadas.delete(id);
        historiales.delete(id);
      }
      const restauradas = fichas.map((f) => {
        const actual = guardadas.get(f.id);
        const r = actual ? { ...f, ...estatusYAvance(actual) } : { ...f };
        guardadas.set(f.id, r);
        return r;
      });
      return restauradas.map(copia);
    },
    async estatus(id, texto) {
      const ficha = buscar(id);
      const c = cambiarEstatus(ficha, texto, relojDe(zona));
      if (!c) return [copia(ficha)];
      guardadas.set(id, c.ficha);
      anotar(id, c.linea);
      return [copia(c.ficha)];
    },
    async avance(id, valor) {
      const ficha = buscar(id);
      const c = cambiarAvance(ficha, valor, relojDe(zona));
      if (!c) return [copia(ficha)];
      guardadas.set(id, c.ficha);
      anotar(id, c.linea);
      return [copia(c.ficha)];
    },
    async historial(id) {
      return (historiales.get(id) ?? []).map((h) => ({ ...h }));
    },
    async vista() {
      // En memoria la vista vive en la pantalla.
    },
    async crearEtiqueta() {
      // En memoria las etiquetas viven en la pantalla.
    },
    async repetir(id, regla) {
      // En memoria las reglas viven en la pantalla; aquí, de cuál es cada ficha.
      // Una ficha que ya se envió no está aquí: su regla sigue en la pantalla.
      const ficha = guardadas.get(id);
      if (!ficha) return;
      const actual = ficha.recId;
      if (regla) guardadas.set(id, { ...ficha, recId: regla.id });
      else for (const f of guardadas.values()) if (actual && f.recId === actual) guardadas.set(f.id, { ...f, recId: null });
    },
    async crearRepetidas() {
      // En memoria no hay quien las cree: nulo = sin cambios.
      return null;
    },
  };
}
