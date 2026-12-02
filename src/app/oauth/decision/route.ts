import { NextResponse, type NextRequest } from "next/server";
import { crearClienteServidor } from "@/lib/supabase/server";

// La respuesta de la pantalla de permiso: Supabase registra si se permitió o no y devuelve a
// dónde regresar con Claude (con el código o con «access_denied»). Solo se acepta desde esta
// misma app (el formulario de /oauth/consent) y con la sesión de quien entró.

export async function POST(request: NextRequest) {
  const origen = request.nextUrl.origin;
  if (request.headers.get("origin") !== origen) {
    return new Response("Solicitud no permitida", { status: 403 });
  }

  const formulario = await request.formData();
  const id = formulario.get("authorization_id");
  const decision = formulario.get("decision");
  if (typeof id !== "string" || !id || (decision !== "permitir" && decision !== "rechazar")) {
    return NextResponse.redirect(`${origen}/oauth/consent`, 303);
  }

  const supabase = await crearClienteServidor();
  const { data, error } =
    decision === "permitir"
      ? await supabase.auth.oauth.approveAuthorization(id, { skipBrowserRedirect: true })
      : await supabase.auth.oauth.denyAuthorization(id, { skipBrowserRedirect: true });
  if (error || !data?.redirect_url) {
    return NextResponse.redirect(`${origen}/oauth/consent?authorization_id=${encodeURIComponent(id)}`, 303);
  }
  return NextResponse.redirect(data.redirect_url, 303);
}
