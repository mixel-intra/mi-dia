import "server-only";

// El núcleo del tablero: lo único que lee y escribe fichas en la base. Lo usan las acciones de
// servidor de la página (acciones.ts, con la sesión de la cookie) y el conector de Claude
// (src/lib/mcp, con el token de quien conectó). Las dos entradas pasan su cliente de Supabase y
// el id de quien llama; las políticas RLS deciden qué puede leer y cambiar cada quien.
//
// - Las fechas que se guardan (since_on, done_on, done_at) salen de las mismas reglas que usa
//   el navegador, pero con el reloj del servidor y la zona del usuario (docs/05: «no confíes
//   en la fecha que mande el navegador»).
// - Todo lo que llega se valida antes de escribir (filas.ts).

import type { SupabaseClient } from "@supabase/supabase-js";
import { ZONA_DEL_EQUIPO } from "@/lib/tiempo/tiempo";
import { relojDe } from "./fechas";
import {
  CAMPOS_FICHA,
  CAMPOS_HISTORIAL,
  CAMPOS_REPETICION,
  filaAFicha,
  filaAHistorial,
  filaARepeticion,
  filaDeRepeticion,
  filaEditable,
  validarAvance,
  validarCambios,
  validarColumna,
  validarEstatus,
  validarCliente,
  validarEtiqueta,
  validarFicha,
  validarId,
  validarPerfil,
  validarPosicion,
  validarRepeticion,
  validarVista,
  type FilaHistorial,
  type FilaRepeticion,
  type FilaTarea,
} from "./filas";
import type { Perfil } from "./configuracion";
import { colocar, crear, limpiarTitulo } from "./reglas";
import { textoCreadaSola, toca, type Repeticion } from "./repetir";
import type { Reacomodo } from "./repositorio";
import type { CambiosFicha, Cliente, ColumnaId, EntradaHistorial, Etiqueta, Ficha, Reloj, Vista } from "./tipos";

export type Supabase = SupabaseClient;

/** Quién llama: su cliente de Supabase (con su sesión o su token) y su id. */
export interface Sesion {
  supabase: Supabase;
  uid: string;
}

/** El reloj del usuario: su zona (la suya o la del equipo, public.zona_horaria()) y la hora del servidor. */
export async function relojDelUsuario(supabase: Supabase): Promise<Reloj> {
  const { data } = await supabase.rpc("zona_horaria");
  return relojDe(typeof data === "string" && data ? data : ZONA_DEL_EQUIPO);
}

function revisar<T>(respuesta: { data: T | null; error: { message: string } | null }, que: string): T {
  if (respuesta.error || respuesta.data === null) {
    throw new Error(`No se pudo ${que}${respuesta.error ? `: ${respuesta.error.message}` : ""}`);
  }
  return respuesta.data;
}

// ── Mi etiqueta (paquete 1, punto 5): las etiquetas son de cada persona ──

/** Mis etiquetas, en el orden en que las creé. */
export async function misEtiquetas({ supabase }: Sesion): Promise<Etiqueta[]> {
  const filas = revisar(
    await supabase.from("labels").select("id,name,color,icon").order("created_at").order("id").returns<Etiqueta[]>(),
    "leer tus etiquetas",
  );
  return filas;
}

/** Crea una etiqueta mía. El id lo trae quien llama, para pintarla antes de guardar. */
export async function crearEtiqueta({ supabase, uid }: Sesion, entrada: Etiqueta): Promise<Etiqueta> {
  const etiqueta = validarEtiqueta(entrada);
  return revisar(
    await supabase
      .from("labels")
      .insert({ id: etiqueta.id, owner_id: uid, name: etiqueta.name, color: etiqueta.color, icon: etiqueta.icon ?? "" })
      .select("id,name,color,icon")
      .single<Etiqueta>(),
    "crear la etiqueta",
  );
}

