import { redirect } from "next/navigation";
import { esRegresoDeClaude, idDeSolicitud } from "@/lib/mcp/clientes";
import { crearClienteServidor } from "@/lib/supabase/server";

// Pantalla de permiso del conector de Claude. Supabase (servidor OAuth 2.1) manda aquí a la
// persona con ?authorization_id=… cuando Claude pide conectarse. El proxy ya exige sesión de
// intralabs.ai: si no había, la persona entró con Google y volvió aquí. Solo se puede dar permiso
// a Claude (lib/mcp/clientes): una app que regresaría a otro sitio no se puede permitir.

export const metadata = { title: "Conectar con Claude · Mi día" };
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
  if (!id) return <Aviso texto="Falta la solicitud de Claude. Vuelve a conectar Mi día desde Claude." />;

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(id);
  if (error || !data) {
    return <Aviso texto="Esta solicitud ya no es válida o venció. Vuelve a conectar Mi día desde Claude." />;
  }
  // Ya le habías dado permiso a este cliente: Supabase regresa directo a él (solo si es Claude).
  if (!("authorization_id" in data)) {
    if (esRegresoDeClaude(data.redirect_url)) redirect(data.redirect_url);
    return <Aviso texto="Mi día solo se puede conectar con Claude." />;
  }

  const cliente = data.client?.name || "Claude";

  if (!esRegresoDeClaude(data.redirect_uri)) {
    let destino = "otro sitio";
    try {
      destino = new URL(data.redirect_uri).host || destino;
    } catch {
      // Sin dirección legible: se queda «otro sitio».
    }
    return (
      <main className="provisional">
        <h1>No es Claude</h1>
        <p>
          «{cliente}» pide usar tu Mi día, pero regresaría a {destino}, que no es Claude. Mi día solo se puede conectar con
          Claude. Si no lo esperabas, no lo permitas y avísale a Mixel.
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
      <h1>Conectar con {cliente}</h1>
      <p>
        {cliente} quiere usar tu Mi día como tú: ver tu tablero, crear, editar y mover tus pendientes, enviarlos a
        alguien del equipo, comentar y borrar los tuyos. No puede hacer nada que tú no puedas hacer en la página.
      </p>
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
