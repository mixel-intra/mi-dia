// A quién se le puede dar permiso de usar Mi día: solo a Claude. Con el registro dinámico de
// Supabase cualquiera podría registrar una app con un nombre que parezca de confianza; por eso la
// pantalla de permiso revisa a dónde regresaría el código y solo acepta las direcciones de Claude
// (claude.ai, claude.com) y las de Claude Code en la propia computadora (localhost).

const CLAUDE_WEB = new Set(["claude.ai", "claude.com"]);
/** Claude en la web regresa a /api/mcp/auth_callback. */
const RUTA_DE_CLAUDE = "/api/mcp/";
const COMPUTADORA_LOCAL = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * El id de una solicitud de permiso de Supabase. supabase-js lo pega tal cual en la ruta de su API,
 * así que solo se aceptan letras, números, «-» y «_» (nada de «/» ni «..»).
 */
export function idDeSolicitud(valor: unknown): string | null {
  return typeof valor === "string" && /^[A-Za-z0-9_-]{1,256}$/.test(valor) ? valor : null;
}

export function esRegresoDeClaude(redireccion: string | null | undefined): boolean {
  if (!redireccion) return false;
  let url: URL;
  try {
    url = new URL(redireccion);
  } catch {
    return false;
  }
  if (url.username || url.password) return false;
  if (url.protocol === "https:" && CLAUDE_WEB.has(url.hostname)) return url.pathname.startsWith(RUTA_DE_CLAUDE);
  return url.protocol === "http:" && COMPUTADORA_LOCAL.has(url.hostname);
}
