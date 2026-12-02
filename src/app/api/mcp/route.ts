import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { NextRequest } from "next/server";
import { crearServidorMcp } from "@/lib/mcp/herramientas";
import { puertosDeSupabase } from "@/lib/mcp/puertos-supabase";
import { respuestaNoAutorizado, tokenDe } from "@/lib/mcp/recurso";
import { verificarToken } from "@/lib/mcp/token";

// El conector de Mi día para Claude (MCP por HTTP, sin estado: cada pedido trae su token y se
// atiende solo). Sin token válido de intralabs.ai responde 401 con dónde pedir permiso; con
// token, las herramientas trabajan sobre el tablero de esa persona (docs/conector-claude.md).

export const dynamic = "force-dynamic";

async function conToken(request: NextRequest) {
  const token = tokenDe(request.headers.get("authorization"));
  if (!token) return { token: null, conexion: null };
  return { token, conexion: await verificarToken(token) };
}

export async function POST(request: NextRequest) {
  const origen = request.nextUrl.origin;
  const { token, conexion } = await conToken(request);
  if (!token) return respuestaNoAutorizado(origen, "falta");
  if (!conexion) return respuestaNoAutorizado(origen, "invalido");

  const servidor = crearServidorMcp(puertosDeSupabase(conexion, conexion.correo));
  const transporte = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await servidor.connect(transporte);
  return transporte.handleRequest(request, {
    authInfo: { token, clientId: conexion.clienteOAuth ?? "", scopes: [], expiresAt: conexion.vence ?? undefined },
  });
}

// Sin sesiones ni avisos por SSE: solo POST. GET y DELETE piden el token igual (así Claude
// descubre a dónde pedir permiso) y, con token, responden 405.
async function soloPost(request: NextRequest) {
  const origen = request.nextUrl.origin;
  const { token, conexion } = await conToken(request);
  if (!token) return respuestaNoAutorizado(origen, "falta");
  if (!conexion) return respuestaNoAutorizado(origen, "invalido");
  return new Response(
    JSON.stringify({ jsonrpc: "2.0", error: { code: -32000, message: "Método no permitido." }, id: null }),
    { status: 405, headers: { "Content-Type": "application/json", Allow: "POST" } },
  );
}

export { soloPost as GET, soloPost as DELETE };
