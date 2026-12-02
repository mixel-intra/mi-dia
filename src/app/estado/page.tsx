import { revisarBase } from "@/lib/supabase/estado";
import { crearClienteServidor } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Estado · Mi día" };

export default async function Estado() {
  const base = await revisarBase();
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getUser();

  return (
    <main className="provisional">
      <h1>Mi día</h1>
      <p>En construcción. Mientras tanto, la página principal muestra el prototipo de Eyder.</p>
      <p className="estado" data-ok={base.conectada ? "si" : "no"}>
        {base.conectada ? "Base de datos conectada" : `Base de datos sin conexión: ${base.motivo}`}
      </p>
      {data.user?.email ? (
        <p className="sesion">
          Entraste como {data.user.email}. <a href="/auth/salir">Salir</a>
        </p>
      ) : null}
    </main>
  );
}
