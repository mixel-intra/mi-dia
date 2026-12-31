import { NextResponse, type NextRequest } from "next/server";
import { credenciales, urlDePermiso } from "@/lib/calendario/google";
import { CAMINO, GALLETA, guardarIda, nuevaIda, regresoA } from "@/lib/calendario/ida-y-vuelta";
import { crearClienteServidor } from "@/lib/supabase/server";

// «Conectar Google»: manda a la página donde Google pregunta con qué cuenta y si da permiso.
export const dynamic = "force-dynamic";

export async function GET(peticion: NextRequest) {
  const { origin } = peticion.nextUrl;
  const c = credenciales();
  const uid = (await (await crearClienteServidor()).auth.getClaims()).data?.claims?.sub;
  if (!c || typeof uid !== "string") return NextResponse.redirect(`${origin}/`);
  const ida = nuevaIda(uid);
  const r = NextResponse.redirect(urlDePermiso(c, { regreso: regresoA(origin), estado: ida.estado, verificador: ida.verificador }));
  r.headers.set("cache-control", "no-store");
  r.cookies.set(GALLETA, guardarIda(ida), { httpOnly: true, secure: origin.startsWith("https:"), sameSite: "lax", path: CAMINO, maxAge: 600 });
  return r;
}
