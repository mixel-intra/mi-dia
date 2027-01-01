// El monito de pixeles de cada quien (docs/02, secciones 57 y 60). Se guarda como números separados
// por guiones, en el orden de PARTES. Quien no lo ha cambiado tiene uno que sale de su id: siempre el
// mismo. Lo nuevo se agrega al final de su lista: lo que alguien ya eligió no se puede mover de número.

/** Diez de ancho y ocho de alto. h pelo, j rapado, H liga, p piel, n ojos y boca, k mejillas. */
const CARAS = [".hpppppph.", ".pnppppnp.", ".pppppppp.", ".kppnnppk.", "..pppppp.."];
const TAPA = ["..........", "..hhhhhh..", ".hhhhhhhh."];
const PEINADOS = [
  [...TAPA, ...CARAS],
  [...TAPA, "hhpppppphh", "hhpnppnphh", "hhpppppphh", "hhkpnnpkhh", "hh.pppp.hh"],
  ["....hh....", ...TAPA.slice(1), ...CARAS],
  ["..h.hh.h..", ".hhhhhhhh.", "hhhhhhhhhh", "hhpppppphh", ...CARAS.slice(1)],
  [...TAPA, "hhhhhhhhhh", "hhpnppnphh", "hhpppppphh", ".hkpnnpkh.", "..pppppp.."],
  ["..........", "..hhhhhh..", ".hhhhhhhhh", ".hpppppphh", ".pnppppnph", ".pppppppph", ".kppnnppk.", "..pppppp.."],
  ["....hhhh..", "...hhhhhh.", "..hhhhhhh.", ".hpppppph.", ...CARAS.slice(1)],
  ["..........", "..pppppp..", ".pppppppp.", ".pppppppp.", ...CARAS.slice(1)],
  ["..hhhhhh..", ".hhhhhhhh.", "hhhhhhhhhh", "hhhpppphhh", "hpnppppnph", "hpppppppph", ".kppnnppk.", "..pppppp.."],
  ["....hh....", "...hhhh...", ".ppphhppp.", ".ppphhppp.", ...CARAS.slice(1)],
  [...TAPA, "hhpppppphh", "hpnppppnph", "hpppppppph", "hkppnnppkh", "h.pppppp.h"],
  ["hh......hh", "hhhhhhhhhh", ".hhhhhhhh.", ...CARAS],
  [...TAPA, "hhhhhhhhhh", "hpnppppnph", "hpppppppph", "hkppnnppkh", "..pppppp.."],
  ["..........", "..jjjjjj..", ".jjjjjjjj.", ".jppppppj.", ...CARAS.slice(1)],
  ["..........", "...hhhhhh.", ".hhhhhhhhh", ".hhhhhpppp", ".pnppppnp.", ...CARAS.slice(2)],
  [...TAPA, "hhpppppphh", "hpnppppnph", "hpppppppph", "hkppnnppkh", "hhpppppphh"],
  ["..........", ".hjhjhjhj.", "hjhjhjhjhj", "hjpppppphj", "jpnppppnpj", "hpppppppph", "jkppnnppkj", "h.pppppp.h"],
  [".h.h..h.h.", ".hhhhhhhh.", ".hhhhhhhh.", ...CARAS],
];
/** El pelo que cae sobre los hombros: peinado → [x, y, color]. */
const CAE: Record<number, [number, number, string][]> = {
  10: [[1, 8, "h"], [8, 8, "h"], [1, 9, "h"], [8, 9, "h"], [1, 10, "H"], [8, 10, "H"], [1, 11, "h"], [8, 11, "h"]],
  15: [0, 1, 8, 9].flatMap((x) => [8, 9, 10].filter((y) => y < 10 || (x > 0 && x < 9)).map((y): [number, number, string] => [x, y, "h"])),
  16: [[0, 8, "j"], [9, 8, "j"], [1, 8, "h"], [8, 8, "h"], [1, 9, "j"], [8, 9, "j"]],
};

