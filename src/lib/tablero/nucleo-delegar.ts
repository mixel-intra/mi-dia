import type { Cita, Copia } from "./tarjetas";
import { esHorario, type Horario } from "@/lib/notificaciones/horario";
import { esEquipoValido, type EquipoQueRecibe } from "@/lib/notificaciones/notificacion";
import "server-only";

// El núcleo de delegar (docs/02, secciones 3, 4 y 5): enviar, retirar y el toque son funciones de
// la base que revisan quién llama (migración 20261202013353_delegar.sql); escribir en la
// conversación, marcar lo leído y ver un toque pasan por las políticas RLS. Lo usan las acciones
// de la página (acciones-delegar.ts) y el conector de Claude (src/lib/mcp).

import { conversacionDe, conversacionesRecibidas, enviadosDe, filaAMensaje } from "./conversaciones-servidor";
import { esBloque, type Bloque } from "./calendario";
import { esTipoAviso, type Aviso } from "./avisos";
import { limpiarMensaje, esReaccion, type DatosDePersona, type Movimiento, type VistoHasta, MOVIMIENTO_VACIO } from "./chats";
import { limpiarNota, limpiarTema, type Tema } from "./tu-chat";
import type { Hilo } from "./hilos";
import { MAX_BYTES_DE_VOZ, MAX_SEGUNDOS_DE_VOZ, motivoDeRegreso, tipoDeVoz, type CambiosEnviada, type Conversacion, type Enviado, type Mensaje, type MensajeNuevo, type NotaDeVoz } from "./delegar";
import { CAMPOS_FICHA, filaAFicha, validarColumna, validarId, type FilaTarea } from "./filas";
import { relojDelUsuario, ponerEtiqueta, type Sesion } from "./nucleo";
import { estadoVigente } from "./configuracion";
import { textoDeArchivo } from "./adjuntos";
import { chatDeGrupos } from "./nucleo-grupos";
import { adjuntosDelChat, validarArchivo, validarLiga } from "./nucleo-adjuntos";
import type { ColumnaId, Ficha } from "./tipos";

function falla(que: string, error: { message: string } | null): void {
  if (error) throw new Error(`No se pudo ${que}: ${error.message}`);
}

/** Manda una ficha propia al Recibidos de alguien del equipo. */
export async function enviarFicha({ supabase }: Sesion, idFicha: string, idPara: string, vistoBueno = false): Promise<void> {
  const { error } = await supabase.rpc("enviar_ficha", {
    p_tarea: validarId(idFicha),
    p_para: validarId(idPara),
    // «Pedir mi visto bueno» (paquete 1, punto 7).
    p_visto_bueno: vistoBueno === true,
  });
  falla("enviar", error);
}

/** Con copia (docs/02, sección 67): le llega una tarjeta en su chat conmigo. `si` en falso la quita. */
export async function copiarFicha({ supabase }: Sesion, idFicha: string, idPersona: string, si = true): Promise<void> {
  const { error } = await supabase.rpc("copiar_ficha", { p_tarea: validarId(idFicha), p_persona: validarId(idPersona), p_si: si === true });
  falla("enviar la copia", error);
}

/** A quién más se le contó de cada pendiente que pedí o que hago. */
export async function cargarCopias({ supabase }: Sesion): Promise<Record<string, string[]>> {
  const { data, error } = await supabase.from("task_copies").select("task_id,user_id").returns<{ task_id: string; user_id: string }[]>();
  falla("leer las copias", error);
  const r: Record<string, string[]> = {};
  for (const f of data ?? []) (r[f.task_id] ??= []).push(f.user_id);
  return r;
}

/** «Sí, quedó»: mi visto bueno a algo que envié y ya cerraron. */
export async function darVistoBueno({ supabase }: Sesion, idFicha: string): Promise<void> {
  const { error } = await supabase.rpc("dar_visto_bueno", { p_tarea: validarId(idFicha) });
  falla("dar el visto bueno", error);
}

/** «Regresarlo»: vuelve al Hoy de la otra persona con el porqué (obligatorio) como comentario. */
export async function regresarFicha({ supabase }: Sesion, idFicha: string, motivo: string): Promise<void> {
  const texto = motivoDeRegreso(motivo);
  if (!texto) throw new Error("Di qué le falta");
  const { error } = await supabase.rpc("regresar_ficha", { p_tarea: validarId(idFicha), p_motivo: texto });
  falla("regresarlo", error);
}

