// El repositorio de delegar con la base real: llama a las acciones de servidor (acciones-delegar.ts).

import {
  abrirRecibida,
  cargarHilos,
  despacharConversacion,
  pedirVistoBueno,
  darVistoBueno,
  eliminarEnviada,
  regresarFicha,
  cargarAvisos,
  marcarTodoVisto,
  cargarConversacion,
  cargarConversaciones,
  cargarEnviados,
  audioDeNota,
  comentar,
  mandarNotaDeVoz,
  darToque,
  enviarFicha,
  marcarEnviadosVistos,
  marcarLeida,
  retirarFicha,
} from "./acciones-delegar";
import type { RepositorioDelegar } from "./repositorio-delegar";
import { conVersion } from "./version";

export const repositorioDelegarServidor: RepositorioDelegar = conVersion({
  enviar: (ficha, para, vistoBueno) => enviarFicha(ficha.id, para, vistoBueno === true),
  vistoBueno: (id) => darVistoBueno(id),
  regresar: (id, motivo) => regresarFicha(id, motivo),
  eliminarEnviada: (id) => eliminarEnviada(id),
  retirar: (id) => retirarFicha(id),
  enviados: () => cargarEnviados(),
  marcarVistos: (vistos) => marcarEnviadosVistos(vistos),
  conversaciones: (ids) => cargarConversaciones(ids),
  conversacion: (id) => cargarConversacion(id),
  comentar: (id, texto) => comentar(id, texto),
  mandarVoz: (id, nota) => mandarNotaDeVoz(id, nota),
  audioDeVoz: (idMensaje) => audioDeNota(idMensaje),
  leer: (id) => marcarLeida(id),
  toque: (id) => darToque(id),
  abrir: (id) => abrirRecibida(id),
  avisos: () => cargarAvisos(),
  marcarTodoVisto: () => marcarTodoVisto(),
  hilos: () => cargarHilos(),
  despachar: (id) => despacharConversacion(id),
  pedirOk: (id, a) => pedirVistoBueno(id, a),
  // En la base, mover la ficha ya lo da por visto (trigger avisar_por_ficha).
  alMover: async () => undefined,
});
