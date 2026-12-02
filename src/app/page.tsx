import { Tablero } from "@/components/tablero/Tablero";
import { crearClienteServidor } from "@/lib/supabase/server";
import { relojDe } from "@/lib/tablero/fechas";
import { CAMPOS_FICHA, filaAFicha, type FilaTarea } from "@/lib/tablero/filas";
import { ZONA_DEL_EQUIPO } from "@/lib/tablero/tiempo-temporal";
import type { Etiqueta } from "@/lib/tablero/tipos";

// El tablero real. src/proxy.ts ya dejó pasar solo a quien entró con Google de intralabs.ai;
// las políticas RLS de la Fase 1 hacen que cada quien lea solo sus fichas.
export const dynamic = "force-dynamic";

export default async function Inicio() {
  const supabase = await crearClienteServidor();
  const [tareas, etiquetas, zona] = await Promise.all([
    supabase.from("tasks").select(CAMPOS_FICHA).order("position").returns<FilaTarea[]>(),
    supabase.from("tags").select("id,name,color").order("name").returns<Etiqueta[]>(),
    supabase.rpc("zona_horaria"),
  ]);
  if (tareas.error) throw new Error(`No se pudo cargar el tablero: ${tareas.error.message}`);

  const zonaDelUsuario = typeof zona.data === "string" && zona.data ? zona.data : ZONA_DEL_EQUIPO;
  return (
    <Tablero
      modo="base"
      fichasIniciales={(tareas.data ?? []).map(filaAFicha)}
      etiquetas={etiquetas.data ?? []}
      zona={zonaDelUsuario}
      hoyInicial={relojDe(zonaDelUsuario).hoy}
    />
  );
}