/** r y R ropa, z lo de abajo, b tenis. */
const TORSO = [".rrrrrrrr.", "rrrrrrrrrr", "prrrrrrrrp", "p.rrrrrr.p"];
const CUERPOS = [
  [...TORSO, "..zzzzzz..", "..zz..zz..", "..bb..bb.."],
  ["..rrrrrr..", ".prrrrrrp.", ".prrrrrrp.", ".prrrrrrp.", ".rrrrrrrr.", "..pp..pp..", "..bb..bb.."],
  [...TORSO, "..zzzzzz..", "..pp..pp..", "..bb..bb.."],
  [...TORSO, ".zzzzzzzz.", "..pp..pp..", "..bb..bb.."],
];
/** Frente a su computadora: L tapa, w la luz, t la mesa. */
const EN_LA_MESA = [".rrrrrrrr.", "rLLLLLLLLr", "rLLLwwLLLr", "pLLLLLLLLp", "tttttttttt", "t........t", "t........t"];

export const PELOS = ["#3b2a22", "#17120f", "#8a5a33", "#d9a94f", "#a4482c", "#a9afb8", "#e98aa6", "#f1e3bd", "#c9702f", "#7a1f2b", "#d8324a", "#4f86e8", "#8a5fd6", "#3fa66b"];
export const PIELES = ["#fbe3cd", "#f1c7a4", "#d9a27a", "#b27a52", "#7d5236", "#553526", "#f7d5b6", "#e6b58d", "#c68e64", "#96653f"];
export const ROPAS = [["#7db7ff", "#5a93dc"], ["#e98aa6", "#c9607f"], ["#7fd1a0", "#55a878"], ["#ffc94d", "#dda32c"], ["#b79cf0", "#9377d6"], ["#f08a5d", "#cc683d"], ["#e8ecf2", "#c3cad6"], ["#3a3f4d", "#565d70"], ["#d8404f", "#ab2a39"], ["#2f8f98", "#216d75"], ["#7a2f45", "#5b2032"], ["#2f55a8", "#223f80"], ["#8b93a3", "#6b7383"], ["#8f6a4a", "#6e4f35"]];
export const ABAJOS = ["#5b6d95", "#2b2f3b", "#9aa1ae", "#c9b48c", "#7b5a40", "#66704a", "#7a2f45", "#e8ecf2", "#e98aa6"];
export const TENIS = ["#eef1f6", "#4a5060", "#d8404f", "#4f86e8", "#ffc94d", "#7fd1a0", "#e98aa6", "#8a5a33"];

