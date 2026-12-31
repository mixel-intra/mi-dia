// El monito de pixeles de cada quien (docs/02, sección 57). Se guarda como «peinado-pelo-piel-ropa».
// Quien no lo ha cambiado tiene uno que sale de su id: siempre el mismo.

const CARA = [".hpppppph.", ".pnppppnp.", ".pppppppp.", ".kppnnppk.", "..pppppp.."];
const PEINADOS = [
  ["..........", "..hhhhhh..", ".hhhhhhhh.", ...CARA],
  ["..........", "..hhhhhh..", ".hhhhhhhh.", "hhpppppphh", "hhpnppnphh", "hhpppppphh", "hhkpnnpkhh", "hh.pppp.hh"],
  ["....hh....", "..hhhhhh..", ".hhhhhhhh.", ...CARA],
  ["..h.hh.h..", ".hhhhhhhh.", "hhhhhhhhhh", "hhpppppphh", ...CARA.slice(1)],
  ["..........", "..rrrrrr..", ".rrrrrrrr.", "RRRRRRRRR.", ...CARA.slice(1)],
] as const;
const CUERPO = [".rrrrrrrr.", "rrrrrrrrrr", "prrRRRRrrp", "p.rrrrrr.p", "..zzzzzz..", "..zz..zz..", "..zz..zz.."];
const PELOS = ["#3b2a22", "#17120f", "#8a5a33", "#d9a94f", "#a4482c", "#a9afb8"];
const PIELES = ["#f8d9bd", "#f1c7a4", "#d9a27a", "#b27a52", "#7d5236"];
const ROPAS = [["#7db7ff", "#5a93dc"], ["#e98aa6", "#c9607f"], ["#7fd1a0", "#55a878"], ["#ffc94d", "#dda32c"], ["#b79cf0", "#9377d6"], ["#f08a5d", "#cc683d"], ["#e8ecf2", "#c3cad6"]];

const CUANTOS = [PEINADOS.length, PELOS.length, PIELES.length, ROPAS.length];
export const PARTES = ["Peinado", "Pelo", "Piel", "Ropa"] as const;
export type Monito = [number, number, number, number];

export function leerMonito(escrito: string | null | undefined, id: string): Monito {
  const n = (escrito ?? "").split("-").map(Number);
  if (n.length === 4 && n.every((x, i) => Number.isInteger(x) && x >= 0 && x < CUANTOS[i])) return n as Monito;
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return CUANTOS.map((c, i) => Math.floor(h / 7 ** i) % c) as Monito;
}
export const escribirMonito = (m: Monito) => m.join("-");
export function siguienteDe(m: Monito, parte: number): Monito {
  return m.map((x, i) => (i === parte ? (x + 1) % CUANTOS[i] : x)) as Monito;
}

export const ALTO = 15;
export const ANCHO = 10;
/** Los cuadritos: dónde y de qué color. Dormido, los ojos son una rayita más abajo. */
export function cuadros([peinado, pelo, piel, ropa]: Monito, dormido = false): { x: number; y: number; c: string }[] {
  const pal: Record<string, string> = { h: PELOS[pelo], p: PIELES[piel], n: "#1c1410", k: `color-mix(in srgb, #e06a7e 45%, ${PIELES[piel]})`, r: ROPAS[ropa][0], R: ROPAS[ropa][1], l: `color-mix(in srgb, #2a1710 62%, ${PIELES[piel]})`, z: "#5b6d95" };
  const filas: string[] = [...PEINADOS[peinado], ...CUERPO];
  if (dormido) {
    const ojos = filas[4];
    filas[4] = ojos.replaceAll("n", "p");
    filas[5] = [...filas[5]].map((c, x) => (ojos[x] === "n" || ojos[x + (x < 5 ? -1 : 1)] === "n" ? "l" : c)).join("");
  }
  return filas.flatMap((f, y) => [...f].flatMap((c, x) => (pal[c] ? [{ x, y, c: pal[c] }] : [])));
}
