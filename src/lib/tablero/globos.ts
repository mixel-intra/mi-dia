// El color de los globos del chat (docs/02, sección 49). Reglas puras.
// Se guarda como «azul-85 gris-50»: primero lo que mando, luego lo que me mandan. Vacío = lo de siempre.

import type { CSSProperties } from "react";

export const COLORES_GLOBO = [
  { id: "gris", nombre: "Gris", hex: null },
  { id: "azul", nombre: "Azul", hex: "#1f5fd6" },
  { id: "turquesa", nombre: "Turquesa", hex: "#127d82" },
  { id: "salvia", nombre: "Salvia", hex: "#47795a" },
  { id: "arena", nombre: "Arena", hex: "#cfae72" },
  { id: "durazno", nombre: "Durazno", hex: "#ef9468" },
  { id: "rosa", nombre: "Rosa", hex: "#c0487a" },
  { id: "lila", nombre: "Lila", hex: "#7a5fd0" },
  { id: "grafito", nombre: "Grafito", hex: "#525c6e" },
] as const;
export type ColorGlobo = (typeof COLORES_GLOBO)[number]["id"];
export interface Globo {
  color: ColorGlobo;
  /** De 0 a 100. */
  fuerza: number;
}
export type Lado = "yo" | "el";
export type Globos = Record<Lado, Globo>;
type Tema = "claro" | "oscuro";

/** El gris a la mitad es el globo de siempre. */
export const GLOBO_INICIAL: Globo = { color: "gris", fuerza: 50 };
const esInicial = (g: Globo) => g.color === "gris" && g.fuerza === 50;

function leerUno(texto: string | undefined): Globo {
  const [id, n] = (texto ?? "").split("-");
  const color = COLORES_GLOBO.find((c) => c.id === id)?.id;
  const fuerza = Number(n);
  return color && /^\d{1,3}$/.test(n ?? "") && fuerza <= 100 ? { color, fuerza } : GLOBO_INICIAL;
}

/** Lo guardado; lo que no se entienda, como siempre. */
export function leerGlobos(texto: string): Globos {
  const [yo, el] = texto.split(" ");
  return { yo: leerUno(yo), el: leerUno(el) };
}

export function escribirGlobos({ yo, el }: Globos): string {
  return esInicial(yo) && esInicial(el) ? "" : [yo, el].map((g) => `${g.color}-${Math.round(g.fuerza)}`).join(" ");
}

/** Elegir un color: del gris se pasa a uno que se note, y al gris se vuelve como estaba. */
export function conColor(g: Globo, color: ColorGlobo): Globo {
  if (color === g.color) return g;
  return color === "gris" ? GLOBO_INICIAL : { color, fuerza: g.color === "gris" ? 100 : g.fuerza };
}

const PANEL: Record<Tema, number[]> = { claro: [250, 251, 252], oscuro: [17, 20, 26] };
const TINTA: Record<Tema, number[]> = { claro: [23, 24, 29], oscuro: [247, 247, 250] };
/** Cuánta tinta lleva el gris de siempre (nuevo.css y chats.css). */
const DE_SIEMPRE: Record<Tema, Record<Lado, number>> = { claro: { yo: 14, el: 5 }, oscuro: { yo: 19, el: 6.5 } };
const TOPE_GRIS = 40;
const BLANCO = "#ffffff";
const NEGRO = "#000000";

const aRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function luz(rgb: number[]): number {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contraste(a: number[], b: number[]): number {
  const [x, y] = [luz(a), luz(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** El fondo del globo y la letra que mejor se lee encima: nunca queda ilegible. */
export function pintaDe(g: Globo, lado: Lado, tema: Tema): { rgb: number[]; fondo: string; letra: string } {
  const hex = COLORES_GLOBO.find((c) => c.id === g.color)!.hex;
  const base = DE_SIEMPRE[tema][lado];
  const parte = hex ? 10 + 0.9 * g.fuerza : g.fuerza <= 50 ? (base * g.fuerza) / 50 : base + ((TOPE_GRIS - base) * (g.fuerza - 50)) / 50;
  const color = hex ? aRgb(hex) : TINTA[tema];
  const rgb = PANEL[tema].map((p, i) => Math.round(p + ((color[i] - p) * parte) / 100));
  const blanca = contraste(rgb, aRgb(BLANCO));
  const letra = blanca >= 4.5 || blanca >= contraste(rgb, aRgb(NEGRO)) ? BLANCO : NEGRO;
  return { rgb, fondo: `rgb(${rgb.join(" ")})`, letra };
}

/** Clases y variables para la plática; sin cambios, nada: queda el estilo de siempre. */
export function vestirGlobos(texto: string, tema: Tema): { clase: string; estilo: CSSProperties | undefined } {
  const globos = leerGlobos(texto);
  const vars: Record<string, string> = {};
  let clase = "";
  for (const lado of ["yo", "el"] as const) {
    if (esInicial(globos[lado])) continue;
    const { fondo, letra } = pintaDe(globos[lado], lado, tema);
    clase += ` pinta-${lado}`;
    vars[`--g-${lado}`] = fondo;
    vars[`--gl-${lado}`] = letra;
  }
  return { clase, estilo: clase ? (vars as CSSProperties) : undefined };
}

/** «Gracias» se nota: en cualquier parte del mensaje, no dentro de otra palabra. */
export function daGracias(texto: string): boolean {
  return /(^|[^\p{L}])gracias(?!\p{L})/iu.test(texto);
}

/** 🎆 en cualquier parte del mensaje lanza fuegos artificiales en el chat (docs/02, sección 58). */
export const lanzaFuegos = (texto: string) => texto.includes("🎆");
