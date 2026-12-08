import { NextResponse, type NextRequest } from "next/server";
import { esRegresoPermitido, idDeSolicitud } from "@/lib/mcp/clientes";
import { crearClienteServidor } from "@/lib/supabase/server";

// La respuesta de la pantalla de permiso: Supabase registra si se permitió o no y devuelve a
// dónde regresar con la app (con el código o con «access_denied»). Solo se acepta desde esta
// misma app (el formulario de /oauth/consent), con la sesión de quien entró, y solo se puede
// permitir a Claude o a Muse (lib/mcp/clientes): se vuelve a revisar aquí aunque la pantalla ya lo hizo.

export async function POST(request: NextRequest) {
  const origen = request.nextUrl.origin;
  if (request.headers.get("origin") !== origen) {
    return new Response("Solicitud no permitida", { status: 403 });
  }

  const formulario = await request.formData();
  const id = idDeSolicitud(formulario.get("authorization_id"));
  const decision = formulario.get("decision");
  if (!id || (decision !== "permitir" && decision !== "rechazar")) {
    return NextResponse.redirect(`${origen}/oauth/consent`, 303);
  }
  const volver = NextResponse.redirect(`${origen}/oauth/consent?authorization_id=${encodeURIComponent(id)}`, 303);

  const supabase = await crearClienteServidor();
  if (decision === "permitir") {
    const { data: detalles } = await supabase.auth.oauth.getAuthorizationDetails(id);
    if (!detalles || !("authorization_id" in detalles) || !esRegresoPermitido(detalles.redirect_uri)) return volver;
  }
  const { data, error } =
    decision === "permitir"
      ? await supabase.auth.oauth.approveAuthorization(id, { skipBrowserRedirect: true })
      : await supabase.auth.oauth.denyAuthorization(id, { skipBrowserRedirect: true });
  if (error || !data?.redirect_url) return volver;
  // Al rechazar a una app que no está permitida, no se regresa a su sitio: se queda en Mi día.
  if (!esRegresoPermitido(data.redirect_url)) return NextResponse.redirect(`${origen}/`, 303);
  return NextResponse.redirect(data.redirect_url, 303);
}