/** Cambia el nombre, el color o el icono de una etiqueta mía (Configuración, punto 12). */
export async function editarEtiqueta({ supabase }: Sesion, entrada: Etiqueta): Promise<Etiqueta> {
  const etiqueta = validarEtiqueta(entrada);
  return revisar(
    await supabase
      .from("labels")
      .update({ name: etiqueta.name, color: etiqueta.color, icon: etiqueta.icon ?? "" })
      .eq("id", etiqueta.id)
      .select("id,name,color,icon")
      .single<Etiqueta>(),
    "guardar la etiqueta",
  );
}

/** Elimina una etiqueta mía; las fichas que la traían se quedan sin etiqueta. */
export async function eliminarEtiqueta({ supabase }: Sesion, idEtiqueta: string): Promise<void> {
  const { error } = await supabase.from("labels").delete().eq("id", validarId(idEtiqueta));
  if (error) throw new Error(`No se pudo eliminar la etiqueta: ${error.message}`);
}

// ── Clientes (decisión 188): el catálogo del equipo; solo el administrador lo cambia ──

/** Los clientes de mi equipo, por nombre. */
export async function clientes({ supabase }: Sesion): Promise<Cliente[]> {
  return revisar(await supabase.from("clients").select("id,name").order("name").returns<Cliente[]>(), "leer los clientes");
}

/** ¿Llevo el catálogo de clientes? */
export async function soyAdmin({ supabase, uid }: Sesion): Promise<boolean> {
  const fila = revisar(await supabase.from("users").select("is_admin").eq("id", uid).maybeSingle<{ is_admin: boolean }>(), "leer tu cuenta");
  return Boolean(fila?.is_admin);
}

/** Agrega un cliente al catálogo. La RLS solo deja al administrador. */
export async function crearCliente({ supabase }: Sesion, entrada: Cliente): Promise<Cliente> {
  const cliente = validarCliente(entrada);
  return revisar(await supabase.from("clients").insert({ id: cliente.id, name: cliente.name }).select("id,name").single<Cliente>(), "agregar el cliente");
}

/** Cambia el nombre de un cliente. */
export async function editarCliente({ supabase }: Sesion, entrada: Cliente): Promise<Cliente> {
  const cliente = validarCliente(entrada);
  return revisar(await supabase.from("clients").update({ name: cliente.name }).eq("id", cliente.id).select("id,name").single<Cliente>(), "guardar el cliente");
}

/** Borra un cliente; sus fichas se quedan sin cliente. */
export async function eliminarCliente({ supabase }: Sesion, idCliente: string): Promise<void> {
  const borrados = revisar(await supabase.from("clients").delete().eq("id", validarId(idCliente)).select("id").returns<{ id: string }[]>(), "eliminar el cliente");
  if (!borrados.length) throw new Error("No se pudo eliminar el cliente");
}

// ── Perfil (paquete 1, punto 12) ──

interface FilaPerfil {
  role: string | null;
  status: string | null;
  photo: string | null;
  archive_days: number | null;
}

export function filaAPerfil(f: FilaPerfil | null | undefined): Perfil {
  return { role: f?.role ?? "", status: f?.status ?? "", photo: f?.photo ?? null, archiveDays: f?.archive_days ?? 7 };
}

/** Mi puesto, estado, foto y días de archivo. */
export async function miPerfil({ supabase, uid }: Sesion): Promise<Perfil> {
  const fila = revisar(await supabase.from("users").select("role,status,photo,archive_days").eq("id", uid).maybeSingle<FilaPerfil>(), "leer tu perfil");
  return filaAPerfil(fila);
}

/** Guarda lo que venga de mi perfil (puesto, estado, foto, días de archivo). */
export async function guardarPerfil({ supabase, uid }: Sesion, entrada: Partial<Perfil>): Promise<void> {
  const c = validarPerfil(entrada);
  const fila: Record<string, unknown> = {};
  if (c.role !== undefined) fila.role = c.role;
  if (c.status !== undefined) fila.status = c.status;
  if (c.photo !== undefined) fila.photo = c.photo;
  if (c.archiveDays !== undefined) fila.archive_days = c.archiveDays;
  if (!Object.keys(fila).length) return;
  const { error } = await supabase.from("users").update(fila).eq("id", uid);
  if (error) throw new Error(`No se pudo guardar tu perfil: ${error.message}`);
}

