"use server";

// Acciones de servidor para delegar (docs/02, secciones 3, 4 y 5): la entrada de la página.
// Toman la sesión de la cookie y llaman al núcleo (nucleo-delegar.ts), que comparte con el
// conector de Claude. Todo lo que llega del navegador se valida ahí.

import * as robots from "./nucleo-robots";
import type { Robot } from "./robots";
import { crearClienteServidor } from "@/lib/supabase/server";
import type { Aviso } from "./avisos";
import type { Bloque, RatoOcupado } from "./calendario";
import type { DatosDePersona, Movimiento, VistoHasta } from "./chats";
import type { CambiosEnviada, Conversacion, Enviado, Mensaje, MensajeNuevo, NotaDeVoz } from "./delegar";
import type { Horario } from "@/lib/notificaciones/horario";
import type { EquipoQueRecibe } from "@/lib/notificaciones/notificacion";
import type { Hilo } from "./hilos";
import type { Sesion } from "./nucleo";
import type { Grupo, Lado, Ocupado } from "./grupos";
import * as nucleo from "./nucleo-delegar";
import * as grupos from "./nucleo-grupos";
import { conNotificaciones } from "@/lib/notificaciones/mandar";
import { leerLiga, type LigaLeida } from "@/lib/enlaces/leer-liga";
import type { Archivo, ArchivoSubido } from "./adjuntos";
import * as adjuntos from "./nucleo-adjuntos";
import type { Tema } from "./tu-chat";
import type { ColumnaId, Ficha } from "./tipos";

async function sesion(): Promise<Sesion> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (typeof uid !== "string") throw new Error("Sin sesión");
  return { supabase, uid };
}

/** Manda una ficha propia al Recibidos de alguien del equipo. */
export async function enviarFicha(idFicha: string, idPara: string, vistoBueno = false): Promise<void> {
  return conNotificaciones(await sesion(), (s) => nucleo.enviarFicha(s, idFicha, idPara, vistoBueno));
}

export async function copiarFicha(idFicha: string, idPersona: string, si: boolean): Promise<void> {
  return conNotificaciones(await sesion(), (s) => nucleo.copiarFicha(s, idFicha, idPersona, si));
}

export async function cargarCopias(): Promise<Record<string, string[]>> {
  return nucleo.cargarCopias(await sesion());
}

/** «Sí, quedó» (paquete 1, punto 7). */
export async function darVistoBueno(idFicha: string): Promise<void> {
  return nucleo.darVistoBueno(await sesion(), idFicha);
}

/** «Regresarlo»: vuelve al Hoy de la otra persona con el comentario. */
export async function regresarFicha(idFicha: string, motivo: string): Promise<void> {
  return conNotificaciones(await sesion(), (s) => nucleo.regresarFicha(s, idFicha, motivo));
}

/** Eliminar algo que envié del tablero de la otra persona (paquete 1, punto 8). */
export async function eliminarEnviada(idFicha: string): Promise<void> {
  return nucleo.eliminarEnviada(await sesion(), idFicha);
}

/** Retirar mientras siga en Recibidos del otro: regresa a mi Por hacer. */
export async function retirarFicha(idFicha: string): Promise<Ficha[]> {
  return nucleo.retirarFicha(await sesion(), idFicha);
}

/** Lo que envié, con su estatus, avance, conversación y toques. */
export async function cargarEnviados(): Promise<Enviado[]> {
  return nucleo.cargarEnviados(await sesion());
}

/** Al abrir Enviados: lo que vi de cada fila (para marcar «Cambió» la próxima vez). */
export async function marcarEnviadosVistos(vistos: { id: string; col: ColumnaId }[]): Promise<void> {
  return nucleo.marcarEnviadosVistos(await sesion(), vistos);
}

/** Las conversaciones de las fichas que me enviaron (para «Urge» y el globo de mensajes). */
export async function cargarConversaciones(ids: string[]): Promise<Record<string, Conversacion>> {
  return nucleo.cargarConversaciones(await sesion(), ids);
}

export async function cargarConversacion(idFicha: string): Promise<Mensaje[]> {
  return nucleo.cargarConversacion(await sesion(), idFicha);
}

/** Escribir en la conversación de una ficha enviada (remitente o dueño). */
export async function comentar(idFicha: string, textoPedido: string): Promise<Mensaje> {
  return conNotificaciones(await sesion(), (s) => nucleo.comentar(s, idFicha, textoPedido));
}

/** Mandar una nota de voz (docs/02, sección 25). */
export async function mandarNotaDeVoz(idFicha: string, nota: NotaDeVoz): Promise<Mensaje> {
  return conNotificaciones(await sesion(), (s) => nucleo.mandarNotaDeVoz(s, idFicha, nota));
}

/** El audio de una nota de voz, para oírla. */
export async function audioDeNota(idComentario: string): Promise<{ mime: string; audio: string }> {
  return nucleo.audioDeNota(await sesion(), idComentario);
}

