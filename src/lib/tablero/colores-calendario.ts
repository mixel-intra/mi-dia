// El color de cada calendario (docs/02, sección 54). Son los del chat (globos.ts), aclarados para que la letra
// oscura de «la que sigue» se lea encima. Sin rojo ni verde vivo: en Mi día significan urge y hecho.

import type { Agenda } from "./calendario";

export const COLORES_CALENDARIO = [
  { id: "azul", nombre: "Azul", hex: "#7db7ff" },
  { id: "turquesa", nombre: "Turquesa", hex: "#5fbfc4" },
  { id: "salvia", nombre: "Salvia", hex: "#8fbf9f" },
  { id: "arena", nombre: "Arena", hex: "#d8bb84" },
  { id: "durazno", nombre: "Durazno", hex: "#f0a57e" },
  { id: "rosa", nombre: "Rosa", hex: "#e593b4" },
  { id: "lila", nombre: "Lila", hex: "#b3a1ee" },
  { id: "grafito", nombre: "Grafito", hex: "#a9b3c4" },
] as const;
export type ColorCalendario = (typeof COLORES_CALENDARIO)[number]["id"];
export type Elegidos = Readonly<Record<string, ColorCalendario>>;
const esColor = (x: unknown): x is ColorCalendario => COLORES_CALENDARIO.some((c) => c.id === x);

export function leerElegidos(guardado: string | null | undefined): Elegidos {
  try {
    const x: unknown = JSON.parse(guardado || "{}");
    return x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).filter((e): e is [string, ColorCalendario] => esColor(e[1]))) : {};
  } catch {
    return {};
  }
}

/** Tono (0 a 360) e intensidad (0 a 1). */
function tonoDe(hex: string): [number, number] {
  const n = /^#[0-9a-f]{6}$/i.test(hex) ? parseInt(hex.slice(1), 16) : 0x7db7ff;
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  const [max, d] = [Math.max(r, g, b), Math.max(r, g, b) - Math.min(r, g, b)];
  if (!d) return [0, 0];
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d / max];
}
function lejos(de: string, c: (typeof COLORES_CALENDARIO)[number]): number {
  const [h, s] = tonoDe(de);
  if (s < 0.15) return c.id === "grafito" ? 0 : 180;
  if (c.id === "grafito") return 170;
  const d = Math.abs(h - tonoDe(c.hex)[0]);
  return Math.min(d, 360 - d);
}

/** El de cada calendario: el que elegí o, si no, el más parecido al de Google que nadie más tenga. */
export function coloresDe(calendarios: Agenda["calendarios"], elegidos: Elegidos): Record<string, ColorCalendario> {
  const r: Record<string, ColorCalendario> = {};
  for (const c of calendarios) if (Object.hasOwn(elegidos, c.id)) r[c.id] = elegidos[c.id];
  for (const c of calendarios) {
    if (r[c.id]) continue;
    const usados = Object.values(r);
    const libres = COLORES_CALENDARIO.filter((x) => !usados.includes(x.id));
    r[c.id] = [...(libres.length ? libres : COLORES_CALENDARIO)].sort((a, b) => lejos(c.color, a) - lejos(c.color, b))[0].id;
  }
  return r;
}
export const hexDe = (c: ColorCalendario) => COLORES_CALENDARIO.find((x) => x.id === c)!.hex;
