// Fin de año (docs/02, sección 56): el 31 de diciembre los monitos piden prender el último cohete.
// Funciones puras; el día es el de la persona.

import { DIAS_QUE_ESPERA } from "./sorpresas";

/** El año que llega (el 31) o que acaba de llegar (del 1 al 3 de enero). El resto del año, nada. */
export function anoQueLlega(hoy: string): number | null {
  const [ano, mes, dia] = hoy.split("-").map(Number);
  if (mes === 12 && dia === 31) return ano + 1;
  return mes === 1 && dia <= DIAS_QUE_ESPERA ? ano : null;
}

/** Lo que se guarda es el año que ya vi: el siguiente vuelve a salir solo. */
export const yaVi = (ano: number, guardado: string | null) => guardado === String(ano);

export const TITULO_FIN = "Mira hasta dónde llegaste";
/** Pasado el 31, «este año» ya sería otro. */
export const debajoDelFin = (ano: number, hoy: string) => `Y todo lo que lograste ${hoy.startsWith(String(ano)) ? `en ${ano - 1}` : "este año"}. Gracias por todo.`;

const CIFRAS = ["01110 10001 10001 10001 10001 10001 01110", "00100 01100 00100 00100 00100 00100 01110", "01110 10001 00001 00110 01000 10000 11111", "11110 00001 00001 01110 00001 00001 11110", "00010 00110 01010 10010 11111 00010 00010", "11111 10000 11110 00001 00001 10001 01110", "01110 10000 10000 11110 10001 10001 01110", "11111 00001 00010 00100 00100 01000 01000", "01110 10001 10001 01110 10001 10001 01110", "01110 10001 10001 01111 00001 00001 01110"].map((c) => c.split(" "));

export interface Cuadro {
  x: number;
  y: number;
  /** De qué cifra es, de izquierda a derecha. */
  cifra: number;
}
/** Un número en cuadritos: cada cifra mide 5 por 7 y deja uno de espacio. */
export const cuadrosDe = (n: number): Cuadro[] =>
  [...String(n)].flatMap((c, cifra) => CIFRAS[Number(c)].flatMap((fila, y) => [...fila].flatMap((v, x) => (v === "1" ? [{ x: cifra * 6 + x, y, cifra }] : []))));
/** «13:39:05» en cuadritos; los dos puntos ocupan uno. `ancho` incluye lo que mide todo. */
export function cuadrosDeHora(hora: string): { cuadros: { x: number; y: number }[]; ancho: number } {
  let x = 0;
  const cuadros = [...hora].flatMap((c) => {
    const [filas, mide] = c === ":" ? ["0 0 1 0 1 0 0".split(" "), 1] : [CIFRAS[Number(c)], 5];
    const de = x;
    x += mide + 1;
    return filas.flatMap((fila, y) => [...fila].flatMap((v, i) => (v === "1" ? [{ x: de + i, y }] : [])));
  });
  return { cuadros, ancho: x - 1 };
}

/** Segundos que faltan para que acabe el día en la zona de la persona. */
export function paraLasDoce(ahora: Date, zona: string): number {
  const [h, m, s] = ahora.toLocaleTimeString("en-GB", { timeZone: zona }).split(":").map(Number);
  return 86_400 - (h * 3600 + m * 60 + s);
}
export const enReloj = (s: number) => [s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");
export const anchoDe = (n: number) => String(n).length * 6 - 1;
