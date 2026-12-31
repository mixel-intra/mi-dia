// El monito de pixeles de una persona (docs/02, sección 57). Dormido si no está en Mi día.

import { ALTO, ANCHO, cuadros, type Monito as Partes } from "@/lib/tablero/monito";

export function Monito({ de, px, dormido }: { de: Partes; px: number; dormido?: boolean }) {
  return (
    <svg className="n-pix" viewBox={`0 0 ${ANCHO} ${ALTO}`} width={ANCHO * px} height={ALTO * px} aria-hidden="true" shapeRendering="crispEdges">
      {cuadros(de, dormido).map(({ x, y, c }) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" style={{ fill: c }} />
      ))}
    </svg>
  );
}
