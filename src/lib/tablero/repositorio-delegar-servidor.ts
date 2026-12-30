// El repositorio de delegar con la base real: llama a las acciones de servidor (acciones-delegar.ts).

import {
  abrirRecibida,
  adjuntarAFicha,
  archivosDeFicha,
  archivosDeFichas,
  limpiarArchivos,
  prepararSubida,
  quitarArchivo,
  verLiga,
  cargarChat,
  cargarApartados,
  apartar,
  quitarApartado,
  cargarTemas,
  crearTema,
  renombrarTema,
  eliminarTema,
  ponerTema,
  palomearNota,
  notasAPendiente,
  eliminarNotas,
  cargarGente,
  ultimaVez,
  quienEsta,
  recibirNotificaciones,
  olvidarEquipo,
  miHorario,
  ponerHorario,
  cargarVistos,
  destacar,
  reaccionar,
  editarMensaje,
  eliminarMensaje,
  editarEnviada,
  escribirle,
  leerChat,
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

/** Directo a Storage, sin pasar por nuestro servidor. Con XMLHttpRequest: fetch no dice cuánto lleva. */
async function subir(archivo: Blob, tipo: string, alAvanzar?: (de0a1: number) => void): Promise<string> {
  const { ruta, url } = await prepararSubida();
  await new Promise<void>((bien, mal) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url);
    x.setRequestHeader("content-type", tipo);
    x.setRequestHeader("cache-control", "max-age=31536000");
    x.setRequestHeader("x-upsert", "false");
    x.upload.onprogress = (e) => e.lengthComputable && alAvanzar?.(e.loaded / e.total);
    x.onload = () => (x.status >= 200 && x.status < 300 ? bien() : mal(new Error(`No se pudo subir (${x.status})`)));
    x.onerror = x.onabort = () => mal(new Error("No se pudo subir"));
    x.send(archivo);
  });
  return ruta;
}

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
  chat: () => cargarChat(),
  apartados: () => cargarApartados(),
  apartar: (b) => apartar(b),
  quitarApartado: (id) => quitarApartado(id),
  temas: () => cargarTemas(),
  crearTema: (t) => crearTema(t),
  renombrarTema: (id, nombre) => renombrarTema(id, nombre),
  eliminarTema: (id) => eliminarTema(id),
  ponerTema: (ids, tema) => ponerTema(ids, tema),
  palomearNota: (id, renglones) => palomearNota(id, renglones),
  notasAPendiente: (ids, ficha) => notasAPendiente(ids, ficha),
  eliminarNotas: (ids) => eliminarNotas(ids),
  vistos: () => cargarVistos(),
  gente: () => cargarGente(),
  reaccionar: (id, r) => reaccionar(id, r),
  archivosDeFichas: (ids) => archivosDeFichas(ids),
  ultimaVez: (persona) => ultimaVez(persona),
  quienEsta: (aqui) => quienEsta(aqui),
  recibirNotificaciones: (equipo) => recibirNotificaciones(equipo),
  olvidarEquipo: (endpoint) => olvidarEquipo(endpoint),
  miHorario: () => miHorario(),
  ponerHorario: (h) => ponerHorario(h),
  escribirle: (otro, m) => escribirle(otro, m),
  leerChat: (otro, ficha) => leerChat(otro, ficha),
  destacar: (id, si) => destacar(id, si),
  editarMensaje: (id, texto) => editarMensaje(id, texto),
  eliminarMensaje: (id) => eliminarMensaje(id),
  editarEnviada: (id, cambios) => editarEnviada(id, cambios),
  subir,
  verLiga: (url) => verLiga(url),
  archivosDeFicha: (id) => archivosDeFicha(id),
  adjuntar: (id, archivo) => adjuntarAFicha(id, archivo),
  quitarArchivo: (id) => quitarArchivo(id),
  limpiarArchivos: () => limpiarArchivos(),
  // En la base, mover la ficha ya lo da por visto (trigger avisar_por_ficha).
  alMover: async () => undefined,
});
