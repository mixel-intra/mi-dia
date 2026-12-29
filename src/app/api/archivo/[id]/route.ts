import { crearClienteServidor } from "@/lib/supabase/server";
import { direccionDe } from "@/lib/tablero/nucleo-adjuntos";

// Abre un adjunto: revisa con la sesión que me toque verlo y manda a su dirección temporal en
// Storage. Así una liga copiada no le sirve a nadie más y no caduca para quien sí puede.
export const dynamic = "force-dynamic";

const DURA = 3600;

export async function GET(peticion: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = new URL(peticion.url).searchParams.get("v");
  const no = () => new Response("Ese archivo ya no está", { status: 404, headers: { "cache-control": "no-store" } });
  if (!/^[0-9a-f-]{36}$/i.test(id)) return no();
  const url = await direccionDe({ supabase: await crearClienteServidor() }, id, v === "chica" || v === "liga" || v === "baja" ? v : "archivo", DURA);
  if (!url) return no();
  // El navegador recuerda a dónde lo mandé un poco menos de lo que dura el permiso.
  return new Response(null, { status: 302, headers: { location: url, "cache-control": `private, max-age=${DURA - 300}` } });
}