// ── Archivo (paquete 1, punto 13) ──

/** Lo que tengo en el archivo, lo último que se archivó primero (300 a lo mucho). */
export async function cargarArchivo({ supabase, uid }: Sesion): Promise<Ficha[]> {
  const filas = revisar(
    await supabase
      .from("tasks")
      .select(CAMPOS_FICHA)
      .eq("owner_id", uid)
      .not("archived_at", "is", null)
      .order("archived_at", { ascending: false })
      .limit(300)
      .returns<FilaTarea[]>(),
    "leer el archivo",
  );
  return filas.map(filaAFicha);
}

/**
 * Archiva lo hecho y regresa los ids. `"solas"`: lo que lleva los días de mi configuración
 * (al abrir la app). `"todo"`: todo menos lo cerrado hoy (a mano). Una lista: justo esas.
 * Las fechas las decide la base (public.hoy()).
 */
export async function archivarHechas({ supabase }: Sesion, que: "solas" | "todo" | string[]): Promise<string[]> {
  const ids = Array.isArray(que) ? que.map(validarId) : null;
  if (ids && ids.length > 2000) throw new Error("Dato inválido");
  const { data, error } = await supabase.rpc("archivar_hechas", { p_todo: que === "todo", p_ids: ids });
  if (error) throw new Error(`No se pudo archivar: ${error.message}`);
  return ((data ?? []) as unknown[]).filter((x): x is string => typeof x === "string");
}

/** Regresa fichas mías del archivo a Hecho; las devuelve como quedaron. */
export async function desarchivar({ supabase }: Sesion, idsPedidos: string[]): Promise<Ficha[]> {
  if (!Array.isArray(idsPedidos) || idsPedidos.length > 2000) throw new Error("Dato inválido");
  const ids = idsPedidos.map(validarId);
  if (!ids.length) return [];
  const { error } = await supabase.rpc("desarchivar", { p_ids: ids });
  if (error) throw new Error(`No se pudo regresar del archivo: ${error.message}`);
  const filas = revisar(await supabase.from("tasks").select(CAMPOS_FICHA).in("id", ids).returns<FilaTarea[]>(), "leer las fichas");
  return filas.map(filaAFicha);
}

/** Pone, cambia o quita (nulo) mi etiqueta de una ficha. La de otra persona no se toca. */
async function ponerEtiqueta({ supabase, uid }: Sesion, idFicha: string, idEtiqueta: string | null): Promise<void> {
  const { error } = idEtiqueta
    ? await supabase.from("task_labels").upsert({ task_id: idFicha, user_id: uid, label_id: idEtiqueta }, { onConflict: "task_id,user_id" })
    : await supabase.from("task_labels").delete().eq("task_id", idFicha).eq("user_id", uid);
  if (error) throw new Error(`No se pudo guardar la etiqueta: ${error.message}`);
}

// ── Repetir (paquete 1, punto 6): las reglas son de cada persona ──

/** Mis reglas de repetición, en el orden en que las creé. */
export async function misRepeticiones({ supabase }: Sesion): Promise<Repeticion[]> {
  const filas = revisar(
    await supabase.from("recurrences").select(CAMPOS_REPETICION).order("created_at").order("id").returns<FilaRepeticion[]>(),
    "leer lo que se repite",
  );
  return filas.map(filaARepeticion);
}

/**
 * Guarda la regla de una ficha (la crea o la actualiza, con el título, las notas y la etiqueta
 * que trae) y liga la ficha a ella. Nulo = «No se repite»: borra la regla; las fichas se quedan.
 */
