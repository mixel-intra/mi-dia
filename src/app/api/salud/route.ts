import { revisarBase } from "@/lib/supabase/estado";

export const dynamic = "force-dynamic";

// Para comprobar un despliegue: responde 200 si la app y la base están bien, 503 si no.
export async function GET() {
  const base = await revisarBase();
  return Response.json({ app: "ok", base }, { status: base.conectada ? 200 : 503 });
}