/** Eliminar algo que envié del tablero de la otra persona (paquete 1, punto 8). */
export async function eliminarEnviada({ supabase }: Sesion, idFicha: string): Promise<void> {
  const { error } = await supabase.rpc("eliminar_enviada", { p_tarea: validarId(idFicha) });
  falla("eliminarlo", error);
}

/** Retirar mientras siga en Recibidos del otro: regresa a mi Por hacer. */
export async function retirarFicha({ supabase }: Sesion, idFicha: string): Promise<Ficha[]> {
  const id = validarId(idFicha);
  const { error } = await supabase.rpc("retirar_ficha", { p_tarea: id });
  falla("retirar", error);
  const { data, error: e2 } = await supabase.from("tasks").select(CAMPOS_FICHA).eq("id", id).single<FilaTarea>();
  falla("leer la ficha retirada", e2);
  return data ? [filaAFicha(data)] : [];
}

/** Lo que envié, con su estatus, avance, conversación y toques. */
export async function cargarEnviados({ supabase, uid }: Sesion): Promise<Enviado[]> {
  return enviadosDe(supabase, uid);
}

/** Al abrir Enviados: lo que vi de cada fila (para marcar «Cambió» la próxima vez). */
export async function marcarEnviadosVistos({ supabase, uid }: Sesion, vistos: { id: string; col: ColumnaId }[]): Promise<void> {
  if (!Array.isArray(vistos) || vistos.length > 2000) throw new Error("Dato inválido");
  if (!vistos.length) return;
  const filas = vistos.map((v) => ({
    user_id: uid,
    task_id: validarId(v?.id),
    seen_col: validarColumna(v?.col),
    seen_at: new Date().toISOString(),
  }));
  const { error } = await supabase.from("sent_views").upsert(filas, { onConflict: "user_id,task_id" });
  falla("guardar lo visto", error);
  // Abrir Enviados da por vistos los avisos «pasó a…» y «terminó» (docs/04).
  const { error: e2 } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", uid)
    .in("kind", ["status", "done"])
    .is("read_at", null);
  falla("dar por vistos los avisos", e2);
}

/** Las conversaciones de las fichas que me enviaron (para «Urge» y el globo de mensajes). */
export async function cargarConversaciones({ supabase, uid }: Sesion, ids: string[]): Promise<Record<string, Conversacion>> {
  if (!Array.isArray(ids) || ids.length > 2000) throw new Error("Dato inválido");
  return conversacionesRecibidas(supabase, uid, ids.map(validarId));
}

export async function cargarConversacion({ supabase }: Sesion, idFicha: string): Promise<Mensaje[]> {
  return conversacionDe(supabase, validarId(idFicha));
}

/** Escribir en la conversación de una ficha enviada (remitente o dueño). */
export async function comentar(sesion: Sesion, idFicha: string, textoPedido: string): Promise<Mensaje> {
  const { supabase, uid } = sesion;
  const id = validarId(idFicha);
  const texto = typeof textoPedido === "string" ? limpiarMensaje(textoPedido) : "";
  if (!texto || texto.length > 2000) throw new Error("Dato inválido: mensaje");
  const { data, error } = await supabase
    .from("comments")
    .insert({ task_id: id, author_id: uid, body: texto })
    .select("id,task_id,author_id,kind,body,created_at")
    .single();
  falla("mandar el mensaje", error);
  // Al escribir, lo anterior ya se leyó.
  await marcarLeida(sesion, id);
  return filaAMensaje(data!);
}

/** Mandar una nota de voz a la conversación (docs/02, sección 25). La base revisa quién y cuánto. */
export async function mandarNotaDeVoz(sesion: Sesion, idFicha: string, nota: NotaDeVoz): Promise<Mensaje> {
  const { supabase } = sesion;
  const id = validarId(idFicha);
  const { mime, segundos, audio } = validarNota(nota);
  const { data, error } = await supabase
    .rpc("mandar_nota_de_voz", { p_tarea: id, p_audio: audio, p_mime: mime, p_segundos: segundos })
    .single<{ id: string; task_id: string; author_id: string; kind: "message"; body: string; created_at: string }>();
  falla("mandar la nota de voz", error);
  await marcarLeida(sesion, id);
  return { ...filaAMensaje(data!), voz: segundos };
}

