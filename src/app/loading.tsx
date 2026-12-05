import { cieloA, scriptDelCielo } from "@/lib/cielo/cielo";
import { minutosDelDia, ZONA_DEL_EQUIPO } from "@/lib/tiempo/tiempo";

// Sale en cuanto el servidor recibe la visita, mientras el tablero espera a la base (decisión 118).
// Sin esto la pantalla se quedaba en blanco hasta tener todo. El cielo va con la zona del equipo
// para no mostrar la paleta clara de noche; el tablero pone después el de la zona de cada quien.
// Safari no pinta una página a medio cargar con tan poco texto: el sol (un SVG en línea, sin
// pedir nada a la red) es lo que hace que sí la muestre.
export default function Cargando() {
  const cielo = cieloA(minutosDelDia(ZONA_DEL_EQUIPO, new Date()));
  return (
    <main className="provisional" role="status" aria-live="polite">
      <script dangerouslySetInnerHTML={{ __html: scriptDelCielo(cielo) }} />
      <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="9" fill="#f5a623" />
        <path
          d="M24 4v6M24 38v6M4 24h6M38 24h6M9.9 9.9l4.2 4.2M33.9 33.9l4.2 4.2M9.9 38.1l4.2-4.2M33.9 14.1l4.2-4.2"
          stroke="#f5a623"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <h1>Mi día</h1>
      <p>Cargando…</p>
    </main>
  );
}
