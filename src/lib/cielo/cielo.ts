// El cielo y el reloj del día (docs/06-diseno.md, «El cielo» y «El reloj del día»).
//
// Funciones puras: reciben los minutos desde la medianoche en la zona del usuario
// (src/lib/tiempo: minutosDelDia) y devuelven lo que la pantalla pinta. Los números salen
// de design/sky.json, la misma tabla que usa el prototipo; aquí no se copian.

import sky from "../../../design/sky.json";
import { FIN_DEL_DIA, INICIO_DEL_DIA } from "@/lib/tiempo/tiempo";

type RGB = readonly [number, number, number];
type RGBA = readonly [number, number, number, number];

interface Fila {
  f: number;
  top: RGB;
  mid: RGB;
  glow: RGBA;
  fuerza: number;
  alcance: number;
}

const FILAS: readonly Fila[] = sky.filas.map((r) => ({
  f: r.f,
  top: r.top_rgb as unknown as RGB,
  mid: r.mid_rgb as unknown as RGB,
  glow: r.glow_rgba as unknown as RGBA,
  fuerza: r.strength,
  alcance: r.reach,
}));

const PARADAS_DEL_SOL = sky.sol_del_reloj.paradas.map((p) => ({ f: p.f, rgb: p.rgb as unknown as RGB }));

/** Color de la luna en el reloj, de 19:00 a 6:00. */
export const COLOR_DE_LA_LUNA = "#5b7fe0";

/** Variables CSS del cielo; las registra design/tokens.css con @property para que cambien en 1.2 s. */
export interface VariablesDelCielo {
  "--sky-top": string;
  "--sky-mid": string;
  "--glow": string;
  "--sky-k": string;
}

export interface Cielo {
  /** De 19:00 a 6:00: paleta nocturna (`data-night` en la raíz) y luna en el reloj. */
  noche: boolean;
  /** Posición en el arco del reloj, de 0 a 1 (de día, de 6:00 a 19:00; de noche, de 19:00 a 6:00). */
  f: number;
  variables: VariablesDelCielo;
}

const acotar = (n: number) => Math.max(0, Math.min(1, n));

/** Posición en el día. De día f = (min − 360) / 780; de noche la luna recorre el arco en 660 minutos. */
export function posicionDelDia(minutos: number): { f: number; noche: boolean } {
  const noche = minutos < INICIO_DEL_DIA || minutos >= FIN_DEL_DIA;
  const duracionNoche = 24 * 60 - (FIN_DEL_DIA - INICIO_DEL_DIA);
  const f = noche
    ? ((minutos - FIN_DEL_DIA + 24 * 60) % (24 * 60)) / duracionNoche
    : (minutos - INICIO_DEL_DIA) / (FIN_DEL_DIA - INICIO_DEL_DIA);
  return { f: acotar(f), noche };
}

// Interpolación lineal entre la fila anterior y la siguiente a f.
function entreFilas(f: number, valor: (fila: Fila) => readonly number[]): number[] {
  for (let i = 1; i < FILAS.length; i++) {
    if (f <= FILAS[i].f) {
      const a = FILAS[i - 1];
      const b = FILAS[i];
      const t = (f - a.f) / (b.f - a.f || 1);
      const va = valor(a);
      const vb = valor(b);
      return va.map((v, j) => v + (vb[j] - v) * t);
    }
  }
  return [...valor(FILAS[FILAS.length - 1])];
}

