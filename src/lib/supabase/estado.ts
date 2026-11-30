import "server-only";
import { createClient } from "@supabase/supabase-js";
import { leerConfigSupabase } from "./config";

export type EstadoBase = { conectada: true } | { conectada: false; motivo: string };

// Comprueba que la app llega a la base y que el esquema existe.
// Usa la llave pública: con RLS activo y sin sesión no ve filas, pero la consulta
// solo falla si la base no responde, la llave es mala o la tabla no existe.
export async function revisarBase(): Promise<EstadoBase> {
  try {
    const { url, llavePublica } = leerConfigSupabase();
    const supabase = createClient(url, llavePublica, { auth: { persistSession: false } });
    const { error } = await supabase.from("tasks").select("id", { head: true, count: "exact" });
    if (error) return { conectada: false, motivo: error.message || error.code || "error desconocido" };
    return { conectada: true };
  } catch (e) {
    return { conectada: false, motivo: e instanceof Error ? e.message : String(e) };
  }
}
