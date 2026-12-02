// El repositorio de la base real: llama a las acciones de servidor (acciones.ts).
// Next ejecuta las acciones de un mismo navegador una por una, en orden.

import {
  cargarTablero,
  crearFicha,
  editarFicha,
  eliminarFicha,
  moverFicha,
  restaurarFichas,
} from "./acciones";
import type { RepositorioTablero } from "./repositorio";

export const repositorioServidor: RepositorioTablero = {
  cargar: () => cargarTablero(),
  crear: (ficha) => crearFicha(ficha),
  mover: (id, col, position, reacomodo) => moverFicha(id, col, position, reacomodo),
  editar: (id, cambios) => editarFicha(id, cambios),
  eliminar: (id) => eliminarFicha(id),
  restaurar: (fichas, borrar) => restaurarFichas(fichas, borrar),
};
