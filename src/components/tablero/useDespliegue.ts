"use client";

// «Más detalles» y el historial se abren creciendo de 0 a su altura (340 ms) y se cierran
// encogiéndose (220 ms), con la curva del prototipo (paquete 1, punto 1). Con «reducir
// movimiento» abren y cierran de golpe.

import { useEffect, type RefObject } from "react";

const CURVA = "cubic-bezier(.2,.8,.2,1)";

/**
 * Anima el <details> al tocar su <summary>. `cuerpo` es lo que crece (el contenido).
 * `presente`: cámbialo cuando el <details> aparece más tarde, para que se enganche.
 */
export function useDespliegue(detalles: RefObject<HTMLDetailsElement | null>, cuerpo: RefObject<HTMLElement | null>, presente: unknown = true) {
  useEffect(() => {
    const det = detalles.current;
    const body = cuerpo.current;
    const resumen = det?.querySelector(":scope > summary");
    if (!det || !body || !resumen) return;
    let animacion: Animation | null = null;

    const alTocar = (e: Event) => {
      e.preventDefault();
      if (animacion) return;
      const abrir = !det.open;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof body.animate !== "function") {
        det.open = abrir;
        return;
      }
      body.style.overflow = "hidden";
      if (abrir) {
        det.open = true;
        // Lo de adentro que se mide al verse (las notas que crecen) se acomoda antes de medir el alto.
        det.dispatchEvent(new Event("despliegue"));
      }
      const alto = abrir ? body.scrollHeight : body.offsetHeight;
      const cerrado = { height: "0px", opacity: 0 };
      const abierto = { height: `${alto}px`, opacity: 1 };
      animacion = body.animate(abrir ? [cerrado, abierto] : [abierto, cerrado], { duration: abrir ? 340 : 220, easing: CURVA });
      const alTerminar = () => {
        if (!abrir) det.open = false;
        body.style.overflow = "";
        animacion = null;
      };
      animacion.onfinish = alTerminar;
      animacion.oncancel = alTerminar;
    };

    resumen.addEventListener("click", alTocar);
    return () => {
      resumen.removeEventListener("click", alTocar);
      animacion?.cancel();
    };
  }, [detalles, cuerpo, presente]);
}
