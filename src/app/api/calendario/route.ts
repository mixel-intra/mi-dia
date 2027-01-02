import { credenciales } from "@/lib/calendario/google";
import { after } from "next/server";
import { conNotificaciones } from "@/lib/notificaciones/mandar";
import { avisarCitas, desconectar, guardarAqui, leerAgenda } from "@/lib/calendario/nucleo-calendario";
import { crearClienteServidor } from "@/lib/supabase/server";
import type { Sesion } from "@/lib/tablero/nucleo";
import { diasEntre } from "@/lib/tiempo/tiempo";

// Los calendarios de quien visita (docs/02, sección 54). POST lee entre dos días y, de paso, deja de
// acuerdo a Google y a Mi día en lo que aparté; por eso no es GET. DELETE quita una cuenta y PATCH elige
// en cuál se guarda lo que aparto.
export const dynamic = "force-dynamic";

const no = (codigo: number) => new Response(null, { status: codigo });
const esDia = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x));
const esId = (x: unknown): x is string => typeof x === "string" && /^[0-9a-f-]{36}$/.test(x);

async function atender(peticion: Request, hacer: (s: Sesion, cuerpo: Record<string, unknown>) => Promise<Response>): Promise<Response> {
  // Una página de otro sitio no puede mandar JSON sin permiso.
  if (!peticion.headers.get("content-type")?.startsWith("application/json")) return no(415);
  const supabase = await crearClienteServidor();
  const uid = (await supabase.auth.getClaims()).data?.claims?.sub;
  if (typeof uid !== "string") return no(401);
  const cuerpo = (await peticion.json().catch(() => null)) as Record<string, unknown> | null;
  if (typeof cuerpo !== "object" || cuerpo === null) return no(400);
  try {
    return await hacer({ supabase, uid }, cuerpo);
  } catch (e) {
    console.error("Calendario:", e);
    return no(502);
  }
}

export const POST = (peticion: Request) =>
  atender(peticion, async (s, { desde, hasta }) => {
    // Un mes con sus semanas completas son 42 días.
    if (!esDia(desde) || !esDia(hasta) || desde > hasta || diasEntre(desde, hasta) > 45) return no(400);
    // Después de responder: el calendario no espera a que se avisen las citas.
    after(async () => {
      try {
        if (await avisarCitas(s, credenciales())) await conNotificaciones(s, async () => undefined);
      } catch (e) {
        console.error("Citas:", e);
      }
    });
    return Response.json(await leerAgenda(s, credenciales(), desde, hasta), { headers: { "cache-control": "no-store" } });
  });

export const DELETE = (peticion: Request) =>
  atender(peticion, async (s, { id }) => {
    const c = credenciales();
    if (!c || !esId(id)) return no(400);
    await desconectar(s, c, id);
    return no(204);
  });

export const PATCH = (peticion: Request) =>
  atender(peticion, async (s, { id }) => {
    if (!esId(id)) return no(400);
    await guardarAqui(s, id);
    return no(204);
  });