export async function repetirFicha({ supabase, uid }: Sesion, idFicha: string, entrada: Repeticion | null): Promise<void> {
  const id = validarId(idFicha);
  if (entrada === null) {
    const liga = revisar(
      await supabase.from("task_recurrences").select("recurrence_id").eq("task_id", id).eq("user_id", uid).returns<{ recurrence_id: string }[]>(),
      "leer la repetición",
    );
    if (!liga.length) return;
    const { error } = await supabase.from("recurrences").delete().eq("id", liga[0].recurrence_id);
    if (error) throw new Error(`No se pudo dejar de repetir: ${error.message}`);
    return;
  }
  const regla = validarRepeticion(entrada);
  const fila = filaDeRepeticion(regla);
  // Actualizar y, si no existía, crear: `last_on` nace en «hoy» (la de hoy ya es esta ficha).
  const cambiadas = revisar(await supabase.from("recurrences").update(fila).eq("id", regla.id).select("id").returns<{ id: string }[]>(), "guardar la repetición");
  if (!cambiadas.length) {
    const { error } = await supabase.from("recurrences").insert({ id: regla.id, owner_id: uid, ...fila });
    if (error) throw new Error(`No se pudo guardar la repetición: ${error.message}`);
  }
  const { error } = await supabase
    .from("task_recurrences")
    .upsert({ task_id: id, user_id: uid, recurrence_id: regla.id }, { onConflict: "task_id,user_id" });
  if (error) throw new Error(`No se pudo guardar la repetición: ${error.message}`);
}

/** Deja de repetir una regla mía (la lista de Configuración): la regla se borra; las fichas se quedan. */
export async function dejarDeRepetir({ supabase }: Sesion, idRegla: string): Promise<void> {
  const { error } = await supabase.from("recurrences").delete().eq("id", validarId(idRegla));
  if (error) throw new Error(`No se pudo dejar de repetir: ${error.message}`);
}

/**
 * Al abrir la app o al cambiar de día: por cada regla mía que toca hoy y no se ha revisado hoy,
 * public.crear_repetida crea su ficha arriba de Hoy (si la anterior ya no está abierta).
 * Regresa las fichas que nacieron. Una regla que falla no detiene a las demás.
 */
export async function crearRepetidas(sesion: Sesion): Promise<Ficha[]> {
  const { supabase } = sesion;
  const reglas = await misRepeticiones(sesion);
  if (!reglas.length) return [];
  const { hoy } = await relojDelUsuario(supabase);
  const creadas: Ficha[] = [];
  for (const r of reglas) {
    if (r.lastOn === hoy || !toca(r, hoy)) continue;
    const { data, error } = await supabase
      .rpc("crear_repetida", { p_regla: r.id, p_ficha: crypto.randomUUID(), p_texto: textoCreadaSola(r) })
      .select(CAMPOS_FICHA)
      .returns<FilaTarea[]>();
    if (error) console.error(`No se pudo crear la ficha que se repite: ${error.message}`);
    else creadas.push(...(data ?? []).map(filaAFicha));
  }
  return creadas;
}

export async function leerFicha({ supabase }: Sesion, idFicha: string): Promise<Ficha> {
  const fila = revisar(
    await supabase.from("tasks").select(CAMPOS_FICHA).eq("id", validarId(idFicha)).maybeSingle<FilaTarea>(),
    "encontrar la ficha",
  );
  return filaAFicha(fila);
}

/** Todas las fichas del tablero de quien entra (lo archivado no está en el tablero). */
export async function cargarTablero({ supabase }: Sesion): Promise<Ficha[]> {
  const filas = revisar(
    await supabase.from("tasks").select(CAMPOS_FICHA).is("archived_at", null).order("position").returns<FilaTarea[]>(),
    "cargar el tablero",
  );
  return filas.map(filaAFicha);
}

