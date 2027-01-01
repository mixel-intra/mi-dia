import { createClient } from "@supabase/supabase-js";
import { avisarDeRobot } from "@/lib/notificaciones/mandar";
import type { PorMandar } from "@/lib/notificaciones/notificacion";
import { enPartes, leerMensaje } from "@/lib/robots/mensaje";
import { leerConfigSupabase } from "@/lib/supabase/config";

// Lo que escribe un robot en sus grupos (docs/02, sección 61). Sin sesión: la llave es la dirección.
// Recibe lo mismo que un webhook de Slack y contesta igual: «ok», o qué estuvo mal.
export const dynamic = "force-dynamic";

const PESO = 200_000;
const dice = (texto: string, status: number) => new Response(texto, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });

function cuerpoDe(crudo: string, tipo: string): unknown {
  try {
    return JSON.parse(tipo.startsWith("application/x-www-form-urlencoded") ? (new URLSearchParams(crudo).get("payload") ?? "") : crudo);
  } catch {
    return undefined;
  }
}

export async function POST(peticion: Request, { params }: { params: Promise<{ secreto: string }> }) {
  const { secreto } = await params;
  if (!/^[0-9a-f]{64}$/.test(secreto)) return dice("Ese robot no existe", 404);
  if (Number(peticion.headers.get("content-length") ?? 0) > PESO) return dice("El mensaje es demasiado grande", 413);
  const crudo = await peticion.text();
  if (crudo.length > PESO) return dice("El mensaje es demasiado grande", 413);
  const cuerpo = cuerpoDe(crudo, peticion.headers.get("content-type") ?? "");
  if (cuerpo === undefined) return dice('Manda JSON, por ejemplo {"text": "Hola"}', 400);
  const partes = enPartes(leerMensaje(cuerpo));
  if (!partes.length) return dice('Falta el texto: {"text": "Hola"}', 400);

  const { url, llavePublica } = leerConfigSupabase();
  const supabase = createClient(url, llavePublica, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("robot_escribe", { p_secreto: secreto, p_partes: partes });
  if (error?.code === "P0002") return dice("Ese robot no existe", 404);
  if (error?.code === "55000") return dice("Ese robot no está en ningún grupo", 409);
  if (error) {
    // Sin la dirección: es la llave.
    console.error("Un robot no pudo escribir", error.code, error.message);
    return dice("No se pudo guardar; intenta otra vez", 502);
  }
  avisarDeRobot((data ?? []) as PorMandar[]);
  return dice("ok", 200);
}
