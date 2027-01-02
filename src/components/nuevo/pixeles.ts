// Los dibujos de pixeles de las sorpresas (docs/02, sección 55) y sus canciones. Cada letra es un
// color y cada renglón una fila de cuadritos.

import { ALTO, ANCHO, conParte, cuadros as cuadrosDe, GORRO as EN_LA_CABEZA, PARTES, type Monito } from "@/lib/tablero/monito";

const PAL: Record<string, string> = { h: "#3b2a22", p: "#f1c7a4", r: "#7db7ff", R: "#5a93dc", z: "#2c3a55", n: "#1c1410", c: "#cd7b5f", w: "#fff6ea", W: "#e9d7c0", k: "#e98aa6", K: "#c9607f", v: "#7ec8e3", f: "#ffc94d", F: "#ff8f3d", g: "#cfd6e2", m: "#a86a4a", q: "#ffd66b", l: "#b79cf0", L: "#9377d6" };

const cuadros = (filas: readonly string[], x0 = 0, y0 = 0) =>
  filas.flatMap((f, y) => [...f].map((c, x) => (PAL[c] ? `<path fill="${PAL[c]}" d="M${x0 + x} ${y0 + y}h1.02v1.02h-1.02z"/>` : ""))).join("");
const svg = (filas: readonly string[], px: number, extra = "") => {
  const w = Math.max(...filas.map((f) => f.length));
  return `<svg class="n-pix" viewBox="0 0 ${w} ${filas.length}" width="${w * px}" height="${filas.length * px}" aria-hidden="true">${cuadros(filas)}${extra}</svg>`;
};
const pie = (x: number, y: number, w: number, color: string, k: number) => `<path class="pie${k}" fill="${color}" d="M${x} ${y}h${w}v2h-${w}z"/>`;

const F_NENE = ["..hhhhhh..", ".hhhhhhhh.", ".hpppppph.", ".pnppppnp.", ".pppppppp.", ".kppnnppk.", "..pppppp..", ".rrrrrrrr.", "rrrrrrrrrr", "prrRRRRrrp", "p.rrrrrr.p", "..zzzzzz..", "..zz..zz..", "..zz..zz.."];
const F_NINA = ["..hhhhhh..", ".hhhhhhhh.", "hhhppppphh", "hhpnppnphh", "hhpppppphh", "hhkpnnpkhh", "hh.pppp.hh", "h.llllll.h", ".llllllll.", ".plLLLLlp.", ".pllllllp.", ".llllllll.", "..pp..pp..", "..zz..zz.."];
const F_BICHO = ["..cccccccc..", "..cnccccnc..", "cccccccccccc", "cccccccccccc", "..cccccccc..", "...c.c.c.c..", "...c.c.c.c.."];
const CASCO = ["...ffff...", "..ffffff..", ".ffffffff."];
const deQuien = (nina: boolean) => (nina ? F_NINA : F_NENE);

/** El avatar que alguien eligió; si no ha elegido, niña o niño. */
export type Quien = Monito | boolean;
/** Su avatar; si la ocasión pide algo en la cabeza, eso va en lugar de lo suyo. */
const suAvatar = (m: Monito, gorro?: "Casco" | "De fiesta") => cuadrosDe(gorro ? conParte(m, EN_LA_CABEZA, (PARTES[EN_LA_CABEZA].opciones as readonly string[]).indexOf(gorro)) : m);
const pintaAvatar = (lista: ReturnType<typeof cuadrosDe>, x0 = 0, y0 = 0) => lista.map(({ x, y, c }) => `<path style="fill:${c}" d="M${x0 + x} ${y0 + y}h1.02v1.02h-1.02z"/>`).join("");
/** Lo que trae en la mano o en la espalda ocupa su lugar: no se encima en lo de al lado. */
const sobraDe = (lista: ReturnType<typeof cuadrosDe>) => Math.max(0, ...lista.map((c) => c.x - ANCHO + 1));
const svgAvatar = (lista: ReturnType<typeof cuadrosDe>, px: number, dentro = pintaAvatar(lista)) => {
  const ancho = ANCHO + sobraDe(lista);
  return `<svg class="n-pix" viewBox="0 0 ${ancho} ${ALTO}" width="${ancho * px}" height="${ALTO * px}" aria-hidden="true">${dentro}</svg>`;
};

