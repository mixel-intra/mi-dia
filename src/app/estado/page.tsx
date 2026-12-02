import Link from "next/link";
import { revisarBase } from "@/lib/supabase/estado";
import { crearClienteServidor } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Estado · Mi día" };

const fechaLarga = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

export default async function Estado() {
  const base = await revisarBase();
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getUser();
  const usuario = data.user;

  // Con la sesión de quien visita (pasa por RLS): su fila, su equipo y su «hoy».
  let cuenta: { nombre: string; equipo: string | null; hoy: string | null; zona: string | null } | null = null;
  if (usuario) {
    const [{ data: persona }, { data: hoy }, { data: zona }] = await Promise.all([
      supabase.from("users").select("name, workspaces(name)").eq("id", usuario.id).maybeSingle(),
      supabase.rpc("hoy"),
      supabase.rpc("zona_horaria"),
    ]);
    if (persona) {
      const equipo = persona.workspaces as { name: string } | { name: string }[] | null;
      cuenta = {
        nombre: persona.name as string,
        equipo: (Array.isArray(equipo) ? equipo[0]?.name : equipo?.name) ?? null,
        hoy: typeof hoy === "string" ? fechaLarga.format(new Date(`${hoy}T00:00:00Z`)) : null,
        zona: typeof zona === "string" ? zona : null,
      };
    }
  }

  return (
    <main className="provisional">
      <h1>Mi día</h1>
      <p>
        Estado de la app. <Link href="/">Ir a mi tablero</Link>.
      </p>
      <p className="estado" data-ok={base.conectada ? "si" : "no"}>
        {base.conectada ? "Base de datos conectada" : `Base de datos sin conexión: ${base.motivo}`}
      </p>
      {usuario?.email ? (
        <p className="sesion">
          Entraste como {usuario.email}. <a href="/auth/salir">Salir</a>
        </p>
      ) : null}
      {usuario ? (
        <p className="sesion" data-cuenta={cuenta ? "si" : "no"}>
          {cuenta
            ? `Tu cuenta: ${cuenta.nombre}${cuenta.equipo ? `, equipo ${cuenta.equipo}` : ""}.${
                cuenta.hoy ? ` Hoy es ${cuenta.hoy}${cuenta.zona ? ` (${cuenta.zona})` : ""}.` : ""
              }`
            : "Tu cuenta aún no tiene fila en la base."}
        </p>
      ) : null}
    </main>
  );
}