export function validarNota(nota: NotaDeVoz): NotaDeVoz {
  const mime = typeof nota?.mime === "string" ? tipoDeVoz(nota.mime) : null;
  const segundos = Number(nota?.segundos);
  const audio = typeof nota?.audio === "string" ? nota.audio : "";
  if (!mime || !Number.isInteger(segundos) || segundos < 1 || segundos > MAX_SEGUNDOS_DE_VOZ) throw new Error("Dato inválido: nota de voz");
  // base64: 4 letras por cada 3 bytes.
  if (!audio || !/^[A-Za-z0-9+/]+=*$/.test(audio) || audio.length > Math.ceil(MAX_BYTES_DE_VOZ / 3) * 4) throw new Error("Dato inválido: nota de voz");
  return { mime, segundos, audio };
}

/** El audio de una nota, para oírla: solo quien está en esa conversación. */
export async function audioDeNota({ supabase }: Sesion, idComentario: string): Promise<{ mime: string; audio: string }> {
  const { data, error } = await supabase.rpc("nota_de_voz", { p_comentario: validarId(idComentario) });
  falla("abrir la nota de voz", error);
  const nota = (data as { mime: string; audio: string }[] | null)?.[0];
  if (!nota) throw new Error("No existe esa nota de voz");
  // Postgres parte el base64 en renglones.
  return { mime: nota.mime, audio: nota.audio.replace(/\s+/g, "") };
}

/** Abrir la conversación la marca como leída. */
export async function marcarLeida({ supabase, uid }: Sesion, idFicha: string): Promise<void> {
  const id = validarId(idFicha);
  const { error } = await supabase
    .from("comment_reads")
    .upsert({ task_id: id, user_id: uid, last_read_at: new Date().toISOString() }, { onConflict: "task_id,user_id" });
  falla("marcar como leída", error);
  // Abrir la conversación da por vistos sus avisos (docs/04).
  const { error: e2 } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", uid)
    .eq("task_id", id)
    .in("kind", ["comment", "reply"])
    .is("read_at", null);
  falla("dar por vistos los avisos", e2);
}

/** «Dar un toque: esto urge». La base rechaza un segundo el mismo día. */
export async function darToque({ supabase }: Sesion, idFicha: string): Promise<void> {
  const { error } = await supabase.rpc("dar_toque", { p_tarea: validarId(idFicha) });
  falla("dar el toque", error);
}

/** El dueño abre una ficha recibida: deja de ser nueva y el toque queda visto («Urge» sigue). */
export async function abrirRecibida({ supabase, uid }: Sesion, idFicha: string): Promise<void> {
  const id = validarId(idFicha);
  const ahora = new Date().toISOString();
  const [a, b, c] = await Promise.all([
    supabase.from("tasks").update({ is_new: false }).eq("id", id).eq("is_new", true),
    supabase.from("nudges").update({ seen_at: ahora }).eq("task_id", id).eq("to_user", uid).is("seen_at", null),
    // Abrir la ficha da por vistos el toque y «te envió un pendiente» (docs/04).
    supabase.from("notifications").update({ read_at: ahora }).eq("task_id", id).eq("user_id", uid).in("kind", ["nudge", "new"]).is("read_at", null),
  ]);
  falla("abrir la ficha", a.error ?? b.error ?? c.error);
}

interface FilaAviso {
  id: string;
  kind: string;
  task_id: string;
  actor_id: string;
  body: string | null;
  to_col: string | null;
  created_at: string;
  titulo: string;
  falta_ok?: boolean | null;
  leido?: boolean | null;
  actor_nombre?: string | null;
  pedido?: boolean | null;
}

/**
 * Mis avisos (public.mis_avisos()): los nuevos y hasta 20 ya leídos (`leido`). El de «falta tu
 * visto bueno» sigue como nuevo hasta que responda.
 */
