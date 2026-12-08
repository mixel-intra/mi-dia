// A quién se le puede dar permiso de usar Mi día: a Claude y a Muse (decisiones 115 y 189). Con el
// registro dinámico de Supabase cualquiera podría registrar una app con un nombre que parezca de
// confianza; por eso la pantalla de permiso revisa a dónde regresaría el código y solo acepta las
// direcciones de Claude (claude.ai, claude.com), las de Claude Code en la propia computadora
// (localhost) y la de Muse, el agente de Meta (agent.meta.ai). El nombre que se muestra sale de esa
// dirección, no del nombre con el que la app se registró.

export type AppPermitida = "Claude" | "Muse";

const CLAUDE_WEB = new Set(["claude.ai", "claude.com"]);
/** Claude en la web regresa a /api/mcp/auth_callback. */
const RUTA_DE_CLAUDE = "/api/mcp/";
const COMPUTADORA_LOCAL = new Set(["localhost", "127.0.0.1", "[::1]"]);
/** Muse regresa a agent.meta.ai; la ruta exacta no se conoce, así que vale cualquiera de ese sitio. */
const MUSE = "agent.meta.ai";

/**
 * El id de una solicitud de permiso de Supabase. supabase-js lo pega tal cual en la ruta de su API,
 * así que solo se aceptan letras, números, «-» y «_» (nada de «/» ni «..»).
 */
export function idDeSolicitud(valor: unknown): string | null {
  return typeof valor === "string" && /^[A-Za-z0-9_-]{1,256}$/.test(valor) ? valor : null;
}

/** A qué app permitida regresaría el código, o null si a ninguna. */
export function appDeRegreso(redireccion: string | null | undefined): AppPermitida | null {
  if (!redireccion) return null;
  let url: URL;
  try {
    url = new URL(redireccion);
  } catch {
    return null;
  }
  if (url.username || url.password) return null;
  if (url.protocol === "https:" && CLAUDE_WEB.has(url.hostname)) {
    return url.pathname.startsWith(RUTA_DE_CLAUDE) ? "Claude" : null;
  }
  if (url.protocol === "https:" && url.hostname === MUSE) return "Muse";
  return url.protocol === "http:" && COMPUTADORA_LOCAL.has(url.hostname) ? "Claude" : null;
}

export function esRegresoPermitido(redireccion: string | null | undefined): boolean {
  return appDeRegreso(redireccion) !== null;
}
