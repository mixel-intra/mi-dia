// Confeti a la medida del logro (07, «Confeti»; 02 §12). Port del prototype/src/body.html
// (confetti, confettiEpic, fxTick): un lienzo a pantalla completa que no bloquea clics.
//
// - Chico: 46 piezas desde la palomita, hacia arriba en abanico.
// - Grande: un cañón desde cada esquina inferior (120 piezas) y 260 lloviendo desde arriba.
// Colores: azul de Hoy, verde, naranja, tinta y un gris claro; un cuarto de las piezas redondas.
// Con movimiento reducido no hay confeti, pero el teléfono sí vibra.

import { sinMovimiento } from "./movimiento";

export interface Punto {
  x: number;
  y: number;
}

interface Pieza {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  r: number;
  vr: number;
  c: string;
  g?: number;
  life: number;
  ttl: number;
  round: boolean;
}

let lienzo: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let piezas: Pieza[] = [];
let raf = 0;

// Prepara el lienzo al tamaño de la ventana y devuelve los colores de la paleta activa.
function preparar(): string[] {
  if (!lienzo || !lienzo.isConnected) {
    lienzo = document.createElement("canvas");
    lienzo.className = "confeti";
    lienzo.setAttribute("aria-hidden", "true");
    document.body.append(lienzo);
    ctx = lienzo.getContext("2d");
  }
  const d = Math.min(window.devicePixelRatio || 1, 2);
  lienzo.width = window.innerWidth * d;
  lienzo.height = window.innerHeight * d;
  ctx?.setTransform(d, 0, 0, d, 0, 0);
  const cs = getComputedStyle(document.documentElement);
  return ["--t-doing", "--ok", "--warn", "--ink"].map((v) => cs.getPropertyValue(v).trim()).concat("#b9bfcc");
}

function cuadro() {
  if (!ctx) return;
  const W = window.innerWidth;
  const H = window.innerHeight;
  ctx.clearRect(0, 0, W, H);
  piezas = piezas.filter((p) => p.life < p.ttl && p.y < H + 24);
  for (const p of piezas) {
    p.life++;
    p.vx *= 0.985;
    p.vy = p.vy * 0.985 + (p.g ?? 0.34);
    p.x += p.vx;
    p.y += p.vy;
    p.r += p.vr;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (p.ttl - p.life) / 16);
    ctx.fillStyle = p.c;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.r);
    if (p.round) {
      ctx.beginPath();
      ctx.arc(0, 0, p.h * 0.6, 0, 6.283);
      ctx.fill();
    } else {
      ctx.scale(1, Math.cos(p.life * 0.24 + p.r));
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    }
    ctx.restore();
  }
  if (piezas.length) raf = requestAnimationFrame(cuadro);
  else {
    raf = 0;
    ctx.clearRect(0, 0, W, H);
  }
}

function arrancar() {
  if (!raf) raf = requestAnimationFrame(cuadro);
}

/** Confeti chico: al marcar una ficha como hecha, desde la palomita. */
export function confetiChico(o: Punto) {
  if (sinMovimiento()) return;
  const colores = preparar();
  for (let i = 0; i < 46; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
    const sp = 5.5 + Math.random() * 6;
    piezas.push({
      x: o.x,
      y: o.y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 1.5,
      w: 5 + Math.random() * 5,
      h: 3 + Math.random() * 4,
      r: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 0.45,
      c: colores[i % colores.length],
      life: 0,
      ttl: 66 + Math.random() * 30,
      round: Math.random() < 0.25,
    });
  }
  arrancar();
}

/** Confeti grande: plan cumplido, tablero limpio, racha de 5, cerrar el día con todo cumplido. */
export function confetiGrande() {
  if (sinMovimiento()) return;
  const colores = preparar();
  const W = window.innerWidth;
  const H = window.innerHeight;
  const pieza = (o: Pick<Pieza, "x" | "y" | "vx" | "vy" | "g" | "ttl">) =>
    piezas.push({
      ...o,
      w: 5 + Math.random() * 6,
      h: 3 + Math.random() * 4,
      r: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 0.45,
      c: colores[(Math.random() * colores.length) | 0],
      life: 0,
      round: Math.random() < 0.25,
    });
  for (let lado = 0; lado < 2; lado++)
    for (let i = 0; i < 120; i++) {
      const a = 0.25 + Math.random() * 0.95;
      const sp = 13 + Math.random() * (H / 38);
      pieza({ x: lado ? W : 0, y: H, vx: Math.cos(a) * sp * (lado ? -1 : 1), vy: -Math.sin(a) * sp, g: 0.3, ttl: 120 + Math.random() * 50 });
    }
  for (let i = 0; i < 260; i++)
    pieza({
      x: Math.random() * W,
      y: -20 - Math.random() * H * 0.9,
      vx: (Math.random() - 0.5) * 2.4,
      vy: 1.5 + Math.random() * 3,
      g: 0.06,
      ttl: 330 + Math.random() * 90,
    });
  arrancar();
}

/** Celebra: confeti del tamaño del logro y, en teléfono, vibración corta o más larga. */
export function celebrar(grande: boolean, origen?: Punto) {
  if (grande) confetiGrande();
  else confetiChico(origen ?? { x: window.innerWidth / 2, y: window.innerHeight * 0.38 });
  try {
    navigator.vibrate?.(grande ? [14, 40, 20, 40, 26] : 10);
  } catch {
    // sin vibración
  }
}