export async function cargarAvisos({ supabase }: Sesion): Promise<Aviso[]> {
  const { data, error } = await supabase.rpc("mis_avisos");
  falla("leer los avisos", error);
  return ((Array.isArray(data) ? data : []) as FilaAviso[])
    .filter((f) => esTipoAviso(f.kind))
    .map((f) => ({
      id: f.id,
      tipo: f.kind as Aviso["tipo"],
      fichaId: f.task_id,
      actor: f.actor_id,
      actorNombre: f.actor_nombre ?? undefined,
      texto: f.body,
      aCol: f.to_col ? validarColumna(f.to_col) : null,
      at: f.created_at,
      titulo: f.titulo,
      faltaOk: f.falta_ok === true,
      ...(f.pedido === true ? { pedido: true } : {}),
      leido: f.leido === true,
    }));
}

/** «Marcar todo como leído». */
export async function marcarTodoVisto({ supabase, uid }: Sesion): Promise<void> {
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", uid).is("read_at", null);
  falla("marcar todo como visto", error);
}

interface FilaHilo {
  task_id: string;
  titulo: string;
  otro_id: string;
  otro_nombre: string | null;
  enviada: boolean;
  autor_id: string;
  body: string;
  created_at: string;
  segundos: number | null;
  te_toca: boolean;
}

/** Mis conversaciones (public.mis_conversaciones()): las que me tocan y las que esperan a la otra persona. */
export async function cargarHilos({ supabase }: Sesion): Promise<Hilo[]> {
  const { data, error } = await supabase.rpc("mis_conversaciones");
  falla("leer las conversaciones", error);
  return ((Array.isArray(data) ? data : []) as FilaHilo[]).map((f) => ({
    fichaId: f.task_id,
    titulo: f.titulo,
    otro: f.otro_id,
    otroNombre: f.otro_nombre ?? undefined,
    enviada: f.enviada === true,
    autor: f.autor_id,
    texto: f.body,
    at: f.created_at,
    ...(f.segundos ? { voz: Number(f.segundos) } : {}),
    teToca: f.te_toca === true,
  }));
}

/** «No necesita respuesta»: deja de tocarme hasta que escriban otra vez. */
export async function despacharConversacion({ supabase }: Sesion, idFicha: string): Promise<void> {
  const { error } = await supabase.rpc("despachar_conversacion", { p_tarea: validarId(idFicha) });
  falla("despachar la conversación", error);
}

/** Cerré algo que me enviaron y pido el visto bueno de quien lo envió. */
export async function pedirVistoBueno({ supabase }: Sesion, idFicha: string, a?: string): Promise<void> {
  const { error } = await supabase.rpc("pedir_visto_bueno", { p_tarea: validarId(idFicha), ...(a ? { p_a: validarId(a) } : {}) });
  falla("pedir el visto bueno", error);
}

// ── Un chat por persona (docs/02, sección 35) ──

interface FilaChat {
  id: string;
  tipo: string;
  otro_id: string;
  autor_id: string;
  tarea_id: string | null;
  titulo: string | null;
  texto: string;
  creado: string;
  responde_a: string | null;
  segundos: number | null;
  destacado: boolean;
  sin_leer: boolean;
  regreso: boolean;
}

const TIPOS_DE_CHAT: readonly string[] = ["mensaje", "urge", "pide", "fin", "ok"];

