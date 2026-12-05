"use server";

// Acciones de servidor del día (docs/02, secciones 8, 10 y 21): empezar, adelantar, «Ahora no» y
// cerrar. Son funciones de la base (migraciones *_el_dia.sql y *_cierre_y_cuenta.sql) con el día y la hora del usuario.

import { crearClienteServidor } from "@/lib/supabase/server";
import { validarId } from "./filas";

async function sesion() {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  if (typeof data?.claims?.sub !== "string") throw new Error("Sin sesión");
  return supabase;
}

function ids(lista: unknown): string[] {
  if (!Array.isArray(lista) || lista.length > 500) throw new Error("Dato inválido");
  return lista.map(validarId);
}

export async function empezarDia(elegidas: string[]): Promise<{ planeadas: number; a_hoy: number; regresaron: number }> {
  const supabase = await sesion();
  const { data, error } = await supabase.rpc("empezar_dia", { p_fichas: ids(elegidas) });
  if (error) throw new Error(`No se pudo empezar el día: ${error.message}`);
  return data as { planeadas: number; a_hoy: number; regresaron: number };
}

/** «Plan cumplido · adelantar algo»: vuelve a armar el plan de un día ya empezado. */
export async function adelantarDia(elegidas: string[]): Promise<{ planeadas: number; a_hoy: number; regresaron: number }> {
  const supabase = await sesion();
  const { data, error } = await supabase.rpc("adelantar_dia", { p_fichas: ids(elegidas) });
  if (error) throw new Error(`No se pudo agregar a tu día: ${error.message}`);
  return data as { planeadas: number; a_hoy: number; regresaron: number };
}

export async function posponerDia(): Promise<void> {
  const supabase = await sesion();
  const { error } = await supabase.rpc("posponer_dia");
  if (error) throw new Error(`No se pudo guardar: ${error.message}`);
}

export async function cerrarDia(manana: string[]): Promise<{ planeadas: number; cerradas: number; fuera: number }> {
  const supabase = await sesion();
  const { data, error } = await supabase.rpc("cerrar_dia", { p_manana: ids(manana) });
  if (error) throw new Error(`No se pudo cerrar el día: ${error.message}`);
  return data as { planeadas: number; cerradas: number; fuera: number };
}
