// Adjuntos y ligas (docs/02, sección 38). Funciones puras: qué cabe, cómo se nombra y qué ligas
// trae un texto. Los archivos viven en Storage (*_adjuntos_y_ligas.sql).

/** Lo mismo que el tope del espacio «adjuntos» en Storage. */
export const TOPE_DE_ARCHIVO = 10 * 1024 * 1024;
export const ARCHIVOS_A_LA_VEZ = 10;
/** El lado más largo de una foto y de su miniatura. */
export const LADO_DE_FOTO = 2000;
export const LADO_DE_MINIATURA = 560;

export interface Archivo {
  id: string;
  nombre: string;
  mime: string;
  bytes: number;
  ancho: number | null;
  alto: number | null;
  url: string;
  /** Miniatura: la foto en chico o la primera página del PDF. */
  chica: string | null;
  /** Quién lo subió. */
  de?: string;
  /** Cuándo llegó (ISO, UTC). */
  at?: string;
  /** De 0 a 1 mientras se sube. */
  avance?: number;
}

export interface Liga {
  url: string;
  titulo: string;
  descripcion: string;
  imagen: string | null;
}

/** Preparado en el navegador, todavía sin subir. */
export interface ArchivoListo {
  blob: Blob;
  mini: Blob | null;
  nombre: string;
  mime: string;
  ancho: number | null;
  alto: number | null;
}
export interface LigaLista {
  url: string;
  titulo: string;
  descripcion: string;
  mini: Blob | null;
}

/** Ya en Storage: lo que se le dice a la base. */
export interface ArchivoSubido {
  ruta: string;
  miniatura: string | null;
  nombre: string;
  mime: string;
  ancho: number | null;
  alto: number | null;
}
export interface LigaSubida {
  url: string;
  titulo: string;
  descripcion: string;
  miniatura: string | null;
}

const FOTOS: readonly string[] = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const esFoto = (a: Pick<Archivo, "mime">) => FOTOS.includes(a.mime);
export const esPdf = (a: Pick<Archivo, "mime">) => a.mime === "application/pdf";
/** Lo demás se descarga: nunca se abre como página. */
export const seAbre = (a: Pick<Archivo, "mime">) => esFoto(a) || esPdf(a);

/** Para descargarlo: lo que está en Storage lo pide así; lo que apenas subí ya está aquí. */
export const paraBajar = (url: string) => (url.startsWith("/api/archivo/") ? `${url}?v=baja` : url);

/** Lo que dice el mensaje si no se escribió nada con el archivo. */
export const textoDeArchivo = (a: Pick<Archivo, "mime" | "nombre">) => (esFoto(a) ? "Foto" : a.nombre);

export function extension(nombre: string): string {
  const m = /\.([a-z0-9]{1,5})$/i.exec(nombre);
  return m ? m[1].toUpperCase() : "";
}

const TIPOS: Record<string, string> = {
  JPG: "image/jpeg",
  JPEG: "image/jpeg",
  PNG: "image/png",
  WEBP: "image/webp",
  GIF: "image/gif",
  PDF: "application/pdf",
  TXT: "text/plain",
  MD: "text/markdown",
  CSV: "text/csv",
};
/** El tipo de un archivo que no eligió un navegador (lo manda Claude). Lo desconocido solo se descarga. */
export const tipoPorNombre = (nombre: string) => TIPOS[extension(nombre)] ?? "application/octet-stream";

export function pesoCorto(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / 1024 / 1024;
  return `${mb < 10 ? Math.round(mb * 10) / 10 : Math.round(mb)} MB`;
}

export function avisoDePeso(nombre: string, bytes: number): string {
  const corto = nombre.length > 28 ? `${nombre.slice(0, 18)}…${nombre.slice(-8)}` : nombre;
  // Hacia arriba: «pesa 10 MB y el tope es 10 MB» no se entendería.
  return `«${corto}» pesa ${Math.ceil(bytes / 1024 / 1024)} MB y el tope es 10 MB. Súbelo a WeTransfer o Drive y pega la liga.`;
}

// ── Ligas ──

// «https://…», «www.…» o «we.tl/algo» (sin https pide una diagonal, para no confundir «listo.va»).
const LIGA = /(?:https?:\/\/|www\.)[^\s<>"]+|(?<![\p{L}\p{N}@./-])(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s<>"]*/giu;

function sinCola(s: string): string {
  let t = s;
  for (;;) {
    const u = t.at(-1) ?? "";
    if (/[.,;:!?'»”…*]/.test(u) || (u === ")" && !t.includes("("))) t = t.slice(0, -1);
    else return t;
  }
}

/** El texto en trozos; los que son liga llevan su dirección. */
export function trozos(texto: string): { texto: string; url?: string }[] {
  const salida: { texto: string; url?: string }[] = [];
  let desde = 0;
  for (const m of texto.matchAll(LIGA)) {
    const dice = sinCola(m[0]);
    const url = /^https?:\/\//i.test(dice) ? dice : `https://${dice}`;
    if (!URL.canParse(url) || !new URL(url).hostname.includes(".")) continue;
    if (m.index > desde) salida.push({ texto: texto.slice(desde, m.index) });
    salida.push({ texto: dice, url });
    desde = m.index + dice.length;
  }
  if (desde < texto.length) salida.push({ texto: texto.slice(desde) });
  return salida;
}

export const primeraLiga = (texto: string): string | null => trozos(texto).find((t) => t.url)?.url ?? null;

export function sitioDe(url: string): string {
  return URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, "") : "";
}

/** Una dirección larga en un renglón: «drive.google.com/file/d/1a2b…». */
export function ligaCorta(texto: string): string {
  const s = texto.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
  return s.length > 42 ? `${s.slice(0, 41)}…` : s;
}
