import { Tablero } from "@/components/tablero/Tablero";
import { crearClienteServidor } from "@/lib/supabase/server";
import { relojDe } from "@/lib/tablero/fechas";
import { CAMPOS_FICHA, filaAFicha, type FilaTarea } from "@/lib/tablero/filas";
import { esVista, type Etiqueta, type Persona } from "@/lib/tablero/tipos";
import { ZONA_DEL_EQUIPO } from "@/lib/tiempo/tiempo";

// El tablero real. src/proxy.ts ya dejó pasar solo a quien entró con Google de intralabs.ai;
// las políticas RLS de la Fase 1 hacen que cada quien lea solo sus fichas.
export const dynamic = "force-dynamic";

type FilaPersona = Persona & { view: string };

export default async function Inicio() {
  const supabase = await crearClienteServidor();
  const [tareas, etiquetas, zona, personas, sesion] = await Promise.all([
    supabase.from("tasks").select(CAMPOS_FICHA).order("position").returns<FilaTarea[]>(),
    supabase.from("tags").select("id,name,color").order("name").returns<Etiqueta[]>(),
    supabase.rpc("zona_horaria"),
    supabase.from("users").select("id,name,view").order("name").returns<FilaPersona[]>(),
    supabase.auth.getClaims(),
  ]);
  if (tareas.error) throw new Error(`No se pudo cargar el tablero: ${tareas.error.message}`);

  const zonaDelUsuario = typeof zona.data === "string" && zona.data ? zona.data : ZONA_DEL_EQUIPO;
  const yo = typeof sesion.data?.claims?.sub === "string" ? sesion.data.claims.sub : "";
  const equipo = personas.data ?? [];
  const mia = equipo.find((p) => p.id === yo)?.view;
  return (
    <Tablero
      modo="base"
      fichasIniciales={(tareas.data ?? []).map(filaAFicha)}
      etiquetas={etiquetas.data ?? []}
      personas={equipo.map(({ id, name }) => ({ id, name }))}
      yo={yo}
      vistaInicial={esVista(mia) ? mia : "full"}
      zona={zonaDelUsuario}
      hoyInicial={relojDe(zonaDelUsuario).hoy}
    />
  );
}
