"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { dibujoDelReloj, horaEnTexto, posicionDelDia, textoDelReloj } from "@/lib/cielo/cielo";
import { sinMovimiento } from "./movimiento";
import { useMinutos } from "./useMinutos";

// El reloj del día en el pie (06, «El reloj del día»): medio círculo con el sol que avanza de
// 6:00 a 19:00 y la luna de 19:00 a 6:00. Al cargar, el sol recorre el arco desde el inicio
// hasta su lugar en 1.5 s, desacelerando (07, «Pie de página»).
//
// `daypill` es el contenedor: la Fase 6 pone a la derecha la raya y el botón del día (`children`).

const RECORRIDO_MS = 1500;

export function RelojDelDia({ zona, children }: { zona: string; children?: ReactNode }) {
  const minutos = useMinutos(zona);
  const arco = useRef<SVGPathElement>(null);
  const cuerpo = useRef<SVGGElement>(null);
  const sol = useRef<SVGCircleElement>(null);
  const brillo = useRef<SVGCircleElement>(null);
  const tono0 = useRef<SVGStopElement>(null);
  const tono1 = useRef<SVGStopElement>(null);
  const primera = useRef(true);

  useEffect(() => {
    if (minutos == null) return;
    const { f, noche } = posicionDelDia(minutos);
    const dibujar = (x: number) => {
      const d = dibujoDelReloj(x, noche);
      cuerpo.current?.setAttribute("transform", d.cuerpo);
      arco.current?.setAttribute("d", d.arco);
      if (sol.current) sol.current.style.fill = d.color;
      if (brillo.current) brillo.current.style.fill = d.color;
      tono0.current?.setAttribute("stop-color", d.degradado[0]);
      tono1.current?.setAttribute("stop-color", d.degradado[1]);
    };
    if (!primera.current || sinMovimiento()) {
      primera.current = false;
      dibujar(f);
      return;
    }
    primera.current = false;
    let raf = 0;
    let terminado = false;
    const t0 = performance.now();
    const paso = (ahora: number) => {
      const k = Math.min(1, (ahora - t0) / RECORRIDO_MS);
      dibujar(f * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(paso);
      else terminado = true;
    };
    paso(t0);
    return () => {
      cancelAnimationFrame(raf);
      if (!terminado) primera.current = true; // React lo montó dos veces (desarrollo): que se vea entero
    };
  }, [minutos]);

  const noche = minutos != null && posicionDelDia(minutos).noche;
  return (
    <div className="daypill">
      <div
        className={noche ? "dayclock night" : "dayclock"}
        role="img"
        aria-label={minutos == null ? "Reloj del día" : textoDelReloj(minutos)}
      >
        <svg viewBox="0 0 96 54" aria-hidden="true">
          <defs>
            <mask id="reloj-mascara-luna" maskUnits="userSpaceOnUse" x="-8" y="-8" width="16" height="16">
              <rect x="-8" y="-8" width="16" height="16" fill="#fff" />
              <circle cx="3" cy="-2.4" r="5" fill="#000" />
            </mask>
            <linearGradient id="reloj-degradado" x1="10" y1="0" x2="86" y2="0" gradientUnits="userSpaceOnUse">
              <stop ref={tono0} offset="0" stopColor="#ffd166" />
              <stop ref={tono1} offset="1" stopColor="#ffb400" />
            </linearGradient>
          </defs>
          <g className="dc-stars">
            <circle cx="25" cy="19" r="1.1" />
            <circle className="s2" cx="48" cy="7" r="1.2" />
            <circle className="s3" cx="70" cy="20" r="1" />
          </g>
          <path className="dc-track" d="M10 46A38 38 0 0 1 86 46" />
          <path className="dc-arc" ref={arco} d="M10 46" />
          <path className="dc-base" d="M4 46h88" />
          <text className="dc-time-svg" x="48" y="40" textAnchor="middle">
            {minutos == null ? "" : horaEnTexto(minutos)}
          </text>
          <g ref={cuerpo} transform="translate(10 46)">
            <circle className="dc-glow" ref={brillo} r="9" />
            <circle className="dc-sun" ref={sol} r="5" />
            <circle className="dc-moon" r="6.2" mask="url(#reloj-mascara-luna)" />
          </g>
        </svg>
      </div>
      {children}
    </div>
  );
}
