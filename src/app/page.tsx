import { revisarBase } from "@/lib/supabase/estado";

export const dynamic = "force-dynamic";

export default async function Inicio() {
  const base = await revisarBase();

  return (
    <main className="provisional">
      <h1>Mi día</h1>
      <p>En construcción. El tablero llega por fases; la referencia es el prototipo de Eyder.</p>
      <p className="estado" data-ok={base.conectada ? "si" : "no"}>
        {base.conectada ? "Base de datos conectada" : `Base de datos sin conexión: ${base.motivo}`}
      </p>
    </main>
  );
}
