// Grupos, chats fijos, no molestar y ocupado (docs/02, sección 57) contra la base. Lo comparten la
// página y el conector. Quién puede qué lo decide la base (*_grupos.sql); aquí se valida lo que llega.

import { textoDeArchivo } from "./adjuntos";
import { limpiarMensaje, MOVIMIENTO_VACIO, type Movimiento } from "./chats";
import type { MensajeNuevo } from "./delegar";
import { validarId } from "./filas";
import { arrobas, limpiarGrupo, partirArrobas, SIN_LADO, type Grupo, type HechoDeGrupo, type Lado, type Ocupado } from "./grupos";
import type { RatoOcupado } from "./calendario";
import type { Sesion } from "./nucleo";
import { validarArchivo, validarLiga } from "./nucleo-adjuntos";
import { validarNota } from "./nucleo-delegar";

function falla(que: string, error: { message: string } | null): void {
  if (error) throw new Error(`No se pudo ${que}: ${error.message}`);
}
const validarIds = (ids: unknown, tope: number): string[] => {
  if (!Array.isArray(ids) || ids.length > tope) throw new Error("Dato inválido: lista");
  return ids.map(validarId);
};
const validarNombre = (nombre: unknown): string => {
  const limpio = typeof nombre === "string" ? limpiarGrupo(nombre) : "";
  if (!limpio) throw new Error("Dato inválido: nombre del grupo");
  return limpio;
};

/** Mis grupos, con su gente en el orden en que entró, y lo que solo veo yo. */
export async function misGrupos({ supabase, uid }: Sesion): Promise<{ grupos: Grupo[]; lado: Lado }> {
  const [g, m, p] = await Promise.all([
    supabase.from("groups").select("id,name,photo").order("created_at").returns<{ id: string; name: string; photo: string | null }[]>(),
    supabase.from("group_members").select("group_id,user_id").order("joined_at").order("user_id").returns<{ group_id: string; user_id: string }[]>(),
    supabase.from("chat_prefs").select("pinned,muted,calm_until").eq("user_id", uid).maybeSingle<{ pinned: string[]; muted: string[]; calm_until: string | null }>(),
  ]);
  falla("leer los grupos", g.error ?? m.error ?? p.error);
  return {
    grupos: (g.data ?? []).map((f) => ({ id: f.id, nombre: f.name, foto: f.photo, miembros: (m.data ?? []).filter((x) => x.group_id === f.id).map((x) => x.user_id) })),
    lado: p.data ? { fijos: p.data.pinned, callados: p.data.muted, calmaHasta: p.data.calm_until } : SIN_LADO,
  };
}

export async function crearGrupo({ supabase, uid }: Sesion, g: Grupo): Promise<void> {
  const personas = validarIds(g?.miembros, 200).filter((x) => x !== uid);
  const { error } = await supabase.rpc("crear_grupo", { p_id: validarId(g.id), p_nombre: validarNombre(g.nombre), p_personas: personas });
  falla("crear el grupo", error);
}

export async function nombrarGrupo({ supabase }: Sesion, id: string, nombre: string): Promise<void> {
  const { error } = await supabase.rpc("nombrar_grupo", { p_grupo: validarId(id), p_nombre: validarNombre(nombre) });
  falla("cambiar el nombre", error);
}

export async function ponerFotoDeGrupo({ supabase }: Sesion, id: string, foto: string | null): Promise<void> {
  if (foto !== null && (typeof foto !== "string" || !foto.startsWith("data:image/jpeg;base64,") || foto.length > 120000)) throw new Error("Dato inválido: foto");
  const { error } = await supabase.rpc("poner_foto_de_grupo", { p_grupo: validarId(id), p_foto: foto });
  falla("cambiar la foto", error);
}

export async function agregarAlGrupo({ supabase }: Sesion, id: string, personas: string[]): Promise<void> {
  const { error } = await supabase.rpc("agregar_al_grupo", { p_grupo: validarId(id), p_personas: validarIds(personas, 200) });
  falla("agregar al grupo", error);
}

export async function salirDelGrupo({ supabase }: Sesion, id: string): Promise<void> {
  const { error } = await supabase.rpc("salir_del_grupo", { p_grupo: validarId(id) });
  falla("salir del grupo", error);
}

export async function ponerLado({ supabase, uid }: Sesion, l: Lado): Promise<void> {
  const hasta = l?.calmaHasta ?? null;
  if (hasta !== null && (typeof hasta !== "string" || Number.isNaN(Date.parse(hasta)))) throw new Error("Dato inválido: hora");
  const { error } = await supabase.from("chat_prefs").upsert({ user_id: uid, pinned: validarIds(l?.fijos, 500), muted: validarIds(l?.callados, 500), calm_until: hasta });
  falla("guardar tus chats", error);
}