/** Abrir la conversación la marca como leída. */
export async function marcarLeida(idFicha: string): Promise<void> {
  return nucleo.marcarLeida(await sesion(), idFicha);
}

/** «Dar un toque: esto urge». La base rechaza un segundo el mismo día. */
export async function darToque(idFicha: string): Promise<void> {
  return conNotificaciones(await sesion(), (s) => nucleo.darToque(s, idFicha));
}

/** El dueño abre una ficha recibida: deja de ser nueva y el toque queda visto («Urge» sigue). */
export async function abrirRecibida(idFicha: string): Promise<void> {
  return nucleo.abrirRecibida(await sesion(), idFicha);
}

/** Mis avisos: los nuevos y los ya leídos (public.mis_avisos()). */
export async function cargarAvisos(): Promise<Aviso[]> {
  return nucleo.cargarAvisos(await sesion());
}

/** «Marcar todo como visto». */
export async function marcarTodoVisto(): Promise<void> {
  return nucleo.marcarTodoVisto(await sesion());
}

/** Mis conversaciones: las que me tocan y las que esperan a la otra persona (docs/02 §30). */
export async function cargarHilos(): Promise<Hilo[]> {
  return nucleo.cargarHilos(await sesion());
}

/** «No necesita respuesta». */
export async function despacharConversacion(idFicha: string): Promise<void> {
  return nucleo.despacharConversacion(await sesion(), idFicha);
}

/** Pedir el visto bueno de quien me envió algo que ya cerré. */
export async function pedirVistoBueno(idFicha: string, a?: string): Promise<void> {
  return conNotificaciones(await sesion(), (s) => nucleo.pedirVistoBueno(s, idFicha, a));
}

/** Todo mi chat, con todas las personas (docs/02, sección 35). */
export async function cargarChat(): Promise<Movimiento[]> {
  return nucleo.cargarChat(await sesion());
}

/** Escribirle a alguien del equipo, sobre una ficha o no. */
export async function escribirle(idOtro: string, mensaje: MensajeNuevo): Promise<{ id: string; at: string }> {
  return conNotificaciones(await sesion(), (s) => nucleo.escribirle(s, idOtro, mensaje));
}

/** Corregir o eliminar un mensaje mío (docs/02, sección 46). */
export async function editarMensaje(idMensaje: string, texto: string): Promise<void> {
  return nucleo.editarMensaje(await sesion(), idMensaje, texto);
}

export async function eliminarMensaje(idMensaje: string): Promise<void> {
  return nucleo.eliminarMensaje(await sesion(), idMensaje);
}

// ── Apartar tiempo (docs/02, sección 54) ──

export async function cargarApartados(): Promise<Bloque[]> {
  return nucleo.cargarApartados(await sesion());
}

export async function apartar(b: Bloque): Promise<void> {
  return nucleo.apartar(await sesion(), b);
}

export async function quitarApartado(idFicha: string): Promise<void> {
  return nucleo.quitarApartado(await sesion(), idFicha);
}

// ── Tu chat (docs/02, sección 53) ──

export async function cargarTemas(): Promise<Tema[]> {
  return nucleo.cargarTemas(await sesion());
}

export async function crearTema(t: Tema): Promise<void> {
  return nucleo.crearTema(await sesion(), t);
}

export async function renombrarTema(id: string, nombre: string): Promise<void> {
  return nucleo.renombrarTema(await sesion(), id, nombre);
}

export async function eliminarTema(id: string): Promise<void> {
  return nucleo.eliminarTema(await sesion(), id);
}

export async function ponerTema(ids: string[], tema: string | null): Promise<void> {
  return nucleo.ponerTema(await sesion(), ids, tema);
}

export async function palomearNota(id: string, renglones: number[]): Promise<void> {
  return nucleo.palomearNota(await sesion(), id, renglones);
}

export async function notasAPendiente(ids: string[], idFicha: string): Promise<void> {
  return nucleo.notasAPendiente(await sesion(), ids, idFicha);
}

export async function eliminarNotas(ids: string[]): Promise<void> {
  return nucleo.eliminarNotas(await sesion(), ids);
}

/** Leí el chat con alguien, o solo lo de una ficha. */
export async function cargarVistos(): Promise<VistoHasta[]> {
  return nucleo.cargarVistos(await sesion());
}

export async function reaccionar(idMensaje: string, r: string | null): Promise<void> {
  return nucleo.reaccionar(await sesion(), idMensaje, r);
}

export async function ultimaVez(persona: string): Promise<string | null> {
  return nucleo.ultimaVez(await sesion(), persona);
}

export async function quienEsta(aqui: boolean): Promise<string[]> {
  return nucleo.quienEsta(await sesion(), aqui);
}

/** Este equipo quiere notificaciones (docs/02, sección 42). */
export async function recibirNotificaciones(equipo: EquipoQueRecibe): Promise<void> {
  return nucleo.recibirNotificaciones(await sesion(), equipo);
}

