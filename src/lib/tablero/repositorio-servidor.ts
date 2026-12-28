// El repositorio de la base real: llama a las acciones de servidor (acciones.ts).
// Next ejecuta las acciones de un mismo navegador una por una, en orden.

import {
  cambiarAvanceFicha,
  cambiarEstatusFicha,
  hacerFicha,
  archivarHechas,
  cambiarVista,
  cargarArchivo,
  dejarDeRepetir,
  desarchivar,
  editarEtiqueta,
  eliminarEtiqueta,
  guardarPerfil,
  cargarTablero,
  crearRepetidas,
  crearEtiqueta,
  crearFicha,
  editarFicha,
  eliminarFicha,
  historialDe,
  moverFicha,
  repetirFicha,
  restaurarFichas,
} from "./acciones";
import type { RepositorioTablero } from "./repositorio";
import { conVersion } from "./version";

// conVersion: si la página quedó de una versión anterior, el tablero lo sabe (decisión 116).
export const repositorioServidor: RepositorioTablero = conVersion({
  cargar: () => cargarTablero(),
  crear: (ficha) => crearFicha(ficha),
  mover: (id, col, position, reacomodo) => moverFicha(id, col, position, reacomodo),
  editar: (id, cambios) => editarFicha(id, cambios),
  eliminar: (id) => eliminarFicha(id),
  restaurar: (fichas, borrar) => restaurarFichas(fichas, borrar),
  estatus: (id, texto) => cambiarEstatusFicha(id, texto),
  hacer: (id, si) => hacerFicha(id, si),
  avance: (id, valor) => cambiarAvanceFicha(id, valor),
  historial: (id) => historialDe(id),
  vista: (vista) => cambiarVista(vista),
  crearEtiqueta: async (etiqueta) => {
    await crearEtiqueta(etiqueta);
  },
  editarEtiqueta: async (etiqueta) => {
    await editarEtiqueta(etiqueta);
  },
  eliminarEtiqueta: (id) => eliminarEtiqueta(id),
  perfil: (cambios) => guardarPerfil(cambios),
  archivo: () => cargarArchivo(),
  archivar: (que) => archivarHechas(que),
  desarchivar: (ids) => desarchivar(ids),
  dejarDeRepetir: (id) => dejarDeRepetir(id),
  repetir: (id, regla) => repetirFicha(id, regla),
  crearRepetidas: () => crearRepetidas(),
});