/** Los chats de mis grupos (public.mis_grupos_chat()). */
export async function chatDeGrupos({ supabase }: Sesion): Promise<Movimiento[]> {
  const { data, error } = await supabase.rpc("mis_grupos_chat");
  falla("leer los grupos", error);
  type Fila = { id: string; grupo_id: string; autor_id: string; texto: string; creado: string; responde_a: string | null; segundos: number | null; destacado: boolean; sin_leer: boolean; hecho: HechoDeGrupo | null };
  return ((Array.isArray(data) ? data : []) as Fila[]).map((f) => ({
    ...MOVIMIENTO_VACIO,
    id: f.id,
    tipo: f.hecho ? "grupo" : "mensaje",
    otro: f.grupo_id,
    autor: f.autor_id,
    texto: f.texto,
    at: f.creado,
    respondeA: f.responde_a,
    voz: f.segundos,
    destacado: f.destacado === true,
    sinLeer: f.sin_leer === true,
    ...(f.hecho ? { hecho: f.hecho } : {}),
  }));
}

/** A quién etiqueta un texto, con los nombres de la gente del grupo. */
async function etiquetados({ supabase, uid }: Sesion, grupo: string, texto: string): Promise<string[]> {
  if (!texto.includes("@")) return [];
  const { data, error } = await supabase.from("group_members").select("user_id,users(name)").eq("group_id", grupo).returns<{ user_id: string; users: { name: string } | null }[]>();
  // Sin saber a quién, el mensaje sale igual: quien lo tenga en silencio lo ve al entrar.
  if (error) console.error("No se pudo ver a quién etiqueta", error);
  const nombres = new Map((data ?? []).map((f) => [f.user_id, f.users?.name ?? ""]));
  const partes = partirArrobas(texto, arrobas([...nombres.keys()], (id) => nombres.get(id)!));
  return [...new Set(partes.flatMap((p) => (p.id && p.id !== uid ? [p.id] : [])))];
}

export async function escribirEnGrupo(sesion: Sesion, idGrupo: string, m: MensajeNuevo): Promise<{ id: string; at: string }> {
  const grupo = validarId(idGrupo);
  const nota = m?.nota ? validarNota(m.nota) : null;
  const archivo = m?.archivo ? validarArchivo(m.archivo) : null;
  const liga = m?.liga ? validarLiga(m.liga) : null;
  const texto = (typeof m?.texto === "string" ? limpiarMensaje(m.texto) : "") || (archivo ? textoDeArchivo(archivo) : "");
  if (!nota && (!texto || texto.length > 2000)) throw new Error("Dato inválido: mensaje");
  const { data, error } = await sesion.supabase
    .rpc("escribir_en_grupo", {
      p_grupo: grupo,
      p_texto: nota ? null : texto,
      p_responde: m.respondeA ? validarId(m.respondeA) : null,
      p_etiqueta: nota ? [] : await etiquetados(sesion, grupo, texto),
      ...(nota ? { p_audio: nota.audio, p_mime: nota.mime, p_segundos: nota.segundos } : {}),
      ...(archivo ? { p_archivo: archivo } : {}),
      ...(liga ? { p_liga: liga } : {}),
    })
    .single<{ id: string; created_at: string }>();
  falla("mandar el mensaje", error);
  return { id: data!.id, at: data!.created_at };
}

export async function leerGrupo({ supabase }: Sesion, id: string): Promise<void> {
  const { error } = await supabase.rpc("leer_grupo", { p_grupo: validarId(id) });
  falla("marcar como leído", error);
}

/** Quién está ocupado ahora, y hasta cuándo. Nunca de qué es. */
export async function ocupados({ supabase }: Sesion): Promise<Record<string, Ocupado>> {
  const { data, error } = await supabase.rpc("ocupados");
  falla("ver quién está ocupado", error);
  return Object.fromEntries(((Array.isArray(data) ? data : []) as { persona_id: string; que: Ocupado["que"]; hasta: string }[]).map((f) => [f.persona_id, { que: f.que, hasta: f.hasta }]));
}

/** Mis ratos ocupados de hoy: solo las horas. */
export async function ponerOcupado({ supabase }: Sesion, dia: string, ratos: RatoOcupado[]): Promise<void> {
  if (typeof dia !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dia) || !Array.isArray(ratos)) throw new Error("Dato inválido: ratos");
  const { error } = await supabase.rpc("poner_ocupado", { p_dia: dia, p_ratos: ratos.map((r) => ({ que: r.que, de: r.de, a: r.a })) });
  falla("guardar tus ratos ocupados", error);
}
