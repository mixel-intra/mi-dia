import { NextResponse, type NextRequest } from "next/server";
import { esCorreoPermitido } from "@/lib/auth/dominio";
import { crearClienteServidor } from "@/lib/supabase/server";

// Google regresa aquí con un código; se cambia por la sesión y se revisa el dominio.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const codigo = searchParams.get("code");
  if (!codigo) return NextResponse.redirect(`${origin}/login?error=1`);

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.exchangeCodeForSession(codigo);
  if (error) return NextResponse.redirect(`${origin}/login?error=1`);

  if (!esCorreoPermitido(data.user?.email)) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/no-autorizado`);
  }

  return NextResponse.redirect(`${origin}/`);
}
