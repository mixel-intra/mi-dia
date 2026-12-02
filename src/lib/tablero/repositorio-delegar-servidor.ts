// El repositorio de delegar con la base real: llama a las acciones de servidor (acciones-delegar.ts).

import {
  abrirRecibida,
  cargarConversacion,
  cargarConversaciones,
  cargarEnviados,
  comentar,
  darToque,
  enviarFicha,
  marcarEnviadosVistos,
  marcarLeida,
  retirarFicha,
} from "./acciones-delegar";
import type { RepositorioDelegar } from "./repositorio-delegar";

export const repositorioDelegarServidor: RepositorioDelegar = {
  enviar: (ficha, para) => enviarFicha(ficha.id, para),
  retirar: (id) => retirarFicha(id),
  enviados: () => cargarEnviados(),
  marcarVistos: (vistos) => marcarEnviadosVistos(vistos),
  conversaciones: (ids) => cargarConversaciones(ids),
  conversacion: (id) => cargarConversacion(id),
  comentar: (id, texto) => comentar(id, texto),
  leer: (id) => marcarLeida(id),
  toque: (id) => darToque(id),
  abrir: (id) => abrirRecibida(id),
};
