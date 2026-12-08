import { redirect } from "next/navigation";
import { appDeRegreso, esRegresoPermitido, idDeSolicitud } from "@/lib/mcp/clientes";
import { crearClienteServidor } from "@/lib/supabase/server";

// Pantalla de permiso del conector (MCP). Supabase (servidor OAuth 2.1) manda aquí a la persona
// con ?authorization_id=… cuando Claude o Muse piden conectarse. El proxy ya exige sesión de
// intralabs.ai: si no había, la persona entró con Google y volvió aquí. Solo se puede dar permiso
// a Claude o a Muse (lib/mcp/clientes): una app que regresaría a otro sitio no se puede permitir.
// El nombre que se muestra sale de la dirección de regreso, no del que la app dijo al registrarse.

export const metadata = { title: "Conectar Mi día" };
export const dynamic = "force-dynamic";

function Aviso({ texto }: { texto: string }) {
  return (
    <main className="provisional">
      <h1>Mi día</h1>
      <p>{texto}</p>
    </main>
  );
}

export default async function Permiso({ searchParams }: { searchParams: Promise<{ authorization_id?: string }> }) {
  const id = idDeSolicitud((await searchParams).authorization_id);
  if (!id) return <Aviso texto="Falta la solicitud. Vuelve a conectar Mi día desde Claude o Muse." />;

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(id);
  if (error || !data) {
    return <Aviso texto="Esta solicitud ya no es válida o venció. Vuelve a conectar Mi día desde Claude o Muse." />;
  }
  // Ya le habías dado permiso a este cliente: Supabase regresa directo a él (solo si es Claude o Muse).
  if (!("authorization_id" in data)) {
    if (esRegresoPermitido(data.redirect_url)) redirect(data.redirect_url);
    return <Aviso texto="Mi día solo se puede conectar con Claude o Muse." />;
  }

  const app = appDeRegreso(data.redirect_uri);

  if (!app) {
    const cliente = data.client?.name || "Una app";
    let destino = "otro sitio";
    try {
      destino = new URL(data.redirect_uri).host || destino;
    } catch {
      // Sin dirección legible: se queda «otro sitio».
    }
    return (
      <main className="provisional">
        <h1>App no permitida</h1>
        <p>
          «{cliente}» pide usar tu Mi día, pero regresaría a {destino}. Mi día solo se puede conectar con Claude o Muse.
          Si no lo esperabas, no lo permitas y avísale a Mixel.
        </p>
        <form method="post" action="/oauth/decision" className="permiso">
          <input type="hidden" name="authorization_id" value={data.authorization_id} />
          <button type="submit" name="decision" value="rechazar" className="boton">
            No permitir
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="provisional">
      <h1>Conectar con {app}</h1>
      <p>
        {app} quiere usar tu Mi día como tú: ver tu tablero, crear, editar y mover tus pendientes, enviarlos a alguien
        del equipo, comentar y borrar los tuyos. No puede hacer nada que tú no puedas hacer en la página.
      </p>
      {app === "Muse" && <p>Muse es el agente de Meta: lo que lea de tu tablero pasa a Meta.</p>}
      <p className="sesion">Entraste como {data.user.email}.</p>
      <form method="post" action="/oauth/decision" className="permiso">
        <input type="hidden" name="authorization_id" value={data.authorization_id} />
        <button type="submit" name="decision" value="permitir" className="boton">
          Permitir
        </button>
        <button type="submit" name="decision" value="rechazar" className="boton boton-secundario">
          No permitir
        </button>
      </form>
    </main>
  );
}
