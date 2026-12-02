// Dónde se guarda el tablero. La interfaz no sabe de Supabase: el tablero la usa igual con
// la base real (acciones de servidor) que en memoria (pruebas y la página /prueba).
// Cada operación regresa las fichas como quedaron guardadas.

import { colocar, crear } from "./reglas";
import { relojDe } from "./fechas";
import type { CambiosFicha, ColumnaId, Ficha } from "./tipos";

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
  /** Deshacer: deja estas fichas tal como vienen y borra las de `borrar`. */
  restaurar(fichas: Ficha[], borrar: string[]): Promise<Ficha[]>;
}

/**
 * En memoria, para pruebas y para /prueba. Aplica las mismas reglas que el servidor, con el
 * reloj del navegador. Nada sale de la página.
 */
export function repositorioEnMemoria(iniciales: readonly Ficha[], zona: string): RepositorioTablero {
  const guardadas = new Map(iniciales.map((f) => [f.id, f]));
  const copia = (f: Ficha) => ({ ...f });
  const buscar = (id: string) => {
    const f = guardadas.get(id);
    if (!f) throw new Error("No existe esa ficha");
    return f;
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
    },
    async restaurar(fichas, borrar) {
      for (const id of borrar) guardadas.delete(id);
      for (const f of fichas) guardadas.set(f.id, copia(f));
      return fichas.map(copia);
    },
  };
}
