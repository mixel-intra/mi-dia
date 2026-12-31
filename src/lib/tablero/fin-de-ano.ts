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
export const anchoDe = (n: number) => String(n).length * 6 - 1;