/** Crea una ficha en el tablero de quien entra (arriba de su columna; nunca en Recibidos). */
export async function crearFicha(sesion: Sesion, entrada: Ficha): Promise<Ficha[]> {
  const { supabase, uid } = sesion;
  const id = validarId(entrada?.id);
  const col = validarColumna(entrada?.col);
  const position = validarPosicion(entrada?.position);
  const cambios = validarCambios({
    title: entrada?.title,
    notes: entrada?.notes ?? "",
    tagId: entrada?.tagId ?? null,
    clientId: entrada?.clientId ?? null,
    dueOn: entrada?.dueOn ?? null,
  });
  const reloj = await relojDelUsuario(supabase);
  const r = crear([], { id, col, title: cambios.title ?? "", ...cambios }, reloj);
  if (!r) throw new Error("No se pudo crear: falta el título o la columna no acepta fichas");
  const ficha = { ...r.despues[0], position };

  const yo = revisar(
    await supabase.from("users").select("workspace_id").eq("id", uid).maybeSingle<{ workspace_id: string }>(),
    "encontrar tu equipo",
  );
  const fila = revisar(
    await supabase
      .from("tasks")
      .insert({ id, workspace_id: yo.workspace_id, owner_id: uid, created_by: uid, ...filaEditable(ficha) })
      .select(CAMPOS_FICHA)
      .single<FilaTarea>(),
    "crear la ficha",
  );
  if (!ficha.tagId) return [filaAFicha(fila)];
  await ponerEtiqueta(sesion, id, ficha.tagId);
  return [{ ...filaAFicha(fila), tagId: ficha.tagId }];
}

/**
 * Mueve una ficha a una columna y posición. Las fechas las pone el servidor con las reglas de
 * la sección 1. `reacomodo`: otras fichas de la columna que cambiaron de posición.
 */
export async function moverFicha(
  sesion: Sesion,
  idFicha: string,
  colDestino: ColumnaId,
  posicion: number,
  reacomodo: Reacomodo[],
): Promise<Ficha[]> {
  const { supabase } = sesion;
  const id = validarId(idFicha);
  const col = validarColumna(colDestino);
  const position = validarPosicion(posicion);
  if (!Array.isArray(reacomodo) || reacomodo.length > 1000) throw new Error("Dato inválido: reacomodo");
  const otras = reacomodo.map((r) => ({ id: validarId(r?.id), position: validarPosicion(r?.position) }));

  const actual = await leerFicha(sesion, id);
  if (col === "inbox" && actual.col !== "inbox") throw new Error("Recibidos solo recibe por envío");
  const movida = colocar(actual, col, position, await relojDelUsuario(supabase));

  const guardadas: Ficha[] = [];
  const fila = revisar(
    await supabase
      .from("tasks")
      .update({ ...filaEditable(movida), updated_at: new Date().toISOString() })
      .eq("id", id)
      .select(CAMPOS_FICHA)
      .single<FilaTarea>(),
    "mover la ficha",
  );
  guardadas.push(filaAFicha(fila));
  for (const o of otras) {
    const f = revisar(
      await supabase
        .from("tasks")
        .update({ position: o.position, updated_at: new Date().toISOString() })
        .eq("id", o.id)
        .select(CAMPOS_FICHA)
        .single<FilaTarea>(),
      "reacomodar la columna",
    );
    guardadas.push(filaAFicha(f));
  }
  return guardadas;
}

/** Título, notas, mi etiqueta, cliente o fecha. */
export async function editarFicha(sesion: Sesion, idFicha: string, cambiosPedidos: CambiosFicha): Promise<Ficha[]> {
  const { supabase } = sesion;
  const id = validarId(idFicha);
  const cambios = validarCambios(cambiosPedidos);
  const fila: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (cambios.title !== undefined) {
    const titulo = limpiarTitulo(cambios.title);
    if (titulo) fila.title = titulo;
  }
  if (cambios.notes !== undefined) fila.notes = cambios.notes.trim();
  // Mi etiqueta va primero y aparte (task_labels): la lectura de abajo ya la trae.
  if (cambios.tagId !== undefined) await ponerEtiqueta(sesion, id, cambios.tagId);
  if (cambios.clientId !== undefined) fila.client_id = cambios.clientId;
  if (cambios.dueOn !== undefined) fila.due_on = cambios.dueOn;
  const guardada = revisar(
    await supabase.from("tasks").update(fila).eq("id", id).select(CAMPOS_FICHA).single<FilaTarea>(),
    "guardar la ficha",
  );
  return [filaAFicha(guardada)];
}

/** Borra una ficha. La RLS solo deja borrar las propias (owner_id), también las recibidas. */
export async function eliminarFicha({ supabase }: Sesion, idFicha: string): Promise<void> {
  const id = validarId(idFicha);
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) throw new Error(`No se pudo eliminar la ficha: ${error.message}`);
}

