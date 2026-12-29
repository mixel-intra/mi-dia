// Los brillitos de pixeles de un «gracias» (docs/02, sección 49). Salen alrededor del mensaje y se
// van solos; viven fuera de React porque el mensaje cambia de id al guardarse.

import { movimientoReducido } from "../tablero/useFlip";

/** Una estrella de pixeles en una cuadrícula de 9. */
const GRANDE = "M4 0h1v9H4zM0 4h9v1H0zM3 3h3v3H3z";
const CHICA = "M4 2h1v5H4zM2 4h5v1H2z";
/** Dónde va cada una, en fracciones del globo y sin tapar la letra; 1 = chica. */
const LUGARES = [
  [-0.05, 0.3, 1],
  [0.08, -0.32, 0],
  [0.3, -0.38, 1],
  [0.55, -0.3, 1],
  [0.8, -0.4, 0],
  [1.03, -0.1, 1],
  [1.04, 0.8, 0],
  [0.72, 1.32, 1],
  [0.42, 1.36, 0],
  [0.14, 1.28, 1],
] as const;

export function brillar(caja: HTMLElement | null, id: string): void {
  const globo = caja?.querySelector<HTMLElement>(`[data-m="${CSS.escape(id)}"]`);
  if (!caja || !globo || movimientoReducido()) return;
  // Se suma lo de cada contenedor en vez de medir en pantalla: el globo todavía viene entrando.
  let [x0, y0] = [0, 0];
  for (let e: HTMLElement | null = globo; e && e !== caja; e = e.offsetParent as HTMLElement | null) {
    x0 += e.offsetLeft;
    y0 += e.offsetTop;
  }
  const capa = document.createElement("div");
  capa.className = "n-brillos";
  capa.setAttribute("aria-hidden", "true");
  capa.style.cssText = `left:${x0}px;top:${y0}px;width:${globo.offsetWidth}px;height:${globo.offsetHeight}px`;
  capa.innerHTML = LUGARES.map(
    ([x, y, chica], i) => `<svg viewBox="0 0 9 9" shape-rendering="crispEdges" style="left:${x * 100}%;top:${y * 100}%;animation-delay:${((i * 7) % 10) * 85}ms"><path d="${chica ? CHICA : GRANDE}"/></svg>`,
  ).join("");
  caja.append(capa);
  window.setTimeout(() => capa.remove(), 2400);
}
