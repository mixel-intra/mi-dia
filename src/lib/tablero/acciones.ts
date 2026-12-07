"use server";

// Acciones de servidor del tablero: la entrada de la página. Toman la sesión de la cookie de
// quien entra (crearClienteServidor) y llaman al núcleo (nucleo.ts), que es lo único que escribe
// fichas en la base; las políticas RLS deciden qué puede leer y cambiar cada quien. El conector
// de Claude (src/lib/mcp) llama al mismo núcleo con el token de quien conectó.

import { crearClienteServidor } from "@/lib/supabase/server";
import type { Perfil } from "./configuracion";
import * as nucleo from "./nucleo";
import type { Repeticion } from "./repetir";
import type { Reacomodo } from "./repositorio";
import type { CambiosFicha, Cliente, ColumnaId, EntradaHistorial, Etiqueta, Ficha, Vista } from "./tipos";

async function sesion(): Promise<nucleo.Sesion> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (typeof uid !== "string") throw new Error("Sin sesión");
  return { supabase, uid };
}

/** Todas las fichas del tablero de quien entra. */
export async function cargarTablero(): Promise<Ficha[]> {
  return nucleo.cargarTablero(await sesion());
}

/** Crea una ficha en el tablero de quien entra (arriba de su columna; nunca en Recibidos). */
export async function crearFicha(entrada: Ficha): Promise<Ficha[]> {
  return nucleo.crearFicha(await sesion(), entrada);
}

/** Mueve una ficha a una columna y posición (las fechas las pone el servidor). */
export async function moverFicha(
  idFicha: string,
  colDestino: ColumnaId,
  posicion: number,
  reacomodo: Reacomodo[],
): Promise<Ficha[]> {
  return nucleo.moverFicha(await sesion(), idFicha, colDestino, posicion, reacomodo);
}

/** Título, notas, mi etiqueta o fecha. */
export async function editarFicha(idFicha: string, cambiosPedidos: CambiosFicha): Promise<Ficha[]> {
  return nucleo.editarFicha(await sesion(), idFicha, cambiosPedidos);
}

export async function eliminarFicha(idFicha: string): Promise<void> {
  return nucleo.eliminarFicha(await sesion(), idFicha);
}

/** Último estatus (docs/02, sección 6). */
export async function cambiarEstatusFicha(idFicha: string, texto: string): Promise<Ficha[]> {
  return nucleo.cambiarEstatusFicha(await sesion(), idFicha, texto);
}

/** Avance (docs/02, sección 7). */
export async function cambiarAvanceFicha(idFicha: string, valor: number | null): Promise<Ficha[]> {
  return nucleo.cambiarAvanceFicha(await sesion(), idFicha, valor);
}

/** El historial de estatus y avance de una ficha propia, del más viejo al más nuevo. */
export async function historialDe(idFicha: string): Promise<EntradaHistorial[]> {
  return nucleo.historialDe(await sesion(), idFicha);
}

/** Vista expandida o compacta (docs/02, sección 15). */
export async function cambiarVista(valor: Vista): Promise<void> {
  return nucleo.cambiarVista(await sesion(), valor);
}

/** Deshacer: deja cada ficha exactamente como estaba y borra las que la operación creó. */
export async function restaurarFichas(fichasPedidas: Ficha[], borrarPedidas: string[]): Promise<Ficha[]> {
  return nucleo.restaurarFichas(await sesion(), fichasPedidas, borrarPedidas);
}

/** Crea una etiqueta mía (paquete 1, punto 5). */
export async function crearEtiqueta(etiqueta: Etiqueta): Promise<Etiqueta> {
  return nucleo.crearEtiqueta(await sesion(), etiqueta);
}

/** Cambia nombre, color o icono de una etiqueta mía (paquete 1, punto 12). */
export async function editarEtiqueta(etiqueta: Etiqueta): Promise<Etiqueta> {
  return nucleo.editarEtiqueta(await sesion(), etiqueta);
}

export async function eliminarEtiqueta(idEtiqueta: string): Promise<void> {
  return nucleo.eliminarEtiqueta(await sesion(), idEtiqueta);
}

/** Agrega un cliente al catálogo del equipo (solo el administrador; decisión 188). */
export async function crearCliente(cliente: Cliente): Promise<Cliente> {
  return nucleo.crearCliente(await sesion(), cliente);
}

export async function editarCliente(cliente: Cliente): Promise<Cliente> {
  return nucleo.editarCliente(await sesion(), cliente);
}

export async function eliminarCliente(idCliente: string): Promise<void> {
  return nucleo.eliminarCliente(await sesion(), idCliente);
}

/** Guarda lo que venga de mi perfil: puesto, estado, foto o días de archivo. */
export async function guardarPerfil(cambios: Partial<Perfil>): Promise<void> {
  return nucleo.guardarPerfil(await sesion(), cambios);
}

/** Lo que tengo en el archivo (paquete 1, punto 13). */
export async function cargarArchivo(): Promise<Ficha[]> {
  return nucleo.cargarArchivo(await sesion());
}

/** Archiva lo hecho: «solas» (según mis días), «todo» (menos lo de hoy) o justo esos ids. */
export async function archivarHechas(que: "solas" | "todo" | string[]): Promise<string[]> {
  return nucleo.archivarHechas(await sesion(), que);
}

export async function desarchivar(ids: string[]): Promise<Ficha[]> {
  return nucleo.desarchivar(await sesion(), ids);
}

/** Deja de repetir una regla mía (la lista de Configuración). */
export async function dejarDeRepetir(idRegla: string): Promise<void> {
  return nucleo.dejarDeRepetir(await sesion(), idRegla);
}

/** Guarda o quita (nulo) la regla de repetición de una ficha (paquete 1, punto 6). */
export async function repetirFicha(idFicha: string, regla: Repeticion | null): Promise<void> {
  return nucleo.repetirFicha(await sesion(), idFicha, regla);
}

/** Crea las fichas de las reglas que tocan hoy; regresa las que nacieron y mis reglas al día. */
export async function crearRepetidas(): Promise<{ fichas: Ficha[]; repeticiones: Repeticion[] }> {
  const s = await sesion();
  const fichas = await nucleo.crearRepetidas(s);
  return { fichas, repeticiones: await nucleo.misRepeticiones(s) };
}
