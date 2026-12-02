import { notFound } from "next/navigation";
import { PruebaTablero } from "./prueba-tablero";

// Solo en desarrollo: el tablero con datos de ejemplo en memoria, sin base ni sesión.
// Sirve para las pruebas con Playwright (e2e/) y para ver el tablero sin la Fase 1.
// En producción no existe (404) y el proxy solo la deja pasar sin sesión en desarrollo.
export const metadata = { title: "Prueba · Mi día" };

export default function Prueba() {
  if (process.env.NODE_ENV === "production") notFound();
  return <PruebaTablero />;
}
