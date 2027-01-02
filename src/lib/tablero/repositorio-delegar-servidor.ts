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
  cargarCopias,
  copiarFicha,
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
  misGrupos,
  misRobots,
  crearRobot,
  cambiarRobot,
  eliminarRobot,
  robotEnGrupo,
  crearGrupo,
  nombrarGrupo,
  ponerFotoDeGrupo,
  agregarAlGrupo,
  salirDelGrupo,
  escribirEnGrupo,
  leerGrupo,
  ponerLado,
  ocupados,
  ponerOcupado,
} from "./acciones-delegar";
import type { RepositorioDelegar, RepositorioGrupos, RepositorioRobots } from "./repositorio-delegar";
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

/** Con fetch y no con una acción: Next manda las acciones de una en una, y Google puede tardar. */
async function pedirAlCalendario<T>(metodo: string, cuerpo: object): Promise<T> {
  const r = await fetch("/api/calendario", { method: metodo, headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo), cache: "no-store" });
  // Con la sesión vencida, el proxy manda a la entrada: responde bien, pero con una página.
  if (!r.ok || r.redirected) throw new Error(`No se pudo leer el calendario (${r.status})`);
  return (r.status === 204 ? undefined : await r.json()) as T;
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
  agenda: (desde, hasta) => pedirAlCalendario("POST", { desde, hasta }),
  desconectarCalendario: (id) => pedirAlCalendario("DELETE", { id }),
  guardarEnCalendario: (id) => pedirAlCalendario("PATCH", { id }),
  temas: () => cargarTemas(),
  crearTema: (t) => crearTema(t),
  renombrarTema: (id, nombre) => renombrarTema(id, nombre),
  eliminarTema: (id) => eliminarTema(id),
  ponerTema: (ids, tema) => ponerTema(ids, tema),
  palomearNota: (id, renglones) => palomearNota(id, renglones),
  notasAPendiente: (ids, ficha) => notasAPendiente(ids, ficha),
  eliminarNotas: (ids) => eliminarNotas(ids),
  vistos: () => cargarVistos(),
  copias: () => cargarCopias(),
  copiar: (id, persona, si) => copiarFicha(id, persona, si),
  gente: () => cargarGente(),
  reaccionar: (id, r) => reaccionar(id, r),
  archivosDeFichas: (ids) => archivosDeFichas(ids),
  ultimaVez: (persona) => ultimaVez(persona),
  quienEsta: (aqui) => quienEsta(aqui),
  recibirNotificaciones: (equipo) => recibirNotificaciones(equipo),
  olvidarEquipo: (endpoint) => olvidarEquipo(endpoint),
  miHorario: () => miHorario(),
  ponerHorario: (h) => ponerHorario(h),
  grupos: conVersion({
    leer: () => misGrupos(),
    crear: (g) => crearGrupo(g),
    nombrar: (id, nombre) => nombrarGrupo(id, nombre),
    ponerFoto: (id, foto) => ponerFotoDeGrupo(id, foto),
    agregar: (id, personas) => agregarAlGrupo(id, personas),
    salir: (id) => salirDelGrupo(id),
    ponerLado: (l) => ponerLado(l),
    ocupados: () => ocupados(),
    ponerOcupado: (dia, ratos) => ponerOcupado(dia, ratos),
    escribir: (id, m) => escribirEnGrupo(id, m),
    leido: (id) => leerGrupo(id),
  } satisfies RepositorioGrupos),
  robots: conVersion({
    leer: () => misRobots(),
    crear: (r) => crearRobot(r),
    cambiar: (id, nombre, pinta) => cambiarRobot(id, nombre, pinta),
    eliminar: (id, si) => eliminarRobot(id, si),
    enGrupo: (id, grupo, si) => robotEnGrupo(id, grupo, si),
  } satisfies RepositorioRobots),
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