/** Todo mi chat (public.mi_chat()): mensajes y lo que pasó con las fichas, con todas las personas. */
export async function cargarChat(sesion: Sesion): Promise<Movimiento[]> {
  const [{ data, error }, mias, deGrupos, adjuntos, marcas, tarjetas] = await Promise.all([
    sesion.supabase.rpc("mi_chat"),
    cargarNotas(sesion),
    // Si falla, lo demás se lee igual.
    chatDeGrupos(sesion).catch((e): Movimiento[] => (console.error(e), [])),
    adjuntosDelChat(sesion),
    sesion.supabase.from("comments").select("id,by_claude,edited_at,reactions").or("by_claude.is.true,edited_at.not.is.null,reactions.not.is.null").order("created_at", { ascending: false }).limit(1000).returns<{ id: string; by_claude: boolean; edited_at: string | null; reactions: Record<string, string> | null }[]>(),
    sesion.supabase.rpc("mis_tarjetas"),
  ]);
  if (marcas.error) console.error("No se pudo leer qué se escribió con Claude, se editó o tiene reacciones", marcas.error);
  if (tarjetas.error) console.error("No se pudieron leer las citas y copias del chat", tarjetas.error);
  const tarjetaDe = new Map(((tarjetas.data ?? []) as { mensaje_id: string; cita: Cita | null; copia: Copia | null }[]).map((f) => [f.mensaje_id, { ...(f.cita ? { cita: f.cita } : {}), ...(f.copia ? { copia: f.copia } : {}) }]));
  const marcaDe = new Map((marcas.data ?? []).map((f) => [f.id, f]));
  falla("leer el chat", error);
  const conLoSuyo = (m: Movimiento): Movimiento => {
    const marca = marcaDe.get(m.id);
    return { ...m, ...adjuntos.get(m.id), ...tarjetaDe.get(m.id), ...(marca?.by_claude ? { claude: true } : {}), ...(marca?.edited_at && m.otro !== sesion.uid ? { editado: true } : {}), ...(marca?.reactions ? { reacciones: marca.reactions } : {}) };
  };
  return [
    ...mias.map(conLoSuyo),
    ...deGrupos.map(conLoSuyo),
    ...((Array.isArray(data) ? data : []) as FilaChat[]).filter((f) => TIPOS_DE_CHAT.includes(f.tipo)).map((f) => conLoSuyo({
      id: f.id,
      tipo: f.tipo as Movimiento["tipo"],
      otro: f.otro_id,
      autor: f.autor_id,
      fichaId: f.tarea_id,
      titulo: f.titulo ?? "",
      texto: f.texto ?? "",
      at: f.creado,
      respondeA: f.responde_a,
      voz: f.segundos === null ? null : Number(f.segundos),
      destacado: f.destacado === true,
      sinLeer: f.sin_leer === true,
      regreso: f.regreso === true,
    })),
  ];
}

// ── Apartar tiempo (docs/02, sección 54) ──

export async function cargarApartados({ supabase }: Sesion): Promise<Bloque[]> {
  const { data, error } = await supabase.from("focus_blocks").select("task_id,day,from_min,to_min").order("day").returns<{ task_id: string; day: string; from_min: number; to_min: number }[]>();
  falla("leer el tiempo apartado", error);
  return (data ?? []).map((f) => ({ fichaId: f.task_id, dia: f.day, de: f.from_min, a: f.to_min }));
}

/** Uno por pendiente: el nuevo sustituye al anterior y queda por mandar a Google. La RLS revisa que el pendiente sea mío. */
export async function apartar({ supabase, uid }: Sesion, b: Bloque): Promise<void> {
  if (!esBloque(b)) throw new Error("Dato inválido: tiempo");
  const { error } = await supabase.from("focus_blocks").upsert({ task_id: validarId(b.fichaId), user_id: uid, day: b.dia, from_min: b.de, to_min: b.a, synced: false }, { onConflict: "task_id,user_id" });
  falla("apartar el tiempo", error);
}

export async function quitarApartado({ supabase, uid }: Sesion, idFicha: string): Promise<void> {
  const { error } = await supabase.from("focus_blocks").delete().eq("task_id", validarId(idFicha)).eq("user_id", uid);
  falla("quitar el tiempo apartado", error);
}

// ── Tu chat (docs/02, sección 53) ──

/** Lo que me he mandado a mí. Si falla, el chat con los demás se lee igual. */
async function cargarNotas({ supabase, uid }: Sesion): Promise<Movimiento[]> {
  const { data, error } = await supabase.rpc("mis_notas");
  if (error) console.error("No se pudo leer mi chat", error);
  return ((Array.isArray(data) ? data : []) as { id: string; texto: string; creado: string; segundos: number | null; tema_id: string | null; tarea_id: string | null; palomeados: number[] | null; responde_a?: string | null; destacado?: boolean }[]).map((f) => ({
    ...MOVIMIENTO_VACIO,
    id: f.id,
    tipo: "mensaje",
    otro: uid,
    autor: uid,
    texto: f.texto,
    at: f.creado,
    voz: f.segundos,
    tema: f.tema_id,
    pendiente: f.tarea_id,
    palomeados: f.palomeados ?? [],
    respondeA: f.responde_a ?? null,
    destacado: f.destacado === true,
  }));
}

export async function cargarTemas({ supabase }: Sesion): Promise<Tema[]> {
  const { data, error } = await supabase.from("topics").select("id,name").order("created_at").returns<{ id: string; name: string }[]>();
  falla("leer tus temas", error);
  return (data ?? []).map((f) => ({ id: f.id, nombre: f.name }));
}