/** Parados, como llegan al tablero y como se quedan. */
export const persona = (q: Quien, px: number) => (typeof q === "boolean" ? svg(deQuien(q), px) : svgAvatar(suAvatar(q), px));
export const claudio = (px: number) => svg(F_BICHO, px);
export const regalo = () => svg(["...rr..rr...", "..rRrrrrRr..", "....rrrr....", "kkkkkwwkkkkk", "KKKKKwwKKKKK", ".kkkkwwkkkk.", ".kkkkwwkkkk.", ".kkkkwwkkkk.", ".kkkkwwkkkk.", ".KKKKWWKKKK."], 4);

/** Fin de año: con gorrito, y el pantalón más claro para que en chico no se pierda en la noche. */
const GORRO = ["....qq....", "...qkkq..."];
export const festejando = (q: Quien, px: number) =>
  typeof q === "boolean" ? svg([...GORRO, ...deQuien(q)], px).replaceAll(PAL.z, "#7189bd") : svgAvatar(suAvatar(q, "De fiesta"), px);
export const cohete = (px: number) => svg(["...rr...", "..rrrr..", "..rwwr..", "..rrrr..", "..RrrR..", ".RR..RR.", "...qq...", "...q...."], px);

/** Con gorrito y pies que caminan. */
export function invitado(q: Quien): string {
  if (typeof q === "boolean") return invitadoDeSiempre(q);
  const lista = suAvatar(q, "De fiesta");
  const pierna = (x: number) => lista.filter((c) => c.y >= ALTO - 2 && (c.x === x || c.x === x + 1));
  const [una, otra] = [pierna(2), pierna(6)];
  return svgAvatar(lista, 8, `${pintaAvatar(lista.filter((c) => !una.includes(c) && !otra.includes(c)))}<g class="pie1">${pintaAvatar(una)}</g><g class="pie2">${pintaAvatar(otra)}</g>`);
}
const invitadoDeSiempre = (nina: boolean) =>
  nina
    ? svg(["....qq....", "...qkkq...", ...F_NINA.slice(0, 12), "..........", ".........."], 8, pie(2, 14, 2, "#f1c7a4", 1) + pie(6, 14, 2, "#f1c7a4", 2))
    : svg(["....qq....", "...qkkq...", "..hhhhhh..", ".hhhhhhhh.", ".hpppppph.", ".pnppppnp.", ".pppppppp.", ".kppnnppk.", "..pppppp..", ".rrrrrrrr.", "rrrrrrrrrr", "prrRRRRrrp", "p.rrrrrr.p", "..zzzzzz..", "..........", ".........."], 8, pie(2, 14, 2, "#2c3a55", 1) + pie(6, 14, 2, "#2c3a55", 2));
export const claudioDeFiesta = () =>
  svg(["....qq......", "...qkkq.....", "..cccccccc..", "..cnccccnc..", "cccccccccccc", "cccccccccccc", "..cccccccc..", "............", "............"], 8, pie(3, 7, 1, "#cd7b5f", 1) + pie(5, 7, 1, "#cd7b5f", 2) + pie(7, 7, 1, "#cd7b5f", 1) + pie(9, 7, 1, "#cd7b5f", 2));

export function pastel(px: number): string {
  const base = [...Array(7).fill(".".repeat(18)), "...wwwwwwwwwwww...", "...wkwwkwwkwwkw...", "...kkkkkkkkkkkk...", "...kKkkKkkKkkKk...", ".wwwwwwwwwwwwwwww.", ".wwwvwwwvwwwvwwww.", ".wmwmmwmmwmmwmwmm.", ".mmmmmmmmmmmmmmmm.", ".mWWWWWWWWWWWWWWm.", ".mmmmmmmmmmmmmmmm.", "gggggggggggggggggg"];
  return svg(
    base,
    px,
    '<path fill="#7ec8e3" d="M8 3h2v4h-2z"/><path fill="#fff" d="M8 4h2v1h-2z"/><g class="llama"><path fill="#ff8f3d" d="M8 0h2v3h-2z"/><path fill="#ffc94d" d="M8 1h2v1h-2z"/><path fill="#ffc94d" d="M8.5 -1h1v1h-1z"/></g><path class="humo" fill="#dfe5ee" d="M8 1h1v1h1v1h-1v-1h-1zM9 -1h1v1h-1z"/>',
  );
}

// ── El edificio: un piso por año, de 26 de ancho por 8 de alto ──

const planta = (y: number, abajo: boolean, luces: number) =>
  `<path class="muro" fill="#e9d7c0" d="M32 ${y}h26v8h-26z"/><path fill="#b98e6c" d="M31 ${y}h28v1h-28z"/>` +
  [35, 40, 48, 53].map((x, i) => `<path class="luz" style="--i:${luces + i}" d="M${x} ${y + 3}h3v3h-3z"/>`).join("") +
  (abajo ? `<path fill="#6b4632" d="M44 ${y + 3}h3v5h-3z"/>` : "");

