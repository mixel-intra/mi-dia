import { notFound } from "next/navigation";
import { EscenaAmanecer, EscenaAnochecer } from "@/components/cielo/Escenas";
import "./escenas-prueba.css";

// Solo en desarrollo: las ilustraciones de «Empezar mi día» y «Cerrar mi día» dentro de un
// diálogo abierto, para compararlas con el prototipo (`pnpm capturas`) mientras la Fase 6
// construye los diálogos de verdad. En producción no existe (404).
export const metadata = { title: "Escenas · Mi día" };

export default function Escenas() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="escenas-prueba">
      <dialog open className="ritual-dlg" id="plan" aria-label="Amanecer">
        <EscenaAmanecer />
      </dialog>
      <dialog open className="ritual-dlg" id="closeDay" aria-label="Anochecer">
        <EscenaAnochecer />
      </dialog>
    </main>
  );
}
