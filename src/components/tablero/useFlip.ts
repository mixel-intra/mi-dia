"use client";

// Fichas que se recorren (docs/07, Tablero): antes de un cambio se mide dónde estaba cada
// ficha; después de pintar, cada una se desliza de su lugar anterior al nuevo (técnica FLIP).
// La que cambió de columna o es nueva entra con un fundido.

import { useLayoutEffect, useRef, type RefObject } from "react";

const CURVA = "cubic-bezier(.2,.8,.2,1)";

export function movimientoReducido(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface Medida {
  rects: Map<string, DOMRect>;
  ms: number;
  entrada: boolean;
}

export function useFlip(contenedor: RefObject<HTMLElement | null>) {
  const medida = useRef<Medida | null>(null);

  function preparar(ms = 280, entrada = true) {
    const raiz = contenedor.current;
    if (!raiz || movimientoReducido()) return;
    const rects = new Map<string, DOMRect>();
    raiz.querySelectorAll<HTMLElement>(".card[data-id]").forEach((el) => {
      if (!el.classList.contains("is-source")) rects.set(el.dataset.id!, el.getBoundingClientRect());
    });
    medida.current = { rects, ms, entrada };
  }

  // Corre después de cada render; solo anima si alguien llamó a preparar().
  useLayoutEffect(() => {
    const m = medida.current;
    const raiz = contenedor.current;
    if (!m || !raiz) return;
    medida.current = null;
    raiz.querySelectorAll<HTMLElement>(".card[data-id]").forEach((el) => {
      if (el.classList.contains("is-source")) return;
      const antes = m.rects.get(el.dataset.id!);
      const ahora = el.getBoundingClientRect();
      if (!antes || Math.abs(antes.left - ahora.left) > 4) {
        if (m.entrada) {
          el.animate(
            [
              { opacity: 0, transform: "translateY(-6px) scale(.97)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: 260, easing: CURVA },
          );
        }
        return;
      }
      const dy = antes.top - ahora.top;
      if (!dy) return;
      el.getAnimations().forEach((a) => a.cancel());
      el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: m.ms, easing: CURVA });
    });
  });

  return preparar;
}
