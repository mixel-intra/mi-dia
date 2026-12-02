// A quién se le puede dar permiso de usar Mi día: solo a Claude. Con el registro dinámico de
// Supabase cualquiera podría registrar una app con un nombre que parezca de confianza; por eso la
// pantalla de permiso revisa a dónde regresaría el código y solo acepta las direcciones de Claude
// (claude.ai, claude.com) y las de Claude Code en la propia computadora (localhost).

const CLAUDE_WEB = new Set(["claude.ai", "claude.com"]);
const COMPUTADORA_LOCAL = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function esRegresoDeClaude(redireccion: string | null | undefined): boolean {
  if (!redireccion) return false;
  let url: URL;
  try {
    url = new URL(redireccion);
  } catch {
    return false;
  }
  if (url.username || url.password) return false;
  if (url.protocol === "https:" && CLAUDE_WEB.has(url.hostname)) return true;
  return url.protocol === "http:" && COMPUTADORA_LOCAL.has(url.hostname);
}