const COLORES_ROPA = ["Azul", "Rosa", "Verde", "Amarillo", "Morado", "Naranja", "Blanco", "Negro", "Rojo", "Turquesa", "Vino", "Azul marino", "Gris", "Café"];
export const PARTES = [
  { nombre: "Abajo", opciones: ["Pantalón", "Vestido", "Short", "Falda"] },
  { nombre: "Piel", opciones: ["Muy clara", "Clara", "Media", "Morena", "Oscura", "Muy oscura", "Clara rosada", "Clara dorada", "Media dorada", "Morena oscura"] },
  { nombre: "Peinado", opciones: ["Corto", "Largo", "Chongo", "Chino", "Melena", "Coleta", "Copete", "Sin pelo", "Afro", "Mohicano", "Trenzas", "Dos chongos", "Fleco", "Rapado", "De lado", "Muy largo", "Rastas", "Picos"] },
  { nombre: "Color de pelo", opciones: ["Castaño oscuro", "Negro", "Castaño", "Rubio", "Pelirrojo", "Canoso", "Rosa", "Platinado", "Cobrizo", "Vino", "Rojo", "Azul", "Morado", "Verde"] },
  { nombre: "Color de arriba", opciones: COLORES_ROPA },
  { nombre: "Gesto", opciones: ["Sonrisa", "Risa", "Serio", "Guiño", "Lengua", "Sorpresa", "Labios", "Pecas"] },
  { nombre: "Barba", opciones: ["Nada", "Bigote", "Candado", "De tres días", "Barba", "Barba larga"] },
  { nombre: "Lentes", opciones: ["Nada", "Lentes", "Lentes de sol", "Dorados", "De corazón", "De 3D", "Visor", "Parche"] },
  { nombre: "En la cabeza", opciones: ["Nada", "Gorra", "Gorra al revés", "Gorro", "Sombrero", "De charro", "Corona", "Flores", "Orejas de gato", "Audífonos", "Moño", "De fiesta", "Casco", "Aureola", "Cuernitos", "De mago"] },
  { nombre: "Arriba", opciones: ["Playera", "Rayas", "Sin mangas", "Sudadera", "Con corbata", "Saco", "Chamarra", "Overol", "Jersey", "Corazón", "Rayo", "Sarape"] },
  { nombre: "Color de abajo", opciones: ["Mezclilla", "Negro", "Gris", "Beige", "Café", "Olivo", "Vino", "Blanco", "Rosa"] },
  { nombre: "Tenis", opciones: ["Blancos", "Negros", "Rojos", "Azules", "Amarillos", "Verdes", "Rosas", "Cafés"] },
  { nombre: "Detalle", opciones: ["Nada", "Aretes", "Arracadas", "Collar", "Cadena", "Bufanda", "Corbatín", "Gafete"] },
  { nombre: "En la mano", opciones: ["Nada", "Café", "Celular", "Taco", "Libro", "Flor", "Globo", "Espada", "Varita", "Balón"] },
  { nombre: "En la espalda", opciones: ["Nada", "Capa", "Alas", "Alas de murciélago", "Mochila", "Cohete"] },
] as const;
export const [CUERPO, PIEL, PEINADO, PELO, ROPA, GESTO, BARBA, LENTES, GORRO, PRENDA, ABAJO, TENIS_, DETALLE, MANO, ESPALDA] = PARTES.map((_, i) => i);

/** Cómo se acomodan al elegir. */
export const GRUPOS_DE_PARTES = [
  { nombre: "Cara", partes: [PIEL, GESTO, LENTES, BARBA] },
  { nombre: "Pelo", partes: [PEINADO, PELO] },
  { nombre: "Ropa", partes: [PRENDA, ROPA, CUERPO, ABAJO, TENIS_] },
  { nombre: "Accesorios", partes: [GORRO, DETALLE, MANO, ESPALDA] },
] as const;
/** Las pieles se enseñan de clara a oscura, aunque las nuevas estén al final. */
export const ordenDe = (parte: number): readonly number[] => (parte === PIEL ? [0, 6, 1, 7, 2, 8, 3, 9, 4, 5] : PARTES[parte].opciones.map((_, i) => i));

export type Monito = readonly number[];
/** De pie: está. Dormido: no está. En su computadora: en junta o concentrado. */
export type Pose = "pie" | "duerme" | "mesa";

const vale = (n: number[], topes: readonly number[]) => n.length === topes.length && n.every((x, i) => Number.isInteger(x) && x >= 0 && x < topes[i]);
const TOPES = PARTES.map((p) => p.opciones.length);
/** Los primeros avatares eran seis números, y el último era un solo extra. */
const TOPES_DE_ANTES = [2, 6, 8, 7, 7, 8];
const EXTRA_DE_ANTES: readonly (readonly [number, number])[] = [[LENTES, 0], [LENTES, 1], [LENTES, 2], [GORRO, 1], [GORRO, 9], [DETALLE, 1], [BARBA, 4], [GORRO, 10]];

const completo = (n: readonly number[]): Monito => PARTES.map((_, i) => n[i] ?? 0);