// Mismo texto que el prototipo: canales redondeados y opacidad con tres decimales.
function rgba([r, g, b, a]: readonly number[]): string {
  return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${(a ?? 1).toFixed(3)})`;
}

/** El cielo a cierta hora: variables CSS y si es de noche. */
export function cieloA(minutos: number): Cielo {
  const { f, noche } = posicionDelDia(minutos);
  if (noche) {
    const n = sky.noche;
    return {
      noche,
      f,
      variables: { "--sky-top": n["--sky-top"], "--sky-mid": n["--sky-mid"], "--glow": n["--glow"], "--sky-k": n["--sky-k"].toFixed(3) },
    };
  }
  const [fuerza, alcance] = entreFilas(f, (r) => [r.fuerza, r.alcance]);
  const top = entreFilas(f, (r) => r.top);
  const mid = entreFilas(f, (r) => r.mid);
  return {
    noche,
    f,
    variables: {
      "--sky-top": rgba([...top, fuerza]),
      "--sky-mid": rgba([...mid, fuerza * 0.85]),
      "--glow": rgba(entreFilas(f, (r) => r.glow)),
      "--sky-k": alcance.toFixed(3),
    },
  };
}

/** Color del sol: amarillo al amanecer, intenso al mediodía, naranja en la hora dorada, rojo-naranja al atardecer. */
export function colorDelSol(f: number, noche = false): string {
  if (noche) return COLOR_DE_LA_LUNA;
  for (let i = 1; i < PARADAS_DEL_SOL.length; i++) {
    if (f <= PARADAS_DEL_SOL[i].f) {
      const a = PARADAS_DEL_SOL[i - 1];
      const b = PARADAS_DEL_SOL[i];
      const t = (f - a.f) / (b.f - a.f);
      return `rgb(${a.rgb.map((v, k) => Math.round(v + (b.rgb[k] - v) * t)).join(",")})`;
    }
  }
  const ultima = PARADAS_DEL_SOL[PARADAS_DEL_SOL.length - 1].rgb;
  return `rgb(${ultima.join(",")})`;
}

const [CX, CY] = sky.reloj.centro;
const RADIO = sky.reloj.radio;

/** Punto del arco del reloj (SVG 96 × 54): x = 48 − 38·cos(πf), y = 46 − 38·sin(πf). */
export function puntoDelArco(f: number): { x: number; y: number } {
  const a = Math.PI * f;
  return { x: CX - RADIO * Math.cos(a), y: CY - RADIO * Math.sin(a) };
}

/** Lo que dibuja el reloj: dónde va el sol (o la luna), hasta dónde llega el arco y sus colores. */
export function dibujoDelReloj(f: number, noche: boolean) {
  const cuerpo = puntoDelArco(f);
  // De noche el arco se detiene un poco antes de la luna.
  const fin = puntoDelArco(Math.max(0, f - (noche ? 0.22 / Math.PI : 0)));
  const color = colorDelSol(f, noche);
  return {
    cuerpo: `translate(${cuerpo.x.toFixed(2)} ${cuerpo.y.toFixed(2)})`,
    arco: `M10 46A38 38 0 0 1 ${fin.x.toFixed(2)} ${fin.y.toFixed(2)}`,
    color,
    degradado: [noche ? "#27325f" : "#ffd166", color] as const,
  };
}

const formatoHora = new Intl.DateTimeFormat("es-MX", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });

/** «9:00 a.m.», como el prototipo (toLocaleTimeString es-MX). */
export function horaEnTexto(minutos: number): string {
  return formatoHora.format(new Date(Date.UTC(2000, 0, 1, Math.floor(minutos / 60), minutos % 60)));
}

/** Lo que oye un lector de pantalla del reloj. */
export function textoDelReloj(minutos: number): string {
  const { f, noche } = posicionDelDia(minutos);
  const hora = horaEnTexto(minutos).replace(/\.?$/, "."); // «9:00 a.m.», sin un punto de más
  return `Son las ${hora} ${noche ? "Es de noche." : `Va el ${Math.round(f * 100)}% del día.`}`;
}

/** Script en línea que pone el cielo y la paleta de la hora antes de pintar, para que no parpadee la otra. */
export function scriptDelCielo(cielo: Cielo): string {
  const pares = Object.entries(cielo.variables)
    .map(([k, v]) => `s.setProperty(${JSON.stringify(k)},${JSON.stringify(v)});`)
    .join("");
  return `(function(){var r=document.documentElement,s=r.style;${pares}r.toggleAttribute("data-night",${cielo.noche});${cielo.noche ? 'r.removeAttribute("data-theme")' : 'r.setAttribute("data-theme","light")'};})();`;
}
