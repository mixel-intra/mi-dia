// Mi etiqueta (paquete 1, punto 5). Las etiquetas son de la persona, no de la ficha: nadie ve
// las de otro y al enviar una ficha la etiqueta no viaja. Aquí, las reglas puras.

import { plegar } from "./reglas";
import type { Etiqueta } from "./tipos";

/** Largo máximo del nombre de una etiqueta. */
export const MAX_ETIQUETA = 24;

/** Una etiqueta nueva recibe el siguiente color de esta paleta de 6 (y vuelve a empezar). */
export const PALETA_ETIQUETAS = ["#0a84ff", "#bf5af2", "#30b0c7", "#34c759", "#ff9f0a", "#8e8e93"] as const;

/** El nombre como se guarda: sin espacios de más y de 24 letras a lo mucho. Vacío si no hay nada. */
export function limpiarNombreEtiqueta(texto: string): string {
  return texto.replace(/\s+/g, " ").trim().slice(0, MAX_ETIQUETA).trim();
}

/** La etiqueta mía con ese nombre, sin importar mayúsculas ni acentos. */
export function buscarEtiquetaPorNombre(etiquetas: readonly Etiqueta[], texto: string): Etiqueta | undefined {
  const buscado = plegar(limpiarNombreEtiqueta(texto));
  return buscado ? etiquetas.find((t) => plegar(t.name) === buscado) : undefined;
}

/**
 * La etiqueta nueva con ese nombre y el siguiente color de la paleta; nula si el nombre queda
 * vacío. Si ya tengo una con ese nombre, regresa esa (no se repite).
 */
export function nuevaEtiqueta(etiquetas: readonly Etiqueta[], texto: string, id: string): { etiqueta: Etiqueta; creada: boolean } | null {
  const name = limpiarNombreEtiqueta(texto);
  if (!name) return null;
  const igual = buscarEtiquetaPorNombre(etiquetas, name);
  if (igual) return { etiqueta: igual, creada: false };
  return { etiqueta: { id, name, color: PALETA_ETIQUETAS[etiquetas.length % PALETA_ETIQUETAS.length] }, creada: true };
}
