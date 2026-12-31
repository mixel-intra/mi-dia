import { NextResponse, type NextRequest } from "next/server";
import { canjear, credenciales } from "@/lib/calendario/google";
import { CAMINO, GALLETA, regresoA, verificadorDe } from "@/lib/calendario/ida-y-vuelta";
import { conectar } from "@/lib/calendario/nucleo-calendario";
import { crearClienteServidor } from "@/lib/supabase/server";

// Google regresa aquí con un código. Se cambia por el permiso, se guarda cifrado y se abre el calendario.
export const dynamic = "force-dynamic";

export async function GET(peticion: NextRequest) {
  const { origin, searchParams } = peticion.nextUrl;
  const terminar = (como: "listo" | "falta" | "no") => {
    const r = NextResponse.redirect(`${origin}/?calendario=${como}`);
    r.cookies.set(GALLETA, "", { path: CAMINO, maxAge: 0 });
    return r;
  };
  const c = credenciales();
  const supabase = await crearClienteServidor();
  const uid = (await supabase.auth.getClaims()).data?.claims?.sub;
  const codigo = searchParams.get("code");
  if (!c || typeof uid !== "string" || !codigo) return terminar("no");
  const verificador = verificadorDe(peticion.cookies.get(GALLETA)?.value, searchParams.get("state"), uid);
  if (!verificador) return terminar("no");
  try {
    const dado = await canjear(c, codigo, verificador, regresoA(origin));
    if (!dado) return terminar("falta");
    await conectar({ supabase, uid }, c, dado.permiso);
    return terminar("listo");
  } catch (e) {
    console.error("No se pudo conectar el calendario:", e);
    return terminar("no");
  }
}
