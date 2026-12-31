// El monito de pixeles de una persona (docs/02, sección 57). De pie si está, dormido si no, y en su
// computadora si está en junta o concentrado.

import { ALTO, ANCHO, CABEZA, cuadros, type Monito as Partes, type Pose } from "@/lib/tablero/monito";

export function Monito({ de, px, pose, cabeza }: { de: Partes; px: number; pose?: Pose; /** Solo de los hombros para arriba. */ cabeza?: boolean }) {
  const alto = cabeza ? CABEZA + 1 : ALTO;
  const lista = cuadros(de, pose);
  return (
    <svg className="n-pix" viewBox={`0 0 ${ANCHO} ${alto}`} width={ANCHO * px} height={alto * px} aria-hidden="true" shapeRendering="crispEdges">
      {(cabeza ? lista.filter((q) => q.y < alto && q.x >= 0 && q.x < ANCHO) : lista).map(({ x, y, c }) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" style={{ fill: c }} />
      ))}
    </svg>
  );
}
