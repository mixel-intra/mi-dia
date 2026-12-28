"use client";

// Quién tiene Mi día abierto (docs/02, sección 41). Avisa cada minuto mientras me muevo; a los
// 5 minutos sin moverme deja de avisar y el punto se apaga solo.

import { useEffect, useRef, useState } from "react";
import { CADA_CUANTO, sigoAqui } from "@/lib/tablero/presencia";

const MOVERSE = ["pointermove", "pointerdown", "keydown", "wheel", "touchmove"] as const;

export function useQuienEsta(prendido: boolean, preguntar: (aqui: boolean) => Promise<string[]>) {
  const [aqui, setAqui] = useState(true);
  const [otros, setOtros] = useState<readonly string[]>([]);
  // La función cambia en cada pintada; el conteo de los 5 minutos no se debe reiniciar con ella.
  const pregunta = useRef(preguntar);
  useEffect(() => {
    pregunta.current = preguntar;
  });
  useEffect(() => {
    if (!prendido) return;
    let vigente = true;
    let movio = Date.now();
    let estaba = true;
    const latir = () => {
      estaba = sigoAqui(Date.now(), movio);
      setAqui(estaba);
      // Ni me muevo ni la estoy viendo: no hay a quién contarle.
      if (!estaba && document.visibilityState === "hidden") return;
      pregunta.current(estaba).then(
        (l) => vigente && setOtros((a) => (a.join() === [...l].sort().join() ? a : [...l].sort())),
        () => undefined,
      );
    };
    let donde = "";
    const moverse = (e: Event) => {
      // El navegador repite «pointermove» al cambiar la página bajo un cursor quieto: no cuenta.
      if (e.type === "pointermove") {
        const aca = `${(e as PointerEvent).screenX},${(e as PointerEvent).screenY}`;
        if (aca === donde) return;
        donde = aca;
      }
      movio = Date.now();
      if (!estaba) latir();
    };
    const volver = () => {
      if (document.visibilityState !== "visible") return;
      movio = Date.now();
      latir();
    };
    latir();
    const t = window.setInterval(latir, CADA_CUANTO);
    for (const e of MOVERSE) window.addEventListener(e, moverse, { passive: true });
    document.addEventListener("visibilitychange", volver);
    return () => {
      vigente = false;
      clearInterval(t);
      for (const e of MOVERSE) window.removeEventListener(e, moverse);
      document.removeEventListener("visibilitychange", volver);
    };
  }, [prendido]);
  return { aqui, otros };
}