/**
 * Último estatus (docs/02, sección 6): public.cambiar_estatus lo reemplaza y lo agrega al
 * historial en una sola transacción, con la hora de la base. Vacío o igual no cambia nada.
 */
export async function cambiarEstatusFicha({ supabase }: Sesion, idFicha: string, texto: string): Promise<Ficha[]> {
  const id = validarId(idFicha);
  const estatus = validarEstatus(texto);
  const fila = revisar(
    await supabase
      .rpc("cambiar_estatus", { p_tarea: id, p_texto: estatus })
      .select(CAMPOS_FICHA)
      .single<FilaTarea>(),
    "guardar el estatus",
  );
  return [filaAFicha(fila)];
}

/**
 * Avance (docs/02, sección 7): public.cambiar_avance compara contra lo guardado; si sube,
 * cuenta como trabajado hoy (progress_on y activity_days, con el «hoy» del usuario).
 * Pasar a Hecho al llegar a 100% lo hace el tablero con moverFicha, para poder deshacerlo.
 */
export async function cambiarAvanceFicha({ supabase }: Sesion, idFicha: string, valor: number | null): Promise<Ficha[]> {
  const id = validarId(idFicha);
  const avance = validarAvance(valor);
  const fila = revisar(
    await supabase
      .rpc("cambiar_avance", { p_tarea: id, p_avance: avance })
      .select(CAMPOS_FICHA)
      .single<FilaTarea>(),
    "guardar el avance",
  );
  return [filaAFicha(fila)];
}

/** El historial de estatus y avance de una ficha propia, del más viejo al más nuevo. */
export async function historialDe({ supabase }: Sesion, idFicha: string): Promise<EntradaHistorial[]> {
  const id = validarId(idFicha);
  const filas = revisar(
    await supabase
      .from("task_log")
      .select(CAMPOS_HISTORIAL)
      .eq("task_id", id)
      .order("created_at")
      .order("id")
      .returns<FilaHistorial[]>(),
    "leer el historial",
  );
  return filas.map(filaAHistorial);
}

/** Vista expandida o compacta (docs/02, sección 15): la única columna de users que cada quien cambia. */
export async function cambiarVista({ supabase, uid }: Sesion, valor: Vista): Promise<void> {
  const vista = validarVista(valor);
  const { error } = await supabase.from("users").update({ view: vista }).eq("id", uid);
  if (error) throw new Error(`No se pudo guardar la vista: ${error.message}`);
}

/** Deshacer: deja cada ficha exactamente como estaba y borra las que la operación creó. */
export async function restaurarFichas(sesion: Sesion, fichasPedidas: Ficha[], borrarPedidas: string[]): Promise<Ficha[]> {
  const { supabase } = sesion;
  if (!Array.isArray(fichasPedidas) || !Array.isArray(borrarPedidas)) throw new Error("Dato inválido");
  if (fichasPedidas.length + borrarPedidas.length > 1000) throw new Error("Dato inválido: demasiadas fichas");
  const fichas = fichasPedidas.map(validarFicha);
  const borrar = borrarPedidas.map(validarId);

  if (borrar.length) {
    const { error } = await supabase.from("tasks").delete().in("id", borrar);
    if (error) throw new Error(`No se pudo deshacer: ${error.message}`);
  }
  const guardadas: Ficha[] = [];
  for (const f of fichas) {
    const fila = revisar(
      await supabase
        .from("tasks")
        .update({ ...filaEditable(f), updated_at: new Date().toISOString() })
        .eq("id", f.id)
        .select(CAMPOS_FICHA)
        .single<FilaTarea>(),
      "deshacer",
    );
    const guardada = filaAFicha(fila);
    // Mi etiqueta también regresa a como estaba (casi nunca cambia: solo se escribe si difiere).
    if (guardada.tagId !== f.tagId) {
      await ponerEtiqueta(sesion, f.id, f.tagId);
      guardada.tagId = f.tagId;
    }
    guardadas.push(guardada);
  }
  return guardadas;
}
