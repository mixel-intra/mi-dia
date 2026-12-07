// Dónde se guarda el tablero. La interfaz no sabe de Supabase: el tablero la usa igual con
// la base real (acciones de servidor) que en memoria (pruebas y la página /prueba).
// Cada operación regresa las fichas como quedaron guardadas.

import { porArchivarAMano, porArchivarSolas, type Perfil } from "./configuracion";
import { cambiarAvance, cambiarEstatus, colocar, crear, estatusYAvance, type LineaHistorial } from "./reglas";
import { relojDe } from "./fechas";
import type { Repeticion } from "./repetir";
import type { CambiosFicha, Cliente, ColumnaId, EntradaHistorial, Etiqueta, Ficha, Vista } from "./tipos";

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
  /** Cambia nombre, color o icono de una etiqueta mía (paquete 1, punto 12). */
  editarEtiqueta(etiqueta: Etiqueta): Promise<void>;
  /** Elimina una etiqueta mía; las fichas que la traían se quedan sin etiqueta. */
  eliminarEtiqueta(id: string): Promise<void>;
  /** Agrega un cliente al catálogo del equipo (solo el administrador). */
  crearCliente(cliente: Cliente): Promise<void>;
  /** Cambia el nombre de un cliente. */
  editarCliente(cliente: Cliente): Promise<void>;
  /** Borra un cliente; sus fichas se quedan sin cliente. */
  eliminarCliente(id: string): Promise<void>;
  /** Guarda lo que venga de mi perfil: puesto, estado, foto o días de archivo. */
  perfil(cambios: Partial<Perfil>): Promise<void>;
  /** Lo que tengo en el archivo, lo último archivado primero (paquete 1, punto 13). */
  archivo(): Promise<Ficha[]>;
  /** Archiva lo hecho y regresa los ids: «solas» (según mis días), «todo» (menos lo de hoy) o esos ids. */
  archivar(que: "solas" | "todo" | string[]): Promise<string[]>;
  /** Regresa fichas del archivo a Hecho. */
  desarchivar(ids: string[]): Promise<Ficha[]>;
  /** Deja de repetir una regla mía: la regla se borra; las fichas se quedan. */
  dejarDeRepetir(idRegla: string): Promise<void>;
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
  archivoInicial: readonly Ficha[] = [],
): RepositorioTablero {
  const guardadas = new Map(iniciales.map((f) => [f.id, f]));
  // El archivo (paquete 1, punto 13): fichas hechas que ya no están en el tablero.
  let archivadas: Ficha[] = archivoInicial.map((f) => ({ ...f }));
  let diasDeArchivo = 7;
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
    async editarEtiqueta() {
      // En memoria las etiquetas viven en la pantalla.
    },
    async eliminarEtiqueta(id) {
      for (const f of guardadas.values()) if (f.tagId === id) guardadas.set(f.id, { ...f, tagId: null });
      archivadas = archivadas.map((f) => (f.tagId === id ? { ...f, tagId: null } : f));
    },
    async crearCliente() {
      // En memoria el catálogo vive en la pantalla.
    },
    async editarCliente() {
      // En memoria el catálogo vive en la pantalla.
    },
    async eliminarCliente(id) {
      for (const f of guardadas.values()) if (f.clientId === id) guardadas.set(f.id, { ...f, clientId: null });
      archivadas = archivadas.map((f) => (f.clientId === id ? { ...f, clientId: null } : f));
    },
    async perfil(cambios) {
      // En memoria el perfil vive en la pantalla; aquí, solo los días de archivo.
      if (cambios.archiveDays !== undefined) diasDeArchivo = cambios.archiveDays;
    },
    async archivo() {
      return archivadas.map(copia);
    },
    async archivar(que) {
      const { hoy } = relojDe(zona);
      const todas = [...guardadas.values()];
      const idas = Array.isArray(que)
        ? todas.filter((f) => f.col === "done" && que.includes(f.id))
        : que === "todo"
          ? porArchivarAMano(todas, hoy)
          : porArchivarSolas(todas, hoy, diasDeArchivo);
      for (const f of idas) guardadas.delete(f.id);
      archivadas = [...idas, ...archivadas];
      return idas.map((f) => f.id);
    },
    async desarchivar(ids) {
      const vuelven = archivadas.filter((f) => ids.includes(f.id));
      archivadas = archivadas.filter((f) => !ids.includes(f.id));
      for (const f of vuelven) guardadas.set(f.id, f);
      return vuelven.map(copia);
    },
    async dejarDeRepetir(idRegla) {
      for (const f of guardadas.values()) if (f.recId === idRegla) guardadas.set(f.id, { ...f, recId: null });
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