const validarNombre = (nombre: unknown): string => {
  const limpio = typeof nombre === "string" ? limpiarTema(nombre) : "";
  if (!limpio) throw new Error("Dato inválido: tema");
  return limpio;
};
const validarNotas = (ids: unknown): string[] => {
  if (!Array.isArray(ids) || !ids.length || ids.length > 200) throw new Error("Dato inválido: mensajes");
  return ids.map(validarId);
};

export async function crearTema({ supabase }: Sesion, t: Tema): Promise<void> {
  const { error } = await supabase.from("topics").insert({ id: validarId(t?.id), name: validarNombre(t?.nombre) });
  falla("crear el tema", error);
}

export async function renombrarTema({ supabase }: Sesion, id: string, nombre: string): Promise<void> {
  const { error } = await supabase.from("topics").update({ name: validarNombre(nombre) }).eq("id", validarId(id));
  falla("cambiar el nombre", error);
}

/** Sus mensajes se quedan, sin tema. */
export async function eliminarTema({ supabase }: Sesion, id: string): Promise<void> {
  const { error } = await supabase.from("topics").delete().eq("id", validarId(id));
  falla("eliminar el tema", error);
}

export async function ponerTema({ supabase }: Sesion, ids: string[], tema: string | null): Promise<void> {
  const { error } = await supabase.rpc("poner_tema", { p_mensajes: validarNotas(ids), p_tema: tema === null ? null : validarId(tema) });
  falla("poner el tema", error);
}

export async function palomearNota({ supabase }: Sesion, id: string, renglones: number[]): Promise<void> {
  if (!Array.isArray(renglones) || renglones.length > 2000 || !renglones.every((n) => Number.isInteger(n) && n >= 0 && n < 2000)) throw new Error("Dato inválido: renglones");
  const { error } = await supabase.rpc("palomear_nota", { p_mensaje: validarId(id), p_renglones: renglones });
  falla("palomear la lista", error);
}

/** Esos mensajes son ahora un pendiente mío, que lleva sus fotos y archivos. */
export async function notasAPendiente({ supabase }: Sesion, ids: string[], idFicha: string): Promise<void> {
  const { error } = await supabase.rpc("notas_a_pendiente", { p_mensajes: validarNotas(ids), p_tarea: validarId(idFicha) });
  falla("hacer el pendiente", error);
}

export async function eliminarNotas({ supabase }: Sesion, ids: string[]): Promise<void> {
  const { error } = await supabase.rpc("eliminar_notas", { p_mensajes: validarNotas(ids) });
  falla("eliminar los mensajes", error);
}

/** Escribirle a alguien del equipo. Devuelve el id y la hora que le puso la base. */
export async function escribirle(sesion: Sesion, idOtro: string, m: MensajeNuevo): Promise<{ id: string; at: string }> {
  const { supabase, uid } = sesion;
  const nota = m?.nota ? validarNota(m.nota) : null;
  const archivo = m?.archivo ? validarArchivo(m.archivo) : null;
  const liga = m?.liga ? validarLiga(m.liga) : null;
  const escrito = typeof m?.texto !== "string" ? "" : idOtro === uid ? limpiarNota(m.texto) : limpiarMensaje(m.texto);
  const texto = escrito || (archivo ? textoDeArchivo(archivo) : "");
  if (!nota && (!texto || texto.length > 2000)) throw new Error("Dato inválido: mensaje");
  const comun = {
    p_otro: validarId(idOtro),
    p_texto: nota ? null : texto,
    p_tarea: m.fichaId ? validarId(m.fichaId) : null,
    p_responde: m.respondeA ? validarId(m.respondeA) : null,
  };
  const { data, error } = await (archivo || liga
    ? supabase.rpc("escribirle_con_adjunto", { ...comun, p_archivo: archivo, p_liga: liga })
    : supabase.rpc("escribirle", { ...comun, ...(nota ? { p_audio: nota.audio, p_mime: nota.mime, p_segundos: nota.segundos } : {}) })
  ).single<{ id: string; created_at: string }>();
  falla("mandar el mensaje", error);
  // Si el tema no se pudo poner, el mensaje ya está guardado: queda en Todo.
  if (m.tema && idOtro === uid) await ponerTema(sesion, [data!.id], m.tema).catch((e) => console.error(e));
  return { id: data!.id, at: data!.created_at };
}

