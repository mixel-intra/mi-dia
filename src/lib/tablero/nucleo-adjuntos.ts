import "server-only";

// Adjuntos (docs/02, sección 38). El archivo va directo del navegador a Storage con un permiso de
// un solo uso; aquí se da ese permiso y se guarda de quién es. La base revisa todo lo demás.

import { randomUUID } from "node:crypto";
import type { Archivo, ArchivoSubido, Liga, LigaSubida } from "./adjuntos";
import { validarId } from "./filas";
import type { Sesion } from "./nucleo";

const ESPACIO = "adjuntos";

/** Un lugar para subir un archivo: su ruta y la dirección con permiso (dura 2 horas). */
export async function prepararSubida({ supabase, uid }: Sesion): Promise<{ ruta: string; url: string }> {
  const ruta = `${uid}/${randomUUID()}`;
  const { data, error } = await supabase.storage.from(ESPACIO).createSignedUploadUrl(ruta);
  if (error) throw new Error(`No se pudo preparar la subida: ${error.message}`);
  return { ruta, url: data.signedUrl };
}

/** Un texto que se guarda como archivo (lo escribió Claude). Regresa su ruta. */
export async function subirTexto({ supabase, uid }: Sesion, contenido: string): Promise<string> {
  const ruta = `${uid}/${randomUUID()}`;
  // Nunca como página: siempre se descarga.
  const { error } = await supabase.storage.from(ESPACIO).upload(ruta, new Blob([contenido]), { contentType: "application/octet-stream" });
  if (error) throw new Error(`No se pudo subir el archivo: ${error.message}`);
  return ruta;
}

const RUTA = /^[0-9a-f-]{36}\/[0-9a-f-]{36}$/;
const lado = (n: unknown) => (typeof n === "number" && n >= 1 && n <= 20_000 ? Math.round(n) : null);

function validarRuta(r: unknown): string {
  if (typeof r !== "string" || !RUTA.test(r)) throw new Error("Dato inválido: archivo");
  return r;
}

export function validarArchivo(a: ArchivoSubido): ArchivoSubido {
  const nombre = typeof a?.nombre === "string" ? a.nombre.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 200) : "";
  const mime = typeof a?.mime === "string" && /^[\w.+-]+\/[\w.+-]+$/.test(a.mime) ? a.mime.slice(0, 120) : "application/octet-stream";
  if (!nombre) throw new Error("Dato inválido: archivo");
  return { ruta: validarRuta(a.ruta), miniatura: a.miniatura ? validarRuta(a.miniatura) : null, nombre, mime, ancho: lado(a.ancho), alto: lado(a.alto) };
}

