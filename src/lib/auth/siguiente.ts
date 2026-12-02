// A dónde regresar después de entrar con Google. Lo usa la pantalla de permiso del conector de
// Claude (/oauth/consent): si llegas sin sesión, el proxy te manda a /login y, al entrar, vuelves
// a la misma pantalla. Solo se acepta una ruta de esta misma app, para que nadie pueda usar el
// login para mandarte a otro sitio.

/** Las rutas a las que se puede volver después de entrar. */
const PREFIJOS_PERMITIDOS = ["/oauth/"];

export function rutaSiguiente(valor: string | null | undefined): string | null {
  if (typeof valor !== "string" || valor.length > 2000) return null;
  // Una ruta absoluta de esta app: «/algo», nunca «//otro.sitio» ni «/\otro.sitio».
  if (!valor.startsWith("/") || valor.startsWith("//") || valor.startsWith("/\\")) return null;
  if (/[\u0000-\u001f\\]/.test(valor)) return null;
  let url: URL;
  try {
    url = new URL(valor, "https://midia.local");
  } catch {
    return null;
  }
  if (url.origin !== "https://midia.local") return null;
  if (!PREFIJOS_PERMITIDOS.some((p) => url.pathname.startsWith(p))) return null;
  return `${url.pathname}${url.search}`;
}
