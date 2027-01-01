import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { esCorreoPermitido } from "@/lib/auth/dominio";
import { rutaSiguiente } from "@/lib/auth/siguiente";
import { leerConfigSupabase } from "./config";

// Rutas que se ven sin sesión. El conector de Claude (/api/mcp) no usa la cookie: revisa su
// propio token y responde 401 si falta; sus datos públicos están en /.well-known/.
// El manifest de la app lo pide el navegador sin cookies (los íconos .png ya no pasan por aquí),
// y /sw.js, el que recibe las notificaciones, lo actualiza aunque la sesión haya vencido.
// /api/robot/ trae su llave en la dirección.
// /privacidad la enlaza Google en su pantalla de permiso.
const RUTAS_PUBLICAS = ["/login", "/no-autorizado", "/privacidad", "/api/salud", "/api/mcp", "/manifest.webmanifest", "/sw.js"];

// El tablero con datos de ejemplo (src/app/prueba) y las ilustraciones de los rituales
// (src/app/prueba/escenas): solo en desarrollo, para las pruebas con Playwright. En producción
// las páginas responden 404 y además aquí no pasan sin sesión.
const RUTAS_SOLO_DESARROLLO = ["/prueba", "/prueba/escenas"];

export function esRutaPublica(ruta: string, entorno: string | undefined = process.env.NODE_ENV): boolean {
  if (entorno === "development" && RUTAS_SOLO_DESARROLLO.includes(ruta)) return true;
  return RUTAS_PUBLICAS.includes(ruta) || ruta.startsWith("/auth/") || ruta.startsWith("/.well-known/") || ruta.startsWith("/api/robot/");
}

// Corre en cada visita (salvo estáticos de Next): refresca la sesión y deja pasar solo
// a cuentas @intralabs.ai.
export async function actualizarSesion(request: NextRequest) {
  let respuesta = NextResponse.next({ request });

  // Un redirect debe llevarse las cookies que Supabase acaba de refrescar; si no, el
  // navegador se queda con un token ya rotado y entra en bucle (lección de mesa).
  const redirigirA = (ruta: string, siguiente: string | null = null) => {
    const url = request.nextUrl.clone();
    url.pathname = ruta;
    url.search = siguiente ? `?siguiente=${encodeURIComponent(siguiente)}` : "";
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
    if (esRutaPublica(ruta)) return respuesta;
    // La pantalla de permiso del conector vuelve a abrirse después de entrar.
    return redirigirA("/login", rutaSiguiente(`${ruta}${request.nextUrl.search}`));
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
