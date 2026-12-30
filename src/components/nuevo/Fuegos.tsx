"use client";

// Los fuegos artificiales de «Año nuevo» (docs/02, sección 51): suben desde la ciudad y se abren
// en el cielo. Uno a la vez, con calma; adentro del tablero son más tenues y más espaciados.

import { useEffect, useRef } from "react";
import { movimientoReducido } from "../tablero/useFlip";

interface Chispa {
  x: number;
  y: number;
  /** Por dónde pasó, para dibujar su estela. */
  cola: number[];
  vx: number;
  vy: number;
  /** Lo que le queda, de 1 a 0, y cuánto pierde por segundo. */
  vida: number;
  gasto: number;
  color: string;
  grueso: number;
  /** Solo el que sube: a qué altura se abre. */
  abre?: number;
}

/** Oro, plata, azul y coral: los de siempre en una noche de año nuevo. */
const COLORES = ["255,206,128", "240,244,255", "134,184,255", "255,150,128"];
/** A qué altura de la foto está la ciudad. */
const CIUDAD = 0.73;
const entre = (a: number, b: number) => a + Math.random() * (b - a);

export function Fuegos({ dentro }: { dentro: boolean }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = lienzo.current;
    const g = c?.getContext("2d");
    if (!c || !g || movimientoReducido()) return;
    let [W, H, suelo] = [0, 0, 0];
    const medir = () => {
      const k = Math.min(window.devicePixelRatio || 1, 2);
      [W, H] = [c.clientWidth, c.clientHeight];
      c.width = W * k;
      c.height = H * k;
      g.setTransform(k, 0, 0, k, 0, 0);
      const raiz = getComputedStyle(document.documentElement);
      const de = (v: string) => parseFloat(raiz.getPropertyValue(v)) || 0;
      suelo = de("--n-fy") + de("--n-fh") * CIUDAD - c.getBoundingClientRect().top;
    };
    medir();
    window.addEventListener("resize", medir);

    let chispas: Chispa[] = [];
    let [cuadro, reloj, antes] = [0, 0, 0];

    const lanzar = () => {
      const alto = suelo * entre(0.7, 0.92);
      const g0 = 260;
      chispas.push({ cola: [], x: W * entre(0.14, 0.86), y: suelo, vx: entre(-14, 14), vy: -Math.sqrt(2 * g0 * alto), vida: 1, gasto: 0, color: COLORES[0], grueso: 1.6, abre: suelo - alto });
      if (!cuadro) {
        antes = performance.now();
        cuadro = requestAnimationFrame(pintar);
      }
      reloj = window.setTimeout(lanzar, dentro ? entre(5200, 9000) : entre(1500, 3400));
    };

    const abrir = (p: Chispa) => {
      const color = COLORES[Math.floor(Math.random() * COLORES.length)];
      const centro = Math.random() < 0.4 ? COLORES[1] : color;
      const fuerza = Math.min(W, H) * entre(0.24, 0.4);
      const cuantas = W < 700 ? 58 : 92;
      for (let i = 0; i < cuantas; i++) {
        const a = (i / cuantas) * Math.PI * 2 * 7.03;
        // Por igual sobre una esfera: así se ve redondo y no como un anillo.
        const r = Math.sqrt(1 - entre(-1, 1) ** 2) * fuerza * entre(0.92, 1.06);
        chispas.push({ cola: [], x: p.x, y: p.y, vx: Math.cos(a) * r, vy: Math.sin(a) * r, vida: 1, gasto: entre(0.36, 0.6), color: i % 3 ? color : centro, grueso: entre(1, 2) });
      }
    };

    const pintar = (ahora: number) => {
      const dt = Math.min(0.04, (ahora - antes) / 1000);
      antes = ahora;
      g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      g.lineCap = "round";
      const siguen: Chispa[] = [];
      for (const p of chispas) {
        p.cola.push(p.x, p.y);
        if (p.cola.length > 18) p.cola.splice(0, 2);
        const sube = p.abre !== undefined;
        if (!sube) {
          const freno = Math.exp(-dt * 1.7);
          p.vx *= freno;
          p.vy *= freno;
        }
        p.vy += (sube ? 260 : 52) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vida -= p.gasto * dt;
        if (sube && (p.vy > -24 || p.y <= p.abre!)) {
          abrir(p);
          continue;
        }
        if (p.vida <= 0) continue;
        const brillo = sube ? 0.5 : p.vida ** 1.5 * (p.vida < 0.4 ? entre(0.4, 1) : 1);
        g.strokeStyle = `rgba(${p.color},${brillo.toFixed(3)})`;
        g.lineWidth = p.grueso;
        // La cola, tenue; la punta, viva.
        for (const [desde, fuerza] of [[0, 0.3], [Math.max(0, p.cola.length - 6), 1]]) {
          g.globalAlpha = fuerza;
          g.beginPath();
          g.moveTo(p.cola[desde], p.cola[desde + 1]);
          for (let i = desde + 2; i < p.cola.length; i += 2) g.lineTo(p.cola[i], p.cola[i + 1]);
          g.lineTo(p.x, p.y);
          g.stroke();
        }
        g.globalAlpha = 1;
        siguen.push(p);
      }
      chispas = siguen;
      if (chispas.length) cuadro = requestAnimationFrame(pintar);
      else {
        // El cielo vuelve a quedar limpio y nada trabaja hasta el siguiente.
        cuadro = 0;
        g.clearRect(0, 0, W, H);
      }
    };

    const alVer = () => {
      window.clearTimeout(reloj);
      if (!document.hidden) reloj = window.setTimeout(lanzar, 500);
    };
    alVer();
    document.addEventListener("visibilitychange", alVer);
    return () => {
      cancelAnimationFrame(cuadro);
      window.clearTimeout(reloj);
      window.removeEventListener("resize", medir);
      document.removeEventListener("visibilitychange", alVer);
    };
  }, [dentro]);
  return <canvas className="n-fuegos" ref={lienzo} />;
}
