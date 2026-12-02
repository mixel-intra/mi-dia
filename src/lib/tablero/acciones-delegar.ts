"use server";

// Acciones de servidor para delegar (docs/02, secciones 3, 4 y 5). Usan la sesión de quien
// entra: enviar, retirar y el toque son funciones de la base que revisan quién llama
// (migración 20261202013353_delegar.sql); escribir en la conversación, marcar lo leído y ver un
// toque pasan por las políticas RLS. Todo lo que llega del navegador se valida.

import { crearClienteServidor } from "@/lib/supabase/server";
import { conversacionDe, conversacionesRecibidas, enviadosDe, filaAMensaje } from "./conversaciones-servidor";
import { esTipoAviso, type Aviso } from "./avisos";
import type { Conversacion, Enviado, Mensaje } from "./delegar";
import { CAMPOS_FICHA, filaAFicha, validarColumna, validarId, type FilaTarea } from "./filas";
import type { ColumnaId, Ficha } from "./tipos";

async function sesion() {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (typeof uid !== "string") throw new Error("Sin sesión");
  return { supabase, uid };
}

function falla(que: string, error: { message: string } | null): void {
  if (error) throw new Error(`No se pudo ${que}: ${error.message}`);
}

/** Manda una ficha propia al Recibidos de alguien del equipo. */
export async function enviarFicha(idFicha: string, idPara: string): Promise<void> {
  const { supabase } = await sesion();
  const { error } = await supabase.rpc("enviar_ficha", { p_tarea: validarId(idFicha), p_para: validarId(idPara) });
  falla("enviar", error);
}

/** Retirar mientras siga en Recibidos del otro: regresa a mi Por hacer. */
export async function retirarFicha(idFicha: string): Promise<Ficha[]> {
  const { supabase } = await sesion();
  const id = validarId(idFicha);
  const { error } = await supabase.rpc("retirar_ficha", { p_tarea: id });
  falla("retirar", error);
  const { data, error: e2 } = await supabase.from("tasks").select(CAMPOS_FICHA).eq("id", id).single<FilaTarea>();
  falla("leer la ficha retirada", e2);
  return data ? [filaAFicha(data)] : [];
}

/** Lo que envié, con su estatus, avance, conversación y toques. */
export async function cargarEnviados(): Promise<Enviado[]> {
  const { supabase, uid } = await sesion();
  return enviadosDe(supabase, uid);
}

/** Al abrir Enviados: lo que vi de cada fila (para marcar «Cambió» la próxima vez). */
export async function marcarEnviadosVistos(vistos: { id: string; col: ColumnaId }[]): Promise<void> {
  const { supabase, uid } = await sesion();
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
export async function cargarConversaciones(ids: string[]): Promise<Record<string, Conversacion>> {
  const { supabase, uid } = await sesion();
  if (!Array.isArray(ids) || ids.length > 2000) throw new Error("Dato inválido");
  return conversacionesRecibidas(supabase, uid, ids.map(validarId));
}

export async function cargarConversacion(idFicha: string): Promise<Mensaje[]> {
  const { supabase } = await sesion();
  return conversacionDe(supabase, validarId(idFicha));
}

/** Escribir en la conversación de una ficha enviada (remitente o dueño). */
export async function comentar(idFicha: string, textoPedido: string): Promise<Mensaje> {
  const { supabase, uid } = await sesion();
  const id = validarId(idFicha);
  const texto = typeof textoPedido === "string" ? textoPedido.replace(/\s+/g, " ").trim() : "";
  if (!texto || texto.length > 2000) throw new Error("Dato inválido: mensaje");
  const { data, error } = await supabase
    .from("comments")
    .insert({ task_id: id, author_id: uid, body: texto })
    .select("id,task_id,author_id,kind,body,created_at")
    .single();
  falla("mandar el mensaje", error);
  // Al escribir, lo anterior ya se leyó.
  await marcarLeida(id);
  return filaAMensaje(data!);
}

/** Abrir la conversación la marca como leída. */
export async function marcarLeida(idFicha: string): Promise<void> {
  const { supabase, uid } = await sesion();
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
export async function darToque(idFicha: string): Promise<void> {
  const { supabase } = await sesion();
  const { error } = await supabase.rpc("dar_toque", { p_tarea: validarId(idFicha) });
  falla("dar el toque", error);
}

/** El dueño abre una ficha recibida: deja de ser nueva y el toque queda visto («Urge» sigue). */
export async function abrirRecibida(idFicha: string): Promise<void> {
  const { supabase, uid } = await sesion();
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
}

/** Mis avisos sin ver (public.mis_avisos()). */
export async function cargarAvisos(): Promise<Aviso[]> {
  const { supabase } = await sesion();
  const { data, error } = await supabase.rpc("mis_avisos");
  falla("leer los avisos", error);
  return ((Array.isArray(data) ? data : []) as FilaAviso[])
    .filter((f) => esTipoAviso(f.kind))
    .map((f) => ({
      id: f.id,
      tipo: f.kind as Aviso["tipo"],
      fichaId: f.task_id,
      actor: f.actor_id,
      texto: f.body,
      aCol: f.to_col ? validarColumna(f.to_col) : null,
      at: f.created_at,
      titulo: f.titulo,
    }));
}

/** «Marcar todo como visto». */
export async function marcarTodoVisto(): Promise<void> {
  const { supabase, uid } = await sesion();
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", uid).is("read_at", null);
  falla("marcar todo como visto", error);
}