export function validarLiga(l: LigaSubida): LigaSubida {
  const titulo = typeof l?.titulo === "string" ? l.titulo.trim().slice(0, 200) : "";
  if (!titulo || typeof l.url !== "string" || l.url.length > 2000 || !/^https?:\/\//i.test(l.url)) throw new Error("Dato inválido: liga");
  return { url: l.url, titulo, descripcion: String(l.descripcion ?? "").slice(0, 300), miniatura: l.miniatura ? validarRuta(l.miniatura) : null };
}

interface FilaArchivo {
  id: string;
  comment_id: string | null;
  uploaded_by: string;
  name: string;
  mime: string;
  bytes: number;
  width: number | null;
  height: number | null;
  thumb: string | null;
  created_at: string;
}
const CAMPOS = "id,comment_id,uploaded_by,name,mime,bytes,width,height,thumb,created_at";

const filaAArchivo = (f: FilaArchivo): Archivo => ({
  id: f.id,
  nombre: f.name,
  mime: f.mime,
  bytes: f.bytes,
  ancho: f.width,
  alto: f.height,
  // La sesión decide quién entra (src/app/api/archivo).
  url: `/api/archivo/${f.id}`,
  chica: f.thumb ? `/api/archivo/${f.id}?v=chica` : null,
  de: f.uploaded_by,
  at: f.created_at,
});

/** Lo que traen mis mensajes, por mensaje. Si falla, el chat se lee igual, sin adjuntos. */
export async function adjuntosDelChat({ supabase }: Sesion): Promise<Map<string, { archivo?: Archivo; liga?: Liga }>> {
  const [a, l] = await Promise.all([
    supabase.from("attachments").select(CAMPOS).not("comment_id", "is", null).order("created_at", { ascending: false }).limit(1000).returns<FilaArchivo[]>(),
    supabase
      .from("link_previews")
      .select("comment_id,url,title,description,thumb")
      .order("created_at", { ascending: false })
      .limit(1000)
      .returns<{ comment_id: string; url: string; title: string; description: string; thumb: string | null }[]>(),
  ]);
  if (a.error ?? l.error) console.error("No se pudieron leer los adjuntos", a.error ?? l.error);
  const m = new Map<string, { archivo?: Archivo; liga?: Liga }>();
  for (const f of a.data ?? []) m.set(f.comment_id!, { archivo: filaAArchivo(f) });
  for (const f of l.data ?? [])
    m.set(f.comment_id, { ...m.get(f.comment_id), liga: { url: f.url, titulo: f.title, descripcion: f.description, imagen: f.thumb ? `/api/archivo/${f.comment_id}?v=liga` : null } });
  return m;
}

export async function archivosDeFicha({ supabase }: Sesion, idFicha: string): Promise<Archivo[]> {
  const { data, error } = await supabase.from("attachments").select(CAMPOS).eq("task_id", validarId(idFicha)).order("created_at").returns<FilaArchivo[]>();
  if (error) throw new Error(`No se pudieron leer los archivos: ${error.message}`);
  return (data ?? []).map(filaAArchivo);
}

/** Lo que traen varias fichas: para el perfil de una persona. */
export async function archivosDeFichas({ supabase }: Sesion, ids: string[]): Promise<Archivo[]> {
  if (!Array.isArray(ids) || !ids.length) return [];
  const { data, error } = await supabase.from("attachments").select(CAMPOS).in("task_id", ids.slice(0, 200).map(validarId)).order("created_at", { ascending: false }).limit(500).returns<FilaArchivo[]>();
  if (error) throw new Error(`No se pudieron leer los archivos: ${error.message}`);
  return (data ?? []).map(filaAArchivo);
}

export async function adjuntarAFicha(sesion: Sesion, idFicha: string, archivo: ArchivoSubido): Promise<Archivo> {
  const { data: id, error } = await sesion.supabase.rpc("adjuntar_a_ficha", { p_tarea: validarId(idFicha), p_archivo: validarArchivo(archivo) });
  if (error) throw new Error(`No se pudo adjuntar: ${error.message}`);
  const { data, error: e2 } = await sesion.supabase.from("attachments").select(CAMPOS).eq("id", id).single<FilaArchivo>();
  if (e2) throw new Error(`No se pudo leer el archivo: ${e2.message}`);
  return filaAArchivo(data);
}

export async function quitarArchivo({ supabase }: Sesion, idArchivo: string): Promise<void> {
  const { error } = await supabase.rpc("quitar_archivo", { p_archivo: validarId(idArchivo) });
  if (error) throw new Error(`No se pudo quitar: ${error.message}`);
}

/** Borra de Storage lo que subí y ya nadie usa (la base no puede: solo su API borra el archivo). */
export async function limpiarArchivos({ supabase }: Sesion): Promise<void> {
  const { data, error } = await supabase.rpc("archivos_sueltos");
  if (error) throw new Error(`No se pudo limpiar: ${error.message}`);
  const rutas = (Array.isArray(data) ? data : []) as string[];
  if (!rutas.length) return;
  const { error: e2 } = await supabase.storage.from(ESPACIO).remove(rutas);
  if (e2) throw new Error(`No se pudo limpiar: ${e2.message}`);
}

/** La dirección temporal de un archivo, o nulo si no existe o no me toca. `chica`: su miniatura; `liga`: la imagen de una vista previa. */
export async function direccionDe({ supabase }: Pick<Sesion, "supabase">, id: string, cual: "archivo" | "chica" | "liga" | "baja", segundos: number): Promise<string | null> {
  let ruta: string | null = null;
  let descarga: string | undefined;
  if (cual === "liga") {
    const { data } = await supabase.from("link_previews").select("thumb").eq("comment_id", validarId(id)).maybeSingle<{ thumb: string | null }>();
    ruta = data?.thumb ?? null;
  } else {
    const { data } = await supabase.from("attachments").select("path,thumb,name,mime").eq("id", validarId(id)).maybeSingle<{ path: string; thumb: string | null; name: string; mime: string }>();
    ruta = (cual === "chica" ? data?.thumb : data?.path) ?? null;
    if (data && (cual === "baja" || (cual === "archivo" && !/^(image\/(jpeg|png|webp|gif)|application\/pdf)$/.test(data.mime)))) descarga = data.name;
  }
  if (!ruta) return null;
  const { data } = await supabase.storage.from(ESPACIO).createSignedUrl(ruta, segundos, descarga ? { download: descarga } : undefined);
  return data?.signedUrl ?? null;
}
