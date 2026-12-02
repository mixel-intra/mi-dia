import { VERSION_LOCAL } from "@/lib/version-app";

// La versión publicada ahora (el commit con el que se construyó). El tablero la compara con la suya
// para recargarse sola cuando hay una nueva (decisión 116).

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ version: VERSION_LOCAL }, { headers: { "Cache-Control": "no-store" } });
}