export function leerMonito(escrito: string | null | undefined, id: string): Monito {
  const n = (escrito ?? "").split("-").map(Number);
  if (vale(n, TOPES)) return n;
  if (vale(n, TOPES_DE_ANTES)) return conParte(completo(n.slice(0, 5)), ...EXTRA_DE_ANTES[n[5]]);
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  // Lo que nadie eligió no se adivina: el cuerpo de siempre, sin accesorios, y ni canas ni calva.
  return completo([1, 6, 7, 5, 7].map((entre, i) => Math.floor(h / 7 ** i) % entre));
}
export const escribirMonito = (m: Monito) => m.join("-");
export const conParte = (m: Monito, parte: number, valor: number): Monito => m.map((x, i) => (i === parte ? valor : x));

/** Uno al azar. De lo que se puede no traer, casi siempre nada: con todo puesto no se entiende. */
export function alAzar(azar: () => number = Math.random): Monito {
  return PARTES.map(({ opciones }, i) => (opciones[0] === "Nada" && azar() < (i === BARBA || i === ESPALDA ? 0.8 : 0.55) ? 0 : Math.floor(azar() * opciones.length)));
}

export const ALTO = 15;
export const ANCHO = 10;
/** Lo de la mano y la espalda se sale del cuadro, hasta aquí de cada lado. */
export const SALE = 2;
/** Hasta aquí llega la cabeza: para enseñar un peinado de cerca. */
export const CABEZA = 8;

type Pon = (x: number, y: number, c: string) => void;
/** Pinta un dibujo de renglones desde (x, y); el punto no toca lo de abajo. */
const dibuja = (pon: Pon, x: number, y: number, filas: readonly string[]) => filas.forEach((f, j) => [...f].forEach((c, i) => c !== "." && pon(x + i, y + j, c)));

/** Lo que tapa el pelo: tres renglones completos y la orilla. */
const GORROS: Record<string, readonly string[]> = {
  Gorra: ["..........", "..rrrrrr..", ".rrrrrrrr.", "RRRRRRRRRR"],
  "Gorra al revés": ["..........", "..rrrrrr..", ".rrrrrrrr.", ".RRRppRRR."],
  Gorro: ["....ww....", "..rrrrrr..", ".rrrrrrrr.", ".wwwwwwww."],
  Sombrero: ["..uuuuuu..", "..uuuuuu..", "..UUUUUU..", "uuuuuuuuuu"],
  "De charro": ["...uuuu...", "...uuuu...", "u.oooooo.u", "uuouuuuouu"],
  Casco: ["....oo....", "..oooooo..", ".oooOOooo.", "oooooooooo"],
  "De mago": ["....mm....", "...mmom...", "..mommmm..", "mmmmmmmmmm"],
};
/** Lo que se pone sobre el pelo. */
const SOBRE_EL_PELO: Record<string, readonly string[]> = {
  Corona: ["..o.oo.o..", "..ooqqoo.."],
  Flores: ["..........", "..........", ".qowqoqwo."],
  "Orejas de gato": [".h......h.", ".hq....qh."],
  Audífonos: ["..aaaaaa..", ".a......a.", "a........a", "a........a", "A........A", "A........A"],
  Moño: ["......r.r.", "......rRr.", "......r.r."],
  "De fiesta": ["....oo....", "...qqww...", "..wwqqww.."],
  Aureola: ["...oooo..."],
  Cuernitos: [".q......q.", ".qq....qq."],
};