/** Más de cinco ya no caben bajo la grúa. */
const pisos = (anos: number) => Math.min(5, Math.max(1, anos));

export function obra(cuantos: number, q: Quien): string {
  const anos = pisos(cuantos);
  const suelo = 58;
  const colgado = 13;
  const baja = suelo - 8 * anos - colgado;
  let casa = "";
  for (let k = 1; k < anos; k++) casa += planta(suelo - 8 * k, k === 1, k * 4);
  return `<svg class="n-pix obra" viewBox="0 0 90 60" aria-hidden="true" style="--baja:${baja}px"><g class="tiembla">${casa}</g>
    <g class="grua"><path fill="#ffc94d" d="M72 4h3v54h-3zM40 4h42v2h-42zM69 57h9v1h-9z"/><path fill="#d99a2b" d="M72 9h3v1h-3zM72 15h3v1h-3zM72 21h3v1h-3zM72 27h3v1h-3zM72 33h3v1h-3zM72 39h3v1h-3zM72 45h3v1h-3zM72 51h3v1h-3z"/><path fill="#8d95a5" d="M79 6h4v5h-4z"/></g>
    <g class="cuelga"><path class="cable" fill="#dfe5ee" d="M44.5 6h1v5h-1zM36 11h18v1h-18zM36 12h1v1h-1zM53 12h1v1h-1z"/><g class="cae"><g class="bandera"><path fill="#dfe5ee" d="M44 2h1v11h-1z"/><g class="tela"><path fill="#7db7ff" d="M45 2h8v5h-8z"/><path fill="#fff" d="M48 3h2v3h-2z"/></g></g><g class="suelta">${planta(colgado, anos === 1, 0)}</g></g></g>
    <path fill="rgba(255,255,255,.3)" d="M2 58h86v1h-86z"/>
    <g class="quien">${typeof q === "boolean" ? cuadros(deQuien(q), 6, 44) + cuadros(CASCO, 6, 42) : pintaAvatar(suAvatar(q, "Casco"), 6 - sobraDe(suAvatar(q)), suelo - ALTO)}</g><g class="quien">${cuadros(F_BICHO, 18, 51)}${cuadros(CASCO, 19, 48)}</g></svg>`;
}

/** Ya terminado y en chico, para el recuerdo. */
export function casita(cuantos: number): string {
  const n = Math.min(3, pisos(cuantos));
  const alto = 8 * n + 5;
  const plantas = Array.from({ length: n }, (_, k) => planta(60 - 8 * (k + 1), k === 0, 0)).join("");
  return `<svg class="n-pix" viewBox="30 ${60 - alto} 30 ${alto}" width="66" height="${alto * 2.2}" aria-hidden="true"><path fill="#7db7ff" d="M46 ${60 - alto}h5v3h-5z"/><path fill="#dfe5ee" d="M45 ${60 - alto}h1v5h-1z"/>${plantas.replaceAll('class="luz"', 'fill="#ffd66b"')}</svg>`;
}

// ── Las canciones, de consola vieja: [nota MIDI, cuánto dura]; 0 es silencio ──

export type Cancion = readonly (readonly [number, number])[];
export const PASTELERA: Cancion = [[67, 1], [72, 1], [76, 1], [79, 2], [76, 1], [79, 3], [77, 1], [76, 1], [74, 1], [77, 2], [74, 1], [76, 3], [72, 1], [76, 1], [79, 1], [84, 2], [79, 1], [81, 2], [77, 1], [79, 1], [76, 1], [74, 1], [72, 4]];
/** Golpes graves mientras cae el piso, y sube con cada luz. */
export const FANFARRIA: Cancion = [[48, 1], [0, 2], [43, 2], [60, 1], [64, 1], [67, 1], [72, 2], [67, 1], [72, 1], [76, 3], [74, 1], [72, 1], [74, 1], [79, 3], [76, 1], [79, 1], [84, 5]];
/** «Auld Lang Syne», de dominio público. */
export const ANO_NUEVO: Cancion = [[60, 1], [65, 1.5], [65, 0.5], [65, 1], [69, 1], [67, 1.5], [65, 0.5], [67, 1], [69, 1], [65, 1.5], [65, 0.5], [69, 1], [72, 1], [74, 3], [74, 1], [72, 1.5], [69, 0.5], [69, 1], [65, 1], [67, 1.5], [65, 0.5], [67, 1], [69, 1], [65, 1.5], [62, 0.5], [62, 1], [60, 1], [65, 4]];
