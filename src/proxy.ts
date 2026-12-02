import { type NextRequest } from "next/server";
import { actualizarSesion } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return await actualizarSesion(request);
}

export const config = {
  matcher: [
    // Todo, menos los estáticos de Next e imágenes/fuentes. Los .html (el prototipo) sí pasan,
    // para que nadie lo vea sin entrar con su cuenta de intralabs.ai.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|ttf|otf|woff|woff2|map)$).*)",
  ],
};
