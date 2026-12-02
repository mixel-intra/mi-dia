"use client";

// Si el tablero no se pudo cargar (sin conexión con la base). La Fase 8 revisa los errores de red.
export default function ErrorDelTablero({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="provisional">
      <h1>Mi día</h1>
      <p>No se pudo cargar tu tablero. Revisa tu conexión.</p>
      <button className="boton" type="button" onClick={reset}>
        Intentar de nuevo
      </button>
    </main>
  );
}