/** Corregir un mensaje mío, hasta 15 minutos después de mandarlo; lo que me mandé a mí, cuando sea. */
export async function editarMensaje({ supabase }: Sesion, idMensaje: string, texto: string): Promise<void> {
  const limpio = typeof texto === "string" ? limpiarMensaje(texto) : "";
  if (!limpio || limpio.length > 2000) throw new Error("Dato inválido: mensaje");
  const { error } = await supabase.rpc("editar_mensaje", { p_mensaje: validarId(idMensaje), p_texto: limpio });
  falla("editar el mensaje", error);
}

/** Eliminarlo para los dos, en el mismo plazo. */
export async function eliminarMensaje({ supabase }: Sesion, idMensaje: string): Promise<void> {
  const { error } = await supabase.rpc("eliminar_mensaje", { p_mensaje: validarId(idMensaje) });
  falla("eliminar el mensaje", error);
}

/** Leí el chat con alguien, o solo lo de una ficha. */
export async function leerChat({ supabase }: Sesion, idOtro: string, idFicha?: string | null): Promise<void> {
  const { error } = await supabase.rpc("leer_chat", { p_otro: validarId(idOtro), p_tarea: idFicha ? validarId(idFicha) : null });
  falla("marcar como leído", error);
}

/** Hasta dónde leyó cada quien lo que le escribí (public.mis_vistos()); en mis grupos, persona por persona. */
export async function cargarVistos({ supabase, uid }: Sesion): Promise<VistoHasta[]> {
  const [{ data, error }, gente] = await Promise.all([
    supabase.rpc("mis_vistos"),
    // La RLS solo enseña a la gente de mis grupos.
    supabase.from("group_members").select("group_id,user_id,last_read_at,joined_at"),
  ]);
  falla("leer lo visto", error);
  falla("leer lo visto en los grupos", gente.error);
  const deGrupos = (gente.data ?? []).filter((f) => f.user_id !== uid).map((f) => ({ otro: f.group_id as string, fichaId: null, at: f.last_read_at as string, quien: f.user_id as string, desde: f.joined_at as string }));
  const grupos = new Set(deGrupos.map((v) => v.otro));
  return [
    ...((Array.isArray(data) ? data : []) as { otro_id: string; tarea_id: string | null; hasta: string }[]).filter((f) => !grupos.has(f.otro_id)).map((f) => ({ otro: f.otro_id, fichaId: f.tarea_id, at: f.hasta })),
    ...deGrupos,
  ];
}

/** Cómo se presenta cada quien en mi equipo: foto, puesto, estado y correo. */
export async function cargarGente({ supabase }: Sesion): Promise<Record<string, DatosDePersona>> {
  const [{ data, error }, { hoy }] = await Promise.all([supabase.from("users").select("id,photo,role,status,status_days,status_on,email,avatar"), relojDelUsuario(supabase)]);
  falla("leer los perfiles", error);
  return Object.fromEntries(
    ((data ?? []) as { id: string; photo: string | null; role: string | null; status: string | null; status_days: number | null; status_on: string | null; email: string | null; avatar: string }[]).map((f) => [f.id, { foto: f.photo, puesto: f.role ?? "", estado: estadoVigente(f.status, f.status_days, f.status_on, hoy), correo: f.email ?? "", ...(f.avatar ? { monito: f.avatar } : {}) }]),
  );
}

/** Cuándo estuvo por última vez alguien de mi equipo; nada si nunca ha entrado. */
export async function ultimaVez({ supabase }: Sesion, persona: string): Promise<string | null> {
  const { data, error } = await supabase.rpc("ultima_vez", { p_persona: validarId(persona) });
  falla("ver cuándo estuvo", error);
  return typeof data === "string" ? data : null;
}

/** Quién de mi equipo tiene Mi día abierto; con `aqui`, avisa que yo también. */
export async function quienEsta({ supabase }: Sesion, aqui: boolean): Promise<string[]> {
  const { data, error } = await supabase.rpc("quien_esta", { p_aqui: aqui === true });
  falla("ver quién está", error);
  return (data ?? []) as string[];
}