export async function olvidarEquipo(endpoint: string): Promise<void> {
  return nucleo.olvidarEquipo(await sesion(), endpoint);
}

export async function miHorario(): Promise<Horario | null> {
  return nucleo.miHorario(await sesion());
}

export async function ponerHorario(horario: Horario | null): Promise<void> {
  return nucleo.ponerHorario(await sesion(), horario);
}

export async function cargarGente(): Promise<Record<string, DatosDePersona>> {
  return nucleo.cargarGente(await sesion());
}

export async function leerChat(idOtro: string, idFicha?: string | null): Promise<void> {
  return nucleo.leerChat(await sesion(), idOtro, idFicha);
}

/** Destacar un mensaje, o quitarlo. */
export async function destacar(idMensaje: string, si: boolean): Promise<void> {
  return nucleo.destacar(await sesion(), idMensaje, si);
}

/** Corregir algo que envié. */
export async function editarEnviada(idFicha: string, cambios: CambiosEnviada): Promise<void> {
  return nucleo.editarEnviada(await sesion(), idFicha, cambios);
}

// ── Adjuntos y ligas (docs/02, sección 38) ──

/** Un lugar en Storage para subir un archivo. */
export async function prepararSubida(): Promise<{ ruta: string; url: string }> {
  return adjuntos.prepararSubida(await sesion());
}

export async function archivosDeFicha(idFicha: string): Promise<Archivo[]> {
  return adjuntos.archivosDeFicha(await sesion(), idFicha);
}

export async function archivosDeFichas(ids: string[]): Promise<Archivo[]> {
  return adjuntos.archivosDeFichas(await sesion(), ids);
}

export async function adjuntarAFicha(idFicha: string, archivo: ArchivoSubido): Promise<Archivo> {
  return adjuntos.adjuntarAFicha(await sesion(), idFicha, archivo);
}

export async function quitarArchivo(idArchivo: string): Promise<void> {
  return adjuntos.quitarArchivo(await sesion(), idArchivo);
}

/** Borra lo que subí y ya nadie usa. */
export async function limpiarArchivos(): Promise<void> {
  return adjuntos.limpiarArchivos(await sesion());
}

/** Qué dice una liga de sí misma. En desarrollo también sin sesión, para /prueba. */
export async function verLiga(url: string): Promise<LigaLeida | null> {
  if (process.env.NODE_ENV === "production") await sesion();
  return typeof url === "string" ? leerLiga(url) : null;
}

// ── Grupos (docs/02, sección 57) ──

export async function misGrupos(): Promise<{ grupos: Grupo[]; lado: Lado }> {
  return grupos.misGrupos(await sesion());
}

export async function crearGrupo(g: Grupo): Promise<void> {
  return grupos.crearGrupo(await sesion(), g);
}

export async function nombrarGrupo(id: string, nombre: string): Promise<void> {
  return grupos.nombrarGrupo(await sesion(), id, nombre);
}

export async function ponerFotoDeGrupo(id: string, foto: string | null): Promise<void> {
  return grupos.ponerFotoDeGrupo(await sesion(), id, foto);
}

export async function agregarAlGrupo(id: string, personas: string[]): Promise<void> {
  return grupos.agregarAlGrupo(await sesion(), id, personas);
}

export async function salirDelGrupo(id: string): Promise<void> {
  return grupos.salirDelGrupo(await sesion(), id);
}

export async function escribirEnGrupo(id: string, m: MensajeNuevo): Promise<{ id: string; at: string }> {
  return conNotificaciones(await sesion(), (s) => grupos.escribirEnGrupo(s, id, m));
}

export async function leerGrupo(id: string): Promise<void> {
  return grupos.leerGrupo(await sesion(), id);
}

/** Qué chats van arriba, cuáles no suenan y hasta cuándo no me molestan. */
export async function ponerLado(l: Lado): Promise<void> {
  return grupos.ponerLado(await sesion(), l);
}

export async function ocupados(): Promise<Record<string, Ocupado>> {
  return grupos.ocupados(await sesion());
}

export async function ponerOcupado(dia: string, ratos: RatoOcupado[]): Promise<void> {
  return grupos.ponerOcupado(await sesion(), dia, ratos);
}

// ── Robots (docs/02, sección 61) ──

export async function misRobots(): Promise<{ puedo: boolean; robots: Robot[] }> {
  return robots.misRobots(await sesion());
}

export async function crearRobot(r: Robot): Promise<void> {
  return robots.crearRobot(await sesion(), r);
}

export async function cambiarRobot(id: string, nombre: string, pinta: string): Promise<void> {
  return robots.cambiarRobot(await sesion(), id, nombre, pinta);
}

export async function eliminarRobot(id: string, si: boolean): Promise<void> {
  return robots.eliminarRobot(await sesion(), id, si);
}

export async function robotEnGrupo(id: string, grupo: string, si: boolean): Promise<void> {
  return robots.robotEnGrupo(await sesion(), id, grupo, si);
}
