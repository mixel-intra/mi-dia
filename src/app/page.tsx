import { Tablero } from "@/components/tablero/Tablero";
import { cieloA, scriptDelCielo } from "@/lib/cielo/cielo";
import { llaves } from "@/lib/notificaciones/llave";
import { crearClienteServidor } from "@/lib/supabase/server";
import { cargarAvisos, cargarEnviados } from "@/lib/tablero/acciones-delegar";
import { conversacionesRecibidas } from "@/lib/tablero/conversaciones-servidor";
import { SIN_DIA } from "@/lib/tablero/dia";
import { estadoDelDia } from "@/lib/tablero/dia-servidor";
import { relojDe } from "@/lib/tablero/fechas";
import { CAMPOS_FICHA, CAMPOS_REPETICION, filaAFicha, filaARepeticion, type FilaRepeticion, type FilaTarea } from "@/lib/tablero/filas";
import { archivarHechas, cargarArchivo, crearRepetidas, miPerfil } from "@/lib/tablero/nucleo";
import { PERFIL_INICIAL } from "@/lib/tablero/configuracion";
import { scriptDelNuevo } from "@/lib/tablero/nuevo";
import { leerFechas } from "@/lib/tablero/sorpresas";
import { esVista, type Etiqueta, type Persona } from "@/lib/tablero/tipos";
import { minutosDelDia, ZONA_DEL_EQUIPO } from "@/lib/tiempo/tiempo";

// El tablero real. src/proxy.ts ya dejó pasar solo a quien entró con Google de intralabs.ai;
// las políticas RLS de la Fase 1 hacen que cada quien lea solo sus fichas.
export const dynamic = "force-dynamic";

type FilaPersona = Persona & { view: string };

export default async function Inicio({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // El diseño anterior queda a la mano mientras el nuevo se asienta (decisión 209).
  const nuevo = (await searchParams).antes === undefined;
  const supabase = await crearClienteServidor();
  const sesion = await supabase.auth.getClaims();
  const yo = typeof sesion.data?.claims?.sub === "string" ? sesion.data.claims.sub : "";
  // Repetir (paquete 1, punto 6): al abrir la app nacen en Hoy las fichas de las reglas que tocan
  // hoy. Si falla, el tablero se abre igual.
  if (yo) await crearRepetidas({ supabase, uid: yo }).catch((error) => console.error(error));
  // Archivo (paquete 1, punto 13): al abrir la app, lo que lleva en Hecho los días de mi
  // configuración pasa al archivo. Si falla, el tablero se abre igual.
  if (yo) await archivarHechas({ supabase, uid: yo }, "solas").catch((error) => console.error(error));
  const [tareas, etiquetas, repeticiones, zona, personas] = await Promise.all([
    supabase.from("tasks").select(CAMPOS_FICHA).is("archived_at", null).order("position").returns<FilaTarea[]>(),
    // Mis etiquetas (paquete 1, punto 5): la RLS solo deja ver las mías.
    supabase.from("labels").select("id,name,color,icon").order("created_at").order("id").returns<Etiqueta[]>(),
    supabase.from("recurrences").select(CAMPOS_REPETICION).order("created_at").order("id").returns<FilaRepeticion[]>(),
    supabase.rpc("zona_horaria"),
    supabase.from("users").select("id,name,view").order("name").returns<FilaPersona[]>(),
  ]);
  if (tareas.error) throw new Error(`No se pudo cargar el tablero: ${tareas.error.message}`);

  const zonaDelUsuario = typeof zona.data === "string" && zona.data ? zona.data : ZONA_DEL_EQUIPO;
  const equipo = personas.data ?? [];
  const mia = equipo.find((p) => p.id === yo)?.view;
  const fichas = (tareas.data ?? []).map(filaAFicha);
  // Mensajes y toques de lo que me enviaron (Fase 4): «Urge» y el globo salen desde el primer pintado.
  const conversaciones = yo
    ? await conversacionesRecibidas(
        supabase,
        yo,
        fichas.filter((f) => f.sentBy).map((f) => f.id),
      ).catch(() => ({}))
    : {};
  // La campana (Fase 5): los avisos sin ver, desde el primer pintado.
  const avisos = yo ? await cargarAvisos().catch(() => []) : [];
  // El día (Fase 6): plan de hoy, último día cerrado y racha; y lo que mandé, para el anillo.
  const hoy = relojDe(zonaDelUsuario).hoy;
  const [dia, enviados] = yo
    ? await Promise.all([estadoDelDia(supabase, yo, hoy).catch(() => SIN_DIA), cargarEnviados().catch(() => [])])
    : [SIN_DIA, []];
  // Configuración y archivo (paquete 1, puntos 12 y 13).
  const [perfil, archivo] = yo
    ? await Promise.all([miPerfil({ supabase, uid: yo }).catch(() => PERFIL_INICIAL), cargarArchivo({ supabase, uid: yo }).catch(() => [])])
    : [PERFIL_INICIAL, []];
  const cielo = cieloA(minutosDelDia(zonaDelUsuario, new Date()));
  return (
    <>
      {/* La paleta antes de pintar, para que no parpadee (decisión 88). */}
      <script dangerouslySetInnerHTML={{ __html: nuevo ? scriptDelNuevo() : scriptDelCielo(cielo) }} />
      <Tablero
        modo="base"
        fichasIniciales={fichas}
        conversacionesIniciales={conversaciones}
        avisosIniciales={avisos}
        diaInicial={dia}
        enviadosIniciales={enviados}
        etiquetas={etiquetas.data ?? []}
        repeticiones={(repeticiones.data ?? []).map(filaARepeticion)}
        personas={equipo.map(({ id, name }) => ({ id, name }))}
        yo={yo}
        perfil={perfil}
        archivoInicial={archivo}
        vistaInicial={esVista(mia) ? mia : "full"}
        zona={zonaDelUsuario}
        hoyInicial={hoy}
        bienvenida
        nuevo={nuevo}
        misFechas={leerFechas(process.env.FECHAS_DEL_EQUIPO, sesion.data?.claims?.email)}
        llaveNotificaciones={llaves()?.publica ?? null}
      />
    </>
  );
}