/** Este equipo quiere notificaciones. La base solo acepta direcciones de servicios conocidos. */
export async function recibirNotificaciones({ supabase }: Sesion, equipo: EquipoQueRecibe): Promise<void> {
  if (!esEquipoValido(equipo)) throw new Error("Dato inválido: equipo");
  const { error } = await supabase.rpc("recibir_notificaciones", { p_endpoint: equipo.endpoint, p_p256dh: equipo.p256dh, p_auth: equipo.auth });
  falla("prender las notificaciones", error);
}

export async function olvidarEquipo({ supabase }: Sesion, endpoint: string): Promise<void> {
  if (typeof endpoint !== "string" || endpoint.length > 1000) throw new Error("Dato inválido: equipo");
  const { error } = await supabase.rpc("olvidar_equipo", { p_endpoint: endpoint });
  falla("apagar las notificaciones", error);
}

/** Mi horario de notificaciones; `null`, a cualquier hora. */
export async function miHorario({ supabase }: Sesion): Promise<Horario | null> {
  const { data, error } = await supabase.from("push_hours").select("days,from_time,to_time").maybeSingle<{ days: number[]; from_time: string; to_time: string }>();
  falla("leer tu horario", error);
  return data ? { dias: data.days, desde: data.from_time.slice(0, 5), hasta: data.to_time.slice(0, 5) } : null;
}

export async function ponerHorario({ supabase, uid }: Sesion, h: Horario | null): Promise<void> {
  if (h !== null && !esHorario(h)) throw new Error("Dato inválido: horario");
  const { error } = h
    ? await supabase.from("push_hours").upsert({ user_id: uid, days: h.dias, from_time: h.desde, to_time: h.hasta })
    : await supabase.from("push_hours").delete().eq("user_id", uid);
  falla("guardar tu horario", error);
}

/** Destacar un mensaje, o quitarlo de destacados. Solo lo veo yo. */
/** Mi reacción a un mensaje; sin ella, la quita. */
export async function reaccionar({ supabase }: Sesion, idMensaje: string, r: string | null): Promise<void> {
  if (r !== null && !esReaccion(r)) throw new Error("Dato inválido: reacción");
  const { error } = await supabase.rpc("reaccionar", { p_mensaje: validarId(idMensaje), p_reaccion: r });
  falla("reaccionar", error);
}

export async function destacar({ supabase, uid }: Sesion, idMensaje: string, si: boolean): Promise<void> {
  const id = validarId(idMensaje);
  if (!si) {
    const { error } = await supabase.from("message_stars").delete().eq("user_id", uid).eq("comment_id", id);
    return falla("quitarlo de destacados", error);
  }
  const { error } = await supabase.from("message_stars").insert({ user_id: uid, comment_id: id });
  // Ya estaba destacado: es lo que se quería.
  if (error?.code !== "23505") falla("destacarlo", error);
}

/** Corregir algo que envié. La etiqueta es mía; lo demás lo ve también quien lo hace. */
export async function editarEnviada(sesion: Sesion, idFicha: string, c: CambiosEnviada): Promise<void> {
  const id = validarId(idFicha);
  const cambios: Record<string, unknown> = {};
  if (c?.title !== undefined) {
    const titulo = String(c.title).replace(/\s+/g, " ").trim();
    if (!titulo || titulo.length > 500) throw new Error("Dato inválido: título");
    cambios.title = titulo;
  }
  if (c?.notes !== undefined) {
    if (typeof c.notes !== "string" || c.notes.length > 20_000) throw new Error("Dato inválido: notas");
    cambios.notes = c.notes;
  }
  if (c?.dueOn !== undefined) {
    if (c.dueOn !== null && !/^\d{4}-\d{2}-\d{2}$/.test(c.dueOn)) throw new Error("Dato inválido: fecha");
    cambios.due_on = c.dueOn;
  }
  if (c?.pideOk !== undefined) cambios.needs_ok = c.pideOk === true;
  if (Object.keys(cambios).length) {
    const { error } = await sesion.supabase.rpc("editar_enviada", { p_tarea: id, p_cambios: cambios });
    falla("guardar el cambio", error);
  }
  if (c?.tagId !== undefined) await ponerEtiqueta(sesion, id, c.tagId === null ? null : validarId(c.tagId));
}
