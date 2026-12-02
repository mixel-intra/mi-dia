// Cómo se presenta el conector ante Claude (MCP, autorización OAuth 2.1): la dirección del
// conector, quién da los permisos (el servidor OAuth de Supabase) y la respuesta 401 que le dice
// a Claude dónde pedirlos. Funciones puras: las usan las rutas y sus pruebas.

/** La ruta del conector dentro de la app. */
export const RUTA_MCP = "/api/mcp";

/** Dónde publica el conector sus datos de recurso protegido (RFC 9728), para la ruta del conector. */
export const RUTA_METADATOS = `/.well-known/oauth-protected-resource${RUTA_MCP}`;

/** El emisor de los permisos: el servidor OAuth 2.1 de Supabase Auth del proyecto. */
export function servidorDeAutorizacion(urlSupabase: string): string {
  return `${urlSupabase.replace(/\/+$/, "")}/auth/v1`;
}

/** Los datos de recurso protegido (RFC 9728) que lee Claude para saber a quién pedir permiso. */
export function metadatosDelRecurso(origen: string, urlSupabase: string) {
  return {
    resource: `${origen}${RUTA_MCP}`,
    authorization_servers: [servidorDeAutorizacion(urlSupabase)],
    bearer_methods_supported: ["header"],
    scopes_supported: ["openid", "email", "profile"],
    resource_name: "Mi día",
    resource_documentation: `${origen}/`,
  };
}

/** La respuesta cuando falta el token o no sirve: Claude la lee y abre el flujo de permiso. */
export function respuestaNoAutorizado(origen: string, motivo: "falta" | "invalido"): Response {
  const metadatos = `${origen}${RUTA_METADATOS}`;
  const encabezado =
    motivo === "falta"
      ? `Bearer resource_metadata="${metadatos}"`
      : `Bearer error="invalid_token", error_description="The access token is invalid or expired", resource_metadata="${metadatos}"`;
  return new Response(
    JSON.stringify({
      jsonrpc: "2.0",
      error: { code: -32001, message: "Hace falta conectar tu cuenta de Mi día (intralabs.ai)." },
      id: null,
    }),
    { status: 401, headers: { "Content-Type": "application/json", "WWW-Authenticate": encabezado } },
  );
}

/** El token del encabezado «Authorization: Bearer …», o nulo. */
export function tokenDe(autorizacion: string | null): string | null {
  if (!autorizacion) return null;
  const m = /^Bearer\s+([A-Za-z0-9._~+/-]+=*)\s*$/i.exec(autorizacion);
  return m ? m[1] : null;
}
