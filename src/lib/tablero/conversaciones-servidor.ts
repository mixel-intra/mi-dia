import "server-only";

// Lecturas de la conversación y de lo enviado, con la sesión de quien entra (pasan por RLS).
// Las usan la página (al cargar) y las acciones de delegar.

import type { SupabaseClient } from "@supabase/supabase-js";
import { contarNoLeidos, marcarVistos, type Conversacion, type Enviado, type Mensaje } from "./delegar";
import type { ColumnaId } from "./tipos";

type Supabase = SupabaseClient;

interface FilaComentario {
  id: string;
  task_id: string;
  author_id: string;
  kind: "message" | "nudge";
  body: string;
  created_at: string;
  /** La nota de voz del mensaje, si es una (uno a uno; PostgREST la da como objeto o lista). */
  voice_notes?: { seconds: number } | { seconds: number }[] | null;
}

/** Lo que se pide de cada comentario, con la duración de su nota de voz si la tiene. */
export const CAMPOS_COMENTARIO = "id,task_id,author_id,kind,body,created_at,voice_notes(seconds)";

export function filaAMensaje(c: FilaComentario): Mensaje {
  const nota = Array.isArray(c.voice_notes) ? c.voice_notes[0] : c.voice_notes;
  const mensaje: Mensaje = { id: c.id, autor: c.author_id, tipo: c.kind, texto: c.body, at: c.created_at };
  return nota ? { ...mensaje, voz: nota.seconds } : mensaje;
}

async function comentariosDe(supabase: Supabase, ids: string[]) {
  const { data, error } = await supabase
    .from("comments")
    .select(CAMPOS_COMENTARIO)
    .in("task_id", ids)
    .order("created_at")
    .returns<FilaComentario[]>();
  if (error) throw new Error(`No se pudo leer la conversación: ${error.message}`);
  const porFicha = new Map<string, Mensaje[]>();
  for (const c of data ?? []) porFicha.set(c.task_id, [...(porFicha.get(c.task_id) ?? []), filaAMensaje(c)]);
  return porFicha;
}

async function leidoHasta(supabase: Supabase, uid: string, ids: string[]) {
  const { data } = await supabase
    .from("comment_reads")
    .select("task_id,last_read_at")
    .eq("user_id", uid)
    .in("task_id", ids)
    .returns<{ task_id: string; last_read_at: string }[]>();
  return new Map((data ?? []).map((r) => [r.task_id, r.last_read_at]));
}

/** Para las fichas que me enviaron: mensajes, no leídos y si hay un toque activo («Urge»). */
export async function conversacionesRecibidas(supabase: Supabase, uid: string, ids: string[]): Promise<Record<string, Conversacion>> {
  if (!ids.length) return {};
  const [mensajes, leidos, toques] = await Promise.all([
    comentariosDe(supabase, ids),
    leidoHasta(supabase, uid, ids),
    supabase
      .from("nudges")
      .select("task_id,from_user,seen_at")
      .eq("to_user", uid)
      .is("cleared_at", null)
      .in("task_id", ids)
      .returns<{ task_id: string; from_user: string; seen_at: string | null }[]>(),
  ]);
  const salida: Record<string, Conversacion> = {};
  for (const id of ids) {
    const lista = mensajes.get(id) ?? [];
    const activos = (toques.data ?? []).filter((t) => t.task_id === id);
    salida[id] = {
      total: lista.filter((m) => m.tipo === "message").length,
      noLeidos: contarNoLeidos(lista, uid, leidos.get(id) ?? null),
      urgePor: activos[0]?.from_user ?? null,
      urgeSinVer: activos.some((t) => t.seen_at === null),
    };
  }
  return salida;
}

interface FilaEnviado {
  id: string;
  owner_id: string;
  title: string;
  col: ColumnaId;
  since_on: string;
  done_on: string | null;
  sent_at: string;
  status_text: string;
  status_at: string | null;
  progress: number | null;
  needs_ok?: boolean | null;
  ok_at?: string | null;
  pedida?: boolean | null;
  progress_from?: number | null;
  progress_from_on?: string | null;
  label_id?: string | null;
  notes?: string | null;
  due_on?: string | null;
}

/** Todo lo que envié, dondequiera que lo tengan (public.enviados()), con su conversación. */
export async function enviadosDe(supabase: Supabase, uid: string): Promise<Enviado[]> {
  const { data, error } = await supabase.rpc("enviados");
  if (error) throw new Error(`No se pudo leer lo enviado: ${error.message}`);
  const filas = (Array.isArray(data) ? data : []) as FilaEnviado[];
  if (!filas.length) return [];
  const ids = filas.map((f) => f.id);
  const [mensajes, leidos, toques, vistos] = await Promise.all([
    comentariosDe(supabase, ids),
    leidoHasta(supabase, uid, ids),
    supabase
      .from("nudges")
      .select("task_id,local_day,cleared_at")
      .eq("from_user", uid)
      .in("task_id", ids)
      .returns<{ task_id: string; local_day: string; cleared_at: string | null }[]>(),
    supabase
      .from("sent_views")
      .select("task_id,seen_col")
      .eq("user_id", uid)
      .in("task_id", ids)
      .returns<{ task_id: string; seen_col: ColumnaId }[]>(),
  ]);
  const visto = new Map((vistos.data ?? []).map((v) => [v.task_id, v.seen_col]));
  return filas.map((f) => {
    const lista = mensajes.get(f.id) ?? [];
    const mios = (toques.data ?? []).filter((t) => t.task_id === f.id);
    const ultimo = mios.map((t) => t.local_day).sort().at(-1) ?? null;
    return {
      id: f.id,
      para: f.owner_id,
      title: f.title,
      col: f.col,
      sinceOn: f.since_on,
      doneOn: f.done_on,
      sentAt: f.sent_at,
      statusText: f.status_text ?? "",
      statusAt: f.status_at,
      progress: f.progress,
      mensajes: lista.filter((m) => m.tipo === "message").length,
      noLeidos: contarNoLeidos(lista, uid, leidos.get(f.id) ?? null),
      toqueDia: ultimo,
      toqueActivo: mios.some((t) => t.cleared_at === null),
      vistoCol: visto.get(f.id) ?? null,
      pideOk: f.needs_ok === true,
      okAt: f.ok_at ?? null,
      ...(f.pedida === true ? { pedida: true } : {}),
      progressFrom: f.progress_from ?? null,
      progressFromOn: f.progress_from_on ?? null,
      tagId: f.label_id ?? null,
      notes: f.notes ?? "",
      dueOn: f.due_on ?? null,
    };
  });
}

/** La conversación completa de una ficha (enviada o recibida), de la más vieja a la más nueva. */
export async function conversacionDe(supabase: Supabase, id: string): Promise<Mensaje[]> {
  const [mensajes, visto, sesion] = await Promise.all([
    comentariosDe(supabase, [id]),
    supabase.rpc("visto_hasta", { p_tarea: id }),
    supabase.auth.getUser(),
  ]);
  const yo = sesion.data.user?.id;
  const lista = mensajes.get(id) ?? [];
  // Sin la función (base sin migrar) o sin sesión, la conversación va igual, sin «Visto».
  return yo && !visto.error ? marcarVistos(lista, yo, (visto.data as string | null) ?? null) : lista;
}
