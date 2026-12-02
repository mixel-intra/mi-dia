import "server-only";

// Revisa el token con el que llega Claude: lo firmó el servidor OAuth de Supabase de este
// proyecto (llaves públicas ES256, getClaims lo verifica contra ellas), no ha vencido y es de una
// cuenta de intralabs.ai. Con ese mismo token se arma el cliente de Supabase: la base ve a esa
// persona (auth.uid()) y la RLS aplica igual que en la página.

import { createClient } from "@supabase/supabase-js";
import { esCorreoPermitido } from "@/lib/auth/dominio";
import { leerConfigSupabase } from "@/lib/supabase/config";
import type { Sesion } from "@/lib/tablero/nucleo";
import { servidorDeAutorizacion } from "./recurso";

export interface Conexion extends Sesion {
  correo: string;
  /** El cliente OAuth (Claude) que pidió el token; nulo si es un token de sesión normal. */
  clienteOAuth: string | null;
  /** Cuándo vence (segundos desde 1970). */
  vence: number | null;
}

export function clienteConToken(token: string) {
  const { url, llavePublica } = leerConfigSupabase();
  return createClient(url, llavePublica, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/** La persona detrás del token, o nulo si el token no sirve. */
export async function verificarToken(token: string): Promise<Conexion | null> {
  const { url } = leerConfigSupabase();
  const supabase = clienteConToken(token);
  let respuesta: Awaited<ReturnType<typeof supabase.auth.getClaims>>;
  try {
    respuesta = await supabase.auth.getClaims(token);
  } catch {
    // Un token mal formado puede hacer fallar la verificación: no sirve, y punto (401, no 500).
    return null;
  }
  const { data, error } = respuesta;
  if (error || !data?.claims) return null;
  const c = data.claims;
  if (typeof c.sub !== "string" || c.role !== "authenticated") return null;
  if (c.iss !== servidorDeAutorizacion(url)) return null;
  const correo = typeof c.email === "string" ? c.email : null;
  if (!correo || !esCorreoPermitido(correo)) return null;
  const clienteOAuth = typeof (c as Record<string, unknown>).client_id === "string" ? String((c as Record<string, unknown>).client_id) : null;
  return { supabase, uid: c.sub, correo, clienteOAuth, vence: typeof c.exp === "number" ? c.exp : null };
}
