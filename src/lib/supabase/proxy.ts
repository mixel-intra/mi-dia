import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { esCorreoPermitido } from "@/lib/auth/dominio";
import { leerConfigSupabase } from "./config";

// Rutas que se ven sin sesión.
const RUTAS_PUBLICAS = ["/login", "/no-autorizado", "/api/salud"];

export function esRutaPublica(ruta: string): boolean {
  return RUTAS_PUBLICAS.includes(ruta) || ruta.startsWith("/auth/");
}

// Corre en cada visita (salvo estáticos de Next): refresca la sesión y deja pasar solo
// a cuentas @intralabs.ai. El prototipo en /prototipo/ también pasa por aquí: a propósito
// NO se dejan pasar archivos .html sin sesión.
export async function actualizarSesion(request: NextRequest) {
  let respuesta = NextResponse.next({ request });

  // Un redirect debe llevarse las cookies que Supabase acaba de refrescar; si no, el
  // navegador se queda con un token ya rotado y entra en bucle (lección de mesa).
  const redirigirA = (ruta: string) => {
    const url = request.nextUrl.clone();
    url.pathname = ruta;
    url.search = "";
    const redirect = NextResponse.redirect(url);
    respuesta.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  };

  const { url, llavePublica } = leerConfigSupabase();
  const supabase = createServerClient(url, llavePublica, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(porGuardar) {
        porGuardar.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        porGuardar.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const reclamos = data?.claims ?? null;
  const correo = typeof reclamos?.email === "string" ? reclamos.email : null;
  const ruta = request.nextUrl.pathname;

  if (!reclamos) {
    return esRutaPublica(ruta) ? respuesta : redirigirA("/login");
  }

  if (!esCorreoPermitido(correo)) {
    if (ruta === "/no-autorizado" || ruta.startsWith("/auth/")) return respuesta;
    return redirigirA("/no-autorizado");
  }

  if (ruta === "/login" || ruta === "/no-autorizado") {
    return redirigirA("/");
  }

  return respuesta;
}
