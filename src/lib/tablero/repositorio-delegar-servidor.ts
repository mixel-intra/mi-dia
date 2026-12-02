// El repositorio de delegar con la base real: llama a las acciones de servidor (acciones-delegar.ts).

import {
  abrirRecibida,
  cargarAvisos,
  marcarTodoVisto,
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
import { conVersion } from "./version";

export const repositorioDelegarServidor: RepositorioDelegar = conVersion({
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
  avisos: () => cargarAvisos(),
  marcarTodoVisto: () => marcarTodoVisto(),
  // En la base, mover la ficha ya lo da por visto (trigger avisar_por_ficha).
  alMover: async () => undefined,
});
