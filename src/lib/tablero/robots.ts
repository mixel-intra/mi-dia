// Los robots de los grupos y su avatar (docs/02, sección 61). Un robot escribe en los grupos donde lo
// meten: no es una persona, así que no sale en Equipo ni se le envían pendientes. Funciones puras.
// Lo nuevo de cada parte va al final de su lista: se guarda su número.

export interface Robot {
  id: string;
  nombre: string;
  /** Su avatar: un número por parte. */
  pinta: string;
  /** Quien lo creó: solo esa persona lo mete, lo cambia y ve su enlace. */
  de: string;
  /** Los grupos donde escribe. */
  grupos: string[];
  /** La llave de su dirección. Solo le llega a quien lo creó. */
  secreto?: string;
  /** Ya no está, pero lo que dijo sigue con su nombre. */
  borrado?: true;
}

export const LARGO_DE_ROBOT = 30;
export const limpiarRobot = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, LARGO_DE_ROBOT);
/** De las personas se dice el primer nombre; el de un robot no se parte. */
export const nombreEntero = (r: Pick<Robot, "nombre">) => r.nombre.replace(/ /g, "\u00a0");
/** «Robot», «Robot 2»… el primero que esté libre. */
export function nombreLibre(hay: readonly Pick<Robot, "nombre">[]): string {
  for (let n = 1; ; n++) {
    const x = n === 1 ? "Robot" : `Robot ${n}`;
    if (!hay.some((r) => r.nombre === x)) return x;
  }
}

/** Doce de ancho y ocho de alto. `ojos`: dónde van y en qué renglón. */
const FORMAS: { filas: string[]; ojos: [number, number, number] }[] = [
  { filas: ["#.########.#", "#.########.#", "############", "..########..", "..########..", "..########..", "..##....##..", "..##....##.."], ojos: [4, 7, 2] },
  { filas: [".##########.", ".##########.", ".##########.", ".##########.", ".##########.", ".##########.", "..##....##..", "..##....##.."], ojos: [3, 8, 2] },
  { filas: ["....####....", "..########..", ".##########.", ".##########.", ".##########.", ".##########.", ".##########.", ".##..##..##."], ojos: [4, 7, 2] },
  { filas: ["...######...", "..########..", "..########..", "..########..", "..########..", ".##########.", "#.##.##.##.#", "#..#.##.#..#"], ojos: [4, 7, 2] },
  { filas: ["..#......#..", "...#....#...", "..########..", ".##########.", "############", "#.########.#", "#.#......#.#", "...##..##..."], ojos: [4, 7, 3] },
  { filas: ["....#####...", "..########..", "###########.", "############", "############", ".##########.", "...#....#...", "...#....#..."], ojos: [4, 7, 3] },
  { filas: ["..#......#..", "..##....##..", "..########..", "..########..", "..########.#", "..##########", "..########..", "..##....##.."], ojos: [4, 7, 3] },
  { filas: [".....##.....", "....####....", "...######...", "..########..", "..########..", "..########..", "...######...", "...#....#..."], ojos: [4, 7, 3] },
];
const COLORES = ["#e58a68", "#7db7ff", "#7fd1a0", "#ffc94d", "#b79cf0", "#e98aa6", "#4fc3c7", "#f0705f", "#c9d2e0", "#a98563"];

export const PARTES_DE_ROBOT = [
  { nombre: "Forma", opciones: ["Brazos arriba", "Cubo", "Fantasma", "Pulpo", "Marciano", "Nube", "Gato", "Gota"] },
  { nombre: "Color", opciones: ["Coral", "Azul", "Verde", "Amarillo", "Morado", "Rosa", "Turquesa", "Rojo", "Gris", "Café"] },
  { nombre: "Ojos", opciones: ["Puntos", "Altos", "Grandes", "Contentos", "Dormidos", "Un ojo", "Lentes", "Visor"] },
  { nombre: "En la cabeza", opciones: ["Nada", "Antena", "Dos antenas", "Sombrero", "Corona", "De fiesta", "Hoja", "Moño", "Hélice"] },
  { nombre: "Detalle", opciones: ["Nada", "Sonrisa", "Cachetes", "Colmillos", "Labios", "Corazón", "Pantalla"] },
] as const;
export const [FORMA, COLOR, OJOS, CABEZA_DE_ROBOT, DETALLE_DE_ROBOT] = PARTES_DE_ROBOT.map((_, i) => i);
export const COLORES_DE_ROBOT: readonly string[] = COLORES;

export type Pinta = readonly number[];
export function leerPinta(escrita: string | null | undefined, id: string): Pinta {
  const n = (escrita ?? "").split("-").map(Number);
  if (n.length === PARTES_DE_ROBOT.length && n.every((x, i) => Number.isInteger(x) && x >= 0 && x < PARTES_DE_ROBOT[i].opciones.length)) return n;
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return [h % 8, Math.floor(h / 8) % 10, 0, 0, 0];
}
export const escribirPinta = (p: Pinta) => p.join("-");
export const conPieza = (p: Pinta, parte: number, valor: number): Pinta => p.map((x, i) => (i === parte ? valor : x));

