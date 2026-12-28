// Qué dice una página de sí misma (Open Graph), para la vista previa de una liga. Funciones puras.

export interface Meta {
  titulo: string;
  descripcion: string;
  imagen: string | null;
}

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", ndash: "–", mdash: "—", hellip: "…" };

function limpio(s: string, tope: number): string {
  const t = s
    .replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (todo, d, x, n) => {
      const c = d ? Number(d) : x ? parseInt(x, 16) : 0;
      if (n) return ENTIDADES[String(n).toLowerCase()] ?? todo;
      return c > 31 && c <= 0x10ffff ? String.fromCodePoint(c) : " ";
    })
    .replace(/\s+/g, " ")
    .trim();
  return t.length > tope ? `${t.slice(0, tope - 1).trimEnd()}…` : t;
}

export function leerMeta(html: string, base: string): Meta {
  const dice = new Map<string, string>();
  for (const [etiqueta] of html.matchAll(/<meta\s[^>]{1,4000}>/gi)) {
    const a = new Map<string, string>();
    for (const m of etiqueta.matchAll(/([a-z:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) a.set(m[1].toLowerCase(), m[2] ?? m[3] ?? m[4] ?? "");
    const clave = (a.get("property") ?? a.get("name") ?? "").toLowerCase();
    const valor = a.get("content") ?? "";
    if (clave && valor.trim() && !dice.has(clave)) dice.set(clave, valor);
  }
  const primero = (...claves: string[]) => claves.map((c) => dice.get(c)).find(Boolean) ?? "";
  const titulo = primero("og:title", "twitter:title") || (/<title[^>]*>([\s\S]{0,2000}?)<\/title>/i.exec(html)?.[1] ?? "");
  const imagen = limpio(primero("og:image:secure_url", "og:image", "og:image:url", "twitter:image", "twitter:image:src"), 4000);
  const direccion = imagen && URL.canParse(imagen, base) ? new URL(imagen, base) : null;
  return {
    titulo: limpio(titulo, 160),
    descripcion: limpio(primero("og:description", "twitter:description", "description"), 200),
    imagen: direccion && /^https?:$/.test(direccion.protocol) ? direccion.href : null,
  };
}

/** Lo que pide entrar con cuenta no dice su nombre: se dice qué es. */
export function nombreConocido(url: string): string | null {
  const { hostname, pathname } = new URL(url);
  if (hostname === "docs.google.com") {
    if (pathname.startsWith("/document")) return "Documento de Google";
    if (pathname.startsWith("/spreadsheets")) return "Hoja de cálculo de Google";
    if (pathname.startsWith("/presentation")) return "Presentación de Google";
    if (pathname.startsWith("/forms")) return "Formulario de Google";
  }
  if (hostname === "drive.google.com") return pathname.includes("/folders/") ? "Carpeta de Drive" : "Archivo de Drive";
  if (hostname === "meet.google.com") return "Reunión de Google Meet";
  return null;
}

/** «https://sitio.com/docs/Brief%20final.pdf» → «Brief final.pdf». */
export function nombreEnRuta(url: string): string {
  const ultimo = new URL(url).pathname.split("/").filter(Boolean).at(-1) ?? "";
  try {
    return decodeURIComponent(ultimo).slice(0, 160);
  } catch {
    return ultimo.slice(0, 160);
  }
}
