import type { NextRequest } from "next/server";
import { leerConfigSupabase } from "@/lib/supabase/config";
import { metadatosDelRecurso } from "@/lib/mcp/recurso";

// Datos de recurso protegido (RFC 9728) del conector /api/mcp: le dicen a Claude que los permisos
// los da el servidor OAuth de Supabase de este proyecto.

export const dynamic = "force-dynamic";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS" };

export function GET(request: NextRequest) {
  const { url } = leerConfigSupabase();
  return Response.json(metadatosDelRecurso(request.nextUrl.origin, url), {
    headers: { ...CORS, "Cache-Control": "public, max-age=3600" },
  });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