export const ANCHO_DE_ROBOT = 12;
/** Cuatro renglones de aire para lo de la cabeza y ocho de cuerpo. */
export const ALTO_DE_ROBOT = 12;
const AIRE = 4;
/** Marciano y Gato: entre las orejas la cabeza empieza dos renglones abajo. */
const HUNDIDAS = [4, 6];

const SOMBREROS: Record<string, readonly string[]> = {
  Antena: ["....", ".oo.", ".oo.", ".cc."],
  "Dos antenas": ["o....o", "o....o", "c....c", "c....c"],
  Sombrero: ["..uuuu..", "..uuuu..", "..qqqq..", "uuuuuuuu"],
  Corona: ["......", "o.oo.o", "oooooo", "oqooqo"],
  "De fiesta": ["..oo..", "..qq..", ".wwww.", "qqqqqq"],
  Hoja: ["ee...", ".eee.", ".eee.", "..e.."],
  Moño: ["......", "qq..qq", "qqQQqq", "qq..qq"],
  Hélice: ["qqq..vvv", "...cc...", "...cc...", "..cccc.."],
};
const PALETA: Record<string, string> = { n: "#1c1410", w: "#ffffff", o: "#ffd257", c: "#b9c4d6", q: "#e0455c", Q: "#a92a40", e: "#4fae6d", v: "#6fd3ff", u: "#8a6243", k: "#f7a3b4", s: "#15171d" };

export function cuadrosDeRobot(p: Pinta): { x: number; y: number; c: string }[] {
  const { filas, ojos } = FORMAS[p[FORMA]];
  const de = (parte: number) => PARTES_DE_ROBOT[parte].opciones[p[parte]] as string;
  const lienzo = new Map<string, string>();
  const pon = (x: number, y: number, c: string) => void lienzo.set(`${x},${y}`, c);
  const dibuja = (x: number, y: number, d: readonly string[]) => d.forEach((f, j) => [...f].forEach((c, i) => c !== "." && pon(x + i, y + j, c)));
  dibuja(0, AIRE, filas);
  const [a, b, fila] = ojos;
  const y = AIRE + fila;

  switch (de(OJOS)) {
    case "Puntos":
      for (const x of [a, b]) pon(x, y, "n");
      break;
    case "Altos":
      for (const x of [a, b]) for (const j of [y - 1, y]) pon(x, j, "n");
      break;
    case "Grandes":
      dibuja(a - 1, y - 1, ["ww", "wn"]);
      dibuja(b, y - 1, ["ww", "nw"]);
      break;
    case "Contentos":
      dibuja(a - 1, y - 1, [".n.", "n.n"]);
      dibuja(b - 1, y - 1, [".n.", "n.n"]);
      break;
    case "Dormidos":
      dibuja(a - 1, y, ["nn"]);
      dibuja(b, y, ["nn"]);
      break;
    case "Un ojo":
      dibuja(4, y - 1, ["wwww", "wnnw", "wwww"]);
      break;
    case "Lentes":
      dibuja(a - 1, y - 1, ["ss", "ss"]);
      dibuja(b, y - 1, ["ss", "ss"]);
      for (let x = a + 1; x < b; x++) pon(x, y - 1, "s");
      break;
    case "Visor":
      for (let x = a - 1; x <= b + 1; x++) for (const j of [y - 1, y]) pon(x, j, "s");
      for (const x of [a, b]) pon(x, y, "v");
      break;
  }
  switch (de(DETALLE_DE_ROBOT)) {
    case "Sonrisa":
      dibuja(4, y + 1, ["n..n", ".nn."]);
      break;
    case "Cachetes":
      for (const x of [a - 1, b + 1]) pon(x, y + 1, "k");
      break;
    case "Colmillos":
      dibuja(4, y + 1, ["nnnn", "w..w"]);
      break;
    case "Labios":
      dibuja(4, y + 2, ["qQQq"]);
      break;
    case "Corazón":
      dibuja(7, y + 1, ["q.q", ".q."]);
      break;
    case "Pantalla":
      dibuja(4, y + 1, ["ssss", "svvs"]);
      break;
  }
  const s = SOMBREROS[de(CABEZA_DE_ROBOT)];
  // Los que no son planos por arriba lo llevan más abajo, para que no flote.
  if (s) dibuja((ANCHO_DE_ROBOT - s[0].length) / 2, HUNDIDAS.includes(p[FORMA]) ? 2 : 0, s);

  return [...lienzo].map(([donde, c]) => {
    const [x, yy] = donde.split(",").map(Number);
    return { x, y: yy, c: c === "#" ? COLORES[p[COLOR]] : PALETA[c] };
  });
}