function ponPrenda(pon: Pon, prenda: string, vestido: boolean) {
  const torso = (y: number, c: string) => {
    for (let x = 2; x <= 7; x++) pon(x, y, c);
  };
  switch (prenda) {
    case "Playera":
      return dibuja(pon, 3, 10, ["RRRR"]);
    case "Rayas":
      return [9, 11].forEach((y) => torso(y, "R"));
    case "Sin mangas":
      for (const x of [1, 8]) pon(x, 8, "p");
      return vestido ? undefined : [0, 1, 8, 9].forEach((x) => pon(x, 9, "p"));
    case "Sudadera":
      return dibuja(pon, 2, 8, ["RRRRRR", "..ww..", "......", ".RRRR."]);
    case "Con corbata":
      [8, 9, 10, 11].forEach((y) => torso(y, "w"));
      if (!vestido) for (const [x, y] of [[1, 8], [8, 8], [0, 9], [1, 9], [8, 9], [9, 9], [1, 10], [8, 10]]) pon(x, y, "w");
      return dibuja(pon, 4, 8, ["RR", "rr", "rr", "rR"]);
    case "Saco":
      return dibuja(pon, 3, 8, ["wwww", "RwwR", ".RR.", ".R.."]);
    case "Chamarra":
      return dibuja(pon, 3, 8, ["RwwR", "RwwR", "RwwR", "RwwR"]);
    case "Overol":
      dibuja(pon, 2, 8, ["wrwwrw", "wrwwrw", "rrRRrr", "rrrrrr"]);
      if (!vestido) for (const [x, y] of [[1, 8], [8, 8], [0, 9], [1, 9], [8, 9], [9, 9], [1, 10], [8, 10]]) pon(x, y, "w");
      return;
    case "Jersey":
      if (!vestido) for (const x of [0, 1, 8, 9]) pon(x, 9, "R");
      return dibuja(pon, 3, 8, [".RR.", ".ww.", "..w.", "..w."]);
    case "Corazón":
      return dibuja(pon, 3, 9, ["q..q", "qqqq", ".qq."]);
    case "Rayo":
      return dibuja(pon, 3, 8, ["..o.", ".oo.", "..oo", "..o."]);
    case "Sarape":
      ["q", "o", "e", "q"].forEach((c, i) => {
        torso(8 + i, c);
        for (const x of i === 0 || vestido ? [1, 8] : i < 3 ? [0, 1, 8, 9] : []) pon(x, 8 + i, c);
      });
  }
}

const DETALLES: Record<string, (pon: Pon) => void> = {
  Aretes: (pon) => [1, 8].forEach((x) => pon(x, 6, "o")),
  Arracadas: (pon) => [1, 8].forEach((x) => [6, 7].forEach((y) => pon(x, y, "o"))),
  Collar: (pon) => dibuja(pon, 3, 8, ["wwww"]),
  Cadena: (pon) => dibuja(pon, 3, 8, ["o..o", ".oo."]),
  Bufanda: (pon) => dibuja(pon, 2, 8, ["qqqqqq", "...qq.", "...qQ."]),
  Corbatín: (pon) => dibuja(pon, 3, 8, ["qQQq"]),
  Gafete: (pon) => dibuja(pon, 3, 8, ["A..A", ".AA.", ".ww.", ".wv."]),
};
/** Se agarra con la mano derecha, en (9, 10). */
const MANOS: Record<string, [number, number, string[]]> = {
  Café: [10, 9, ["tt", "ww", "ww"]],
  Celular: [10, 8, ["ss", "sv", "ss"]],
  Taco: [9, 9, [".eq", "ooo", ".oo"]],
  Libro: [10, 8, ["qq", "qq", "qq", "ww"]],
  Flor: [10, 6, [".q", "qo", "eq", "e.", "e."]],
  Globo: [10, 3, ["qw", "qq", "qq", "q.", "c.", "c.", "c.", "c."]],
  Espada: [9, 4, [".c.", ".c.", ".c.", ".c.", ".c.", "ooo", ".t."]],
  Varita: [10, 6, ["o.", "oo", "t.", "t.", "t."]],
  Balón: [9, 13, ["ws", "sw"]],
};
/** Va atrás de todo. Se dibuja un lado y se repite en espejo. */
const ESPALDAS: Record<string, readonly string[]> = {
  Capa: ["......", "..qqqq", ".qqqqq", ".qqqqq", ".qqqqq", ".qqqqq", ".Q.Q.Q"],
  Alas: ["ww....", "www...", "wwwww.", ".wwww.", "..www."],
  "Alas de murciélago": ["m.....", "mm....", "mmmmm.", "mmmmm.", "m.mmm."],
  Mochila: ["......", ".uuuuu", ".uuuuu", ".UUUUU", ".uuuuu"],
  Cohete: [".c....", ".c....", ".cc...", ".cc...", ".c....", ".o....", ".q...."],
};

