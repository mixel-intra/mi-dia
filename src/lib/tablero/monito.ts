// El monito de pixeles de cada quien (docs/02, sección 57). Se guarda como números separados por
// guiones, en el orden de PARTES. Quien no lo ha cambiado tiene uno que sale de su id: siempre el mismo.

/** Diez de ancho. h pelo, p piel, n ojos y boca, k mejillas, r y R ropa, z pantalón. */
const CARA = [".hpppppph.", ".pnppppnp.", ".pppppppp.", ".kppnnppk.", "..pppppp.."];
const PEINADOS = [
  ["..........", "..hhhhhh..", ".hhhhhhhh.", ...CARA],
  ["..........", "..hhhhhh..", ".hhhhhhhh.", "hhpppppphh", "hhpnppnphh", "hhpppppphh", "hhkpnnpkhh", "hh.pppp.hh"],
  ["....hh....", "..hhhhhh..", ".hhhhhhhh.", ...CARA],
  ["..h.hh.h..", ".hhhhhhhh.", "hhhhhhhhhh", "hhpppppphh", ...CARA.slice(1)],
  ["..........", "..hhhhhh..", ".hhhhhhhh.", "hhhhhhhhhh", "hhpnppnphh", "hhpppppphh", ".hkpnnpkh.", "..pppppp.."],
  ["..........", "..hhhhhh..", ".hhhhhhhhh", ".hpppppphh", ".pnppppnph", ".pppppppph", ".kppnnppk.", "..pppppp.."],
  ["....hhhh..", "...hhhhhh.", "..hhhhhhh.", ".hpppppph.", ...CARA.slice(1)],
  ["..........", "..pppppp..", ".pppppppp.", ".pppppppp.", ...CARA.slice(1)],
] as const;
const DE_PIE = [
  [".rrrrrrrr.", "rrrrrrrrrr", "prrRRRRrrp", "p.rrrrrr.p", "..zzzzzz..", "..zz..zz..", "..zz..zz.."],
  ["..rrrrrr..", ".prrrrrrp.", ".prRRRRrp.", ".prrrrrrp.", ".rrrrrrrr.", "..pp..pp..", "..zz..zz.."],
];
/** Frente a su computadora: L tapa, w la luz, t la mesa. */
const EN_LA_MESA = [".rrrrrrrr.", "rLLLLLLLLr", "rLLLwwLLLr", "pLLLLLLLLp", "tttttttttt", "t........t", "t........t"];

export const PELOS = ["#3b2a22", "#17120f", "#8a5a33", "#d9a94f", "#a4482c", "#a9afb8", "#e98aa6"];
export const PIELES = ["#fbe3cd", "#f1c7a4", "#d9a27a", "#b27a52", "#7d5236", "#553526"];
export const ROPAS = [["#7db7ff", "#5a93dc"], ["#e98aa6", "#c9607f"], ["#7fd1a0", "#55a878"], ["#ffc94d", "#dda32c"], ["#b79cf0", "#9377d6"], ["#f08a5d", "#cc683d"], ["#e8ecf2", "#c3cad6"]];
/** El primero de «Extra» es sin nada. */
export const PARTES = [
  { nombre: "Cuerpo", opciones: ["Pantalón", "Falda"] },
  { nombre: "Piel", opciones: ["Muy clara", "Clara", "Media", "Morena", "Oscura", "Muy oscura"] },
  { nombre: "Peinado", opciones: ["Corto", "Largo", "Chongo", "Chino", "Melena", "Coleta", "Copete", "Sin pelo"] },
  { nombre: "Pelo", opciones: ["Castaño oscuro", "Negro", "Castaño", "Rubio", "Pelirrojo", "Canoso", "Rosa"] },
  { nombre: "Ropa", opciones: ["Azul", "Rosa", "Verde", "Amarillo", "Morado", "Naranja", "Blanco"] },
  { nombre: "Extra", opciones: ["Nada", "Lentes", "Lentes de sol", "Gorra", "Audífonos", "Aretes", "Barba", "Moño"] },
] as const;
export const [CUERPO, PIEL, PEINADO, PELO, ROPA, EXTRA] = [0, 1, 2, 3, 4, 5];

export type Monito = readonly number[];
/** De pie: está. Dormido: no está. En su computadora: en junta o concentrado. */
export type Pose = "pie" | "duerme" | "mesa";

