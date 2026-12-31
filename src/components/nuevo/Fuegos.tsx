"use client";

// Los fuegos artificiales de «Año nuevo» (docs/02, sección 51): suben desde la ciudad, se abren y
// caen despacio. Hay tres formas (bola, palmera que llora y bola con corazón de otro color) para
// que nunca se vean dos iguales; adentro del tablero son más tenues y más espaciados.

import { useEffect, useRef } from "react";
import { movimientoReducido } from "../tablero/useFlip";

interface Chispa {
  x: number;
  y: number;
  /** Por dónde pasó, para dibujar su estela, y cuántos puntos guarda. */
  cola: number[];
  largo: number;
  vx: number;
  vy: number;
  /** Cuánto la frena el aire y cuánto la jala el suelo. */
  freno: number;
  peso: number;
  /** Lo que le queda, de 1 a 0, y cuánto pierde por segundo. */
  vida: number;
  gasto: number;
  color: string;
  /** De qué color se apaga. */
  fin: string;
  grueso: number;
  /** Solo el que sube: a qué altura se abre. */
  abre?: number;
}

interface Destello {
  x: number;
  y: number;
  radio: number;
  vida: number;
  color: string;
}

const ORO = "255,200,112";
const PLATA = "240,244,255";
/** Afuera, corazón y con qué se apaga. */
const TONOS: [string, string, string][] = [
  [ORO, PLATA, "255,150,70"],
  ["255,110,120", ORO, "255,170,110"],
  ["110,170,255", PLATA, "150,190,255"],
  ["104,226,170", ORO, "190,240,180"],
  ["196,140,255", "255,150,205", "170,150,255"],
  ["255,128,190", PLATA, "255,180,150"],
  ["94,218,236", "196,140,255", "170,230,255"],
  [PLATA, "110,170,255", ORO],
];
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
    let destellos: Destello[] = [];
    let [cuadro, reloj, antes, tono] = [0, 0, 0, Math.floor(Math.random() * TONOS.length)];

    const subir = () => {
      const alto = suelo * entre(0.58, 0.93);
      const peso = 260;
      chispas.push({ cola: [], largo: 20, x: W * entre(0.1, 0.9), y: suelo, vx: entre(-16, 16), vy: -Math.sqrt(2 * peso * alto), freno: 0, peso, vida: 1, gasto: 0, color: ORO, fin: ORO, grueso: 1.4, abre: suelo - alto });
    };

    const lanzar = () => {
      // Casi siempre uno o dos; de vez en cuando, varios juntos.
      const azar = Math.random();
      const cuantos = dentro ? (azar < 0.3 ? 2 : 1) : azar < 0.18 ? 4 : azar < 0.6 ? 2 : 1;
      for (let i = 0; i < cuantos; i++) subir();
      if (!cuadro) {
        antes = performance.now();
        cuadro = requestAnimationFrame(pintar);
      }
      reloj = window.setTimeout(lanzar, dentro ? entre(3200, 5600) : entre(900, 1900));
    };

    const abrir = (p: Chispa) => {
      // Nunca dos seguidos del mismo color.
      tono = (tono + 1 + Math.floor(Math.random() * (TONOS.length - 1))) % TONOS.length;
      const azar = Math.random();
      const palmera = azar < 0.36;
      const corazon = azar > 0.66;
      const [fuera, centro, fin] = TONOS[palmera && Math.random() < 0.6 ? 0 : tono];
      const radio = Math.min(W, H) * (palmera ? entre(0.3, 0.42) : entre(0.24, 0.42));
      const chico = W < 700;
      const bola = (cuantas: number, fuerza: number, color: string, hueca: boolean) => {
        for (let i = 0; i < cuantas; i++) {
          const a = Math.random() * Math.PI * 2;
          // Repartidas sobre una esfera: así se ve redondo y no como un anillo.
          const r = Math.sqrt(1 - entre(-1, 1) ** 2) * fuerza * (hueca ? entre(0.94, 1.05) : entre(0.45, 1.05));
          chispas.push({
            cola: [],
            largo: palmera ? 56 : 26,
            x: p.x,
            y: p.y,
            vx: Math.cos(a) * r + p.vx,
            vy: Math.sin(a) * r - (palmera ? 26 : 8),
            freno: palmera ? 1.35 : 1.6,
            peso: palmera ? 78 : 50,
            vida: 1,
            gasto: (palmera ? entre(0.17, 0.27) : entre(0.24, 0.42)) * (dentro ? 1.35 : 1),
            color,
            fin,
            grueso: palmera ? entre(0.8, 1.5) : entre(1, 1.9),
          });
        }
      };
      bola(palmera ? (chico ? 46 : 84) : chico ? 60 : 104, radio * 1.5, fuera, !palmera);
      if (corazon) bola(chico ? 24 : 40, radio * 0.68, centro, true);
      destellos.push({ x: p.x, y: p.y, radio: radio * 1.15, vida: 1, color: fuera });
    };

    const pintar = (ahora: number) => {
      const dt = Math.min(0.04, (ahora - antes) / 1000);
      antes = ahora;
      g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      g.lineCap = "round";
      // Al abrirse, el cielo se ilumina un momento.
      destellos = destellos.filter((d) => (d.vida -= dt * 1.5) > 0);
      for (const d of destellos) {
        const luz = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.radio);
        luz.addColorStop(0, `rgba(${d.color},${(0.26 * d.vida ** 2).toFixed(3)})`);
        luz.addColorStop(1, `rgba(${d.color},0)`);
        g.fillStyle = luz;
        g.fillRect(d.x - d.radio, d.y - d.radio, d.radio * 2, d.radio * 2);
      }
      const siguen: Chispa[] = [];
      for (const p of chispas) {
        p.cola.push(p.x, p.y);
        if (p.cola.length > p.largo) p.cola.splice(0, 2);
        const sube = p.abre !== undefined;
        const freno = Math.exp(-dt * p.freno);
        p.vx *= freno;
        p.vy = p.vy * freno + p.peso * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vida -= p.gasto * dt;
        if (sube && (p.vy > -24 || p.y <= p.abre!)) {
          abrir(p);
          continue;
        }
        if (p.vida <= 0) continue;
        // Cae encendida casi todo el camino y al final titila.
        const brillo = sube ? 0.45 : Math.min(1, p.vida * 1.7) * (p.vida < 0.35 ? entre(0.35, 1) : 1);
        g.strokeStyle = `rgba(${p.vida < 0.55 ? p.fin : p.color},${brillo.toFixed(3)})`;
        g.lineWidth = p.grueso;
        // La cola, tenue; la punta, viva.
        for (const [desde, fuerza] of [[0, 0.26], [Math.max(0, p.cola.length - 6), 1]]) {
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
        destellos = [];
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
