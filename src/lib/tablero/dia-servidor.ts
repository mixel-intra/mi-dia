import "server-only";

// El estado del día de quien entra, con su sesión (pasa por RLS): el plan de hoy, el último día
// cerrado (para el número objetivo y lo que dejó para hoy) y los días con actividad (racha).

import type { SupabaseClient } from "@supabase/supabase-js";
import { sumarDias } from "@/lib/tiempo/tiempo";
import type { EstadoDia } from "./dia";

type Supabase = SupabaseClient;

interface FilaPlan {
  id: string;
  local_day: string;
  prompted_at: string | null;
  started_at: string | null;
  closed_at: string | null;
  planned: number | null;
  done: number | null;
}

export async function estadoDelDia(supabase: Supabase, uid: string, hoy: string): Promise<EstadoDia> {
  const [planes, actividad] = await Promise.all([
    supabase
      .from("day_plans")
      .select("id,local_day,prompted_at,started_at,closed_at,planned,done")
      .eq("user_id", uid)
      .lte("local_day", hoy)
      .order("local_day", { ascending: false })
      .limit(15)
      .returns<FilaPlan[]>(),
    // La racha cuenta los días cerrados (decisión 149), no los días con actividad.
    supabase
      .from("day_plans")
      .select("local_day")
      .eq("user_id", uid)
      .not("closed_at", "is", null)
      .gte("local_day", sumarDias(hoy, -120))
      .returns<{ local_day: string }[]>(),
  ]);
  if (planes.error) throw new Error(`No se pudo leer el día: ${planes.error.message}`);
  const deHoy = (planes.data ?? []).find((p) => p.local_day === hoy) ?? null;
  const anterior = (planes.data ?? []).find((p) => p.local_day < hoy && p.closed_at) ?? null;
  const ids = [deHoy?.id, anterior?.id].filter((x): x is string => Boolean(x));
  const items = ids.length
    ? ((
        await supabase
          .from("day_plan_items")
          .select("plan_id,task_id,outcome")
          .in("plan_id", ids)
          .returns<{ plan_id: string; task_id: string; outcome: string }[]>()
      ).data ?? [])
    : [];
  return {
    plan: deHoy
      ? {
          dia: deHoy.local_day,
          abierto: Boolean(deHoy.prompted_at),
          empezado: Boolean(deHoy.started_at),
          cerrado: Boolean(deHoy.closed_at),
          fichas: items.filter((i) => i.plan_id === deHoy.id).map((i) => i.task_id),
          planeadas: deHoy.planned,
          cerradas: deHoy.done,
        }
      : null,
    anterior: anterior
      ? {
          dia: anterior.local_day,
          planeadas: anterior.planned ?? 0,
          cerradas: anterior.done ?? 0,
          dejadas: items.filter((i) => i.plan_id === anterior.id && i.outcome === "carry").map((i) => i.task_id),
        }
      : null,
    actividad: (actividad.data ?? []).map((a) => a.local_day),
  };
}
