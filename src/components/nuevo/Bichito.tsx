// El avatar de pixeles de un robot (docs/02, sección 61): de la familia del bichito de Claude, para que
// nadie lo confunda con una persona.

import { ALTO_DE_ROBOT, ANCHO_DE_ROBOT, cuadrosDeRobot, type Pinta } from "@/lib/tablero/robots";

export function Bichito({ de, px }: { de: Pinta; /** Sin él, llena su lugar. */ px?: number }) {
  return (
    <svg className="n-pix" viewBox={`0 0 ${ANCHO_DE_ROBOT} ${ALTO_DE_ROBOT}`} width={px ? ANCHO_DE_ROBOT * px : undefined} height={px ? ALTO_DE_ROBOT * px : undefined} aria-hidden="true" shapeRendering="crispEdges">
      {cuadrosDeRobot(de).map(({ x, y, c }) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" style={{ fill: c }} />
      ))}
    </svg>
  );
}