/** Los cuadritos: dónde y de qué color. Dormido, los ojos son una rayita más abajo. */
export function cuadros(m: Monito, pose: Pose = "pie"): { x: number; y: number; c: string }[] {
  const piel = PIELES[m[PIEL]];
  const pelo = PELOS[m[PELO]];
  const pal: Record<string, string> = {
    h: pelo,
    j: `color-mix(in srgb, ${pelo} 58%, ${piel})`,
    H: "#ff8a70",
    p: piel,
    n: "#1c1410",
    k: `color-mix(in srgb, #e06a7e 45%, ${piel})`,
    l: `color-mix(in srgb, #2a1710 62%, ${piel})`,
    f: `color-mix(in srgb, #8a4a25 42%, ${piel})`,
    r: ROPAS[m[ROPA]][0],
    R: ROPAS[m[ROPA]][1],
    z: ABAJOS[m[ABAJO]],
    b: TENIS[m[TENIS_]],
    g: "#2c2f3a",
    s: "#15171d",
    a: "#c9d2e0",
    A: "#ff8a70",
    c: "#b9c4d6",
    o: "#ffd257",
    O: "#dda32c",
    q: "#e0455c",
    Q: "#a92a40",
    e: "#4fae6d",
    v: "#6fd3ff",
    m: "#7a5fd0",
    u: "#a9794a",
    U: "#6e4a2a",
    L: "#8f9db6",
    w: "#ffffff",
    t: "#8a6243",
  };
  const de = (parte: number) => PARTES[parte].opciones[m[parte]] as string;
  const lienzo = new Map<string, string>();
  const pon: Pon = (x, y, c) => void lienzo.set(`${x},${y}`, c);
  const quita = (x: number, y: number) => void lienzo.delete(`${x},${y}`);

  // Atrás y el cuerpo. En la mesa solo asoman los hombros.
  const enMesa = pose === "mesa";
  const vestido = de(CUERPO) === "Vestido";
  const espalda = ESPALDAS[de(ESPALDA)];
  if (espalda && !enMesa) {
    dibuja(pon, -SALE, 7, espalda);
    dibuja((x, y, c) => pon(ANCHO - 1 - x, y, c), -SALE, 7, espalda);
  }
  dibuja(pon, 0, 8, enMesa ? EN_LA_MESA : CUERPOS[m[CUERPO]]);
  /** En la mesa, la computadora tapa de aquí para abajo. */
  const alFrente: Pon = (x, y, c) => (!enMesa || y <= 8) && pon(x, y, c);
  ponPrenda(alFrente, de(PRENDA), vestido);
  if (de(ESPALDA) === "Mochila") for (const x of [2, 7]) for (const y of [8, 9]) alFrente(x, y, "u");

  // La cabeza.
  const cabeza = PEINADOS[m[PEINADO]];
  dibuja(pon, 0, 0, cabeza);
  for (const [x, y, c] of CAE[m[PEINADO]] ?? []) alFrente(x, y, c);
  const [a, b] = [...cabeza[4]].flatMap((c, x) => (c === "n" ? [x] : []));
  switch (de(GESTO)) {
    case "Risa":
      dibuja(pon, 3, 6, ["wwww", ".nn."]);
      break;
    case "Serio":
      for (const x of [4, 5]) pon(x, 6, "l");
      break;
    case "Guiño":
      pon(b, 4, "l");
      pon(b - 1, 4, "l");
      break;
    case "Lengua":
      pon(5, 7, "q");
      break;
    case "Sorpresa":
      dibuja(pon, 4, 6, ["nn", "nn"]);
      break;
    case "Labios":
      for (const x of [4, 5]) pon(x, 6, "q");
      break;
    case "Pecas":
      for (const x of [a - 1, a + 1, b - 1, b + 1]) if (lienzo.get(`${x},5`) === "p") pon(x, 5, "f");
      break;
  }
  if (pose === "duerme") {
    for (const x of [a, b]) {
      pon(x, 4, "p");
      for (const i of [x, x + (x < 5 ? 1 : -1)]) pon(i, 5, "l");
    }
    if (de(GESTO) === "Guiño") pon(b - 1, 4, "p");
  }
  const labio = (c: string) => dibuja(pon, 3, 5, [c.repeat(4)]);
  /** El mentón, sin tapar la boca. */
  const menton = (c: string, y: number) => {
    for (let x = 1; x <= 8; x++) if ("pk".includes(lienzo.get(`${x},${y}`) ?? "-")) pon(x, y, c);
  };
  switch (de(BARBA)) {
    case "Bigote":
      labio("h");
      break;
    case "Candado":
      labio("h");
      for (const x of [3, 6]) pon(x, 6, "h");
      dibuja(pon, 3, 7, ["hhhh"]);
      break;
    case "De tres días":
      menton("j", 6);
      menton("j", 7);
      break;
    case "Barba":
    case "Barba larga":
      menton("h", 6);
      menton("h", 7);
      if (de(BARBA) === "Barba larga") dibuja(alFrente, 3, 8, ["hhhh", ".hh."]);
  }

  const marco = (c: string) => {
    for (const x of [a - 1, a + 1, b - 1, b + 1]) pon(x, 4, c);
    for (const x of [a, b]) for (const y of [3, 5]) pon(x, y, c);
  };
  switch (de(LENTES)) {
    case "Lentes":
      marco("g");
      break;
    case "Dorados":
      marco("O");
      break;
    case "Lentes de sol":
      for (let x = a - 1; x <= b + 1; x++) pon(x, 4, "s");
      for (const x of [a, a + 1, b - 1, b]) pon(x, 5, "s");
      break;
    case "De corazón":
      for (const x of [a, b]) dibuja(pon, x - 1, 3, ["q.q", "qqq", ".q."]);
      break;
    case "De 3D":
      for (let x = a - 1; x <= b + 1; x++) pon(x, 3, "w");
      for (const y of [4, 5]) for (const [x, c] of [[a - 1, "q"], [a, "q"], [a + 1, "q"], [b - 1, "v"], [b, "v"], [b + 1, "v"]] as const) pon(x, y, c);
      break;
    case "Visor":
      for (let x = a - 1; x <= b + 1; x++) {
        pon(x, 4, "v");
        pon(x, 3, "s");
        pon(x, 5, "s");
      }
      break;
    case "Parche":
      for (let x = 1; x <= 8; x++) pon(x, 3, "s");
      for (const y of [4, 5]) for (const x of [a, a + 1]) pon(x, y, "s");
      break;
  }
  DETALLES[de(DETALLE)]?.(alFrente);

  const gorro = GORROS[de(GORRO)];
  if (gorro) {
    for (let y = 0; y < 3; y++) for (let x = 0; x < ANCHO; x++) quita(x, y);
    dibuja(pon, 0, 0, gorro);
  }
  dibuja(pon, 0, 0, SOBRE_EL_PELO[de(GORRO)] ?? []);

  const mano = MANOS[de(MANO)];
  if (mano && !enMesa) dibuja(pon, ...mano);

  return [...lienzo].map(([donde, c]) => {
    const [x, y] = donde.split(",").map(Number);
    return { x, y, c: pal[c] };
  });
}
