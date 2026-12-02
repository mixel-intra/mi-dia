import { type NextRequest } from "next/server";
import { actualizarSesion } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return await actualizarSesion(request);
}

export const config = {
  matcher: [
    // Todo, menos los estáticos de Next e imágenes y fuentes.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|ttf|otf|woff|woff2|map)$).*)",
  ],
};
