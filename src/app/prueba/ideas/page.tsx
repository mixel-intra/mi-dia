import { notFound } from "next/navigation";
import { Ideas } from "./ideas";
import "./ideas.css";

// Solo en desarrollo: prototipos para decidir antes de construir (08, «Lo que sigue»):
// la prioridad en cuadrante (Fase 10) y las etiquetas propias (Fase 9). Nada se guarda.
// En producción no existe (404).
export const metadata = { title: "Ideas · Mi día" };

export default function PaginaIdeas() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Ideas />;
}