export function leerMonito(escrito: string | null | undefined, id: string): Monito {
  const n = (escrito ?? "").split("-").map(Number);
  if (n.length === PARTES.length && n.every((x, i) => Number.isInteger(x) && x >= 0 && x < PARTES[i].opciones.length)) return n;
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  // Lo que nadie eligió no se adivina: el cuerpo de siempre, sin extras, y ni canas ni calva.
  const entre = PARTES.map((p, i) => (i === CUERPO || i === EXTRA ? 1 : i === PELO ? 5 : i === PEINADO ? p.opciones.length - 1 : p.opciones.length));
  return entre.map((n, i) => Math.floor(h / 7 ** i) % n);
}
export const escribirMonito = (m: Monito) => m.join("-");
export const conParte = (m: Monito, parte: number, valor: number): Monito => m.map((x, i) => (i === parte ? valor : x));

export const ALTO = 15;
export const ANCHO = 10;
/** Hasta aquí llega la cabeza: para enseñar un peinado de cerca. */
export const CABEZA = 8;

function conExtra(filas: string[], extra: number) {
  const pon = (y: number, x: number, c: string) => {
    if (x >= 0 && x < ANCHO) filas[y] = filas[y].slice(0, x) + c + filas[y].slice(x + 1);
  };
  const ojos = [...filas[4]].flatMap((c, x) => (c === "n" ? [x] : []));
  const [a, b] = [ojos[0], ojos[1]];
  switch (PARTES[EXTRA].opciones[extra]) {
    case "Lentes":
      for (const x of [a - 1, a + 1, b - 1, b + 1]) pon(4, x, "g");
      for (const x of ojos) for (const y of [3, 5]) pon(y, x, "g");
      break;
    case "Lentes de sol":
      for (let x = a - 1; x <= b + 1; x++) pon(4, x, "s");
      for (const x of [a, a + 1, b - 1, b]) pon(5, x, "s");
      break;
    case "Gorra":
      filas.splice(0, 3, "..........", "..rrrrrr..", ".rrrrrrrr.");
      filas[3] = "RRRRRRRRRR";
      break;
    case "Audífonos":
      filas[0] = "..aaaaaa..";
      for (const x of [1, 8]) pon(1, x, "a");
      for (const x of [0, 9]) for (const y of [2, 3]) pon(y, x, "a");
      for (const x of [0, 9]) for (const y of [4, 5]) pon(y, x, "A");
      break;
    case "Aretes":
      for (const x of [1, 8]) pon(6, x, "o");
      break;
    case "Barba":
      filas[6] = filas[6].replace(/[pk]/g, "h");
      filas[7] = filas[7].replaceAll("p", "h");
      break;
    case "Moño":
      for (const [x, y] of [[6, 0], [8, 0], [6, 2], [8, 2], [6, 1], [8, 1]]) pon(y, x, "r");
      pon(1, 7, "R");
      break;
  }
}

/** Los cuadritos: dónde y de qué color. Dormido, los ojos son una rayita más abajo. */
export function cuadros(m: Monito, pose: Pose = "pie"): { x: number; y: number; c: string }[] {
  const piel = PIELES[m[PIEL]];
  const pal: Record<string, string> = {
    h: PELOS[m[PELO]],
    p: piel,
    n: "#1c1410",
    k: `color-mix(in srgb, #e06a7e 45%, ${piel})`,
    r: ROPAS[m[ROPA]][0],
    R: ROPAS[m[ROPA]][1],
    l: `color-mix(in srgb, #2a1710 62%, ${piel})`,
    z: "#5b6d95",
    g: "#2c2f3a",
    s: "#15171d",
    a: "#c9d2e0",
    A: "#ff8a70",
    o: "#ffd257",
    L: "#8f9db6",
    w: "#ffffff",
    t: "#8a6243",
  };
  const filas: string[] = [...PEINADOS[m[PEINADO]]];
  if (pose === "duerme") {
    const ojos = filas[4];
    conExtra(filas, m[EXTRA]);
    // Con lentes de sol no se ven los ojos.
    if (filas[4].includes("n")) {
      filas[4] = filas[4].replaceAll("n", "p");
      filas[5] = [...filas[5]].map((c, x) => (c === "p" && (ojos[x] === "n" || ojos[x + (x < 5 ? -1 : 1)] === "n") ? "l" : c)).join("");
    }
  } else conExtra(filas, m[EXTRA]);
  filas.push(...(pose === "mesa" ? EN_LA_MESA : DE_PIE[m[CUERPO]]));
  return filas.flatMap((f, y) => [...f].flatMap((c, x) => (pal[c] ? [{ x, y, c: pal[c] }] : [])));
}
