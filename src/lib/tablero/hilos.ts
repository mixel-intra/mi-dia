// Conversaciones (docs/02, sección 30): a quién le debo respuesta y quién me la debe.
// Una sola regla: me toca cuando el último mensaje es de la otra persona y no lo he despachado.
// Funciones puras; la base hace lo mismo en public.mis_conversaciones().

import { soloMensajes, TEXTO_DE_VOZ, type Mensaje } from "./delegar";

/** Una conversación como se ve en el panel: su último mensaje y de quién es el turno. */
export interface Hilo {
  fichaId: string;
  titulo: string;
  /** La otra persona. */
  otro: string;
  /** Su nombre como lo trae la base (por si mi lista del equipo está vieja). */
  otroNombre?: string;
  /** La envié yo (si no, me la enviaron). */
  enviada: boolean;
  /** El último mensaje. */
  autor: string;
  texto: string;
  at: string;
  /** Si es nota de voz, cuánto dura. */
  voz?: number;
  teToca: boolean;
}

/** Cuánto tiempo sigue a la vista algo que espera a la otra persona. */
export const DIAS_DE_ESPERA = 30;

/**
 * El turno de una conversación, o nulo si no va en el panel: sin mensajes, despachada, o esperando
 * a la otra persona desde hace más de 30 días. Los toques no cuentan como mensaje.
 */
export function turnoDe(
  mensajes: readonly Mensaje[],
  yo: string,
  despachadoMio: string | null,
  despachadoSuyo: string | null,
  ahora: string,
): { ultimo: Mensaje; teToca: boolean } | null {
  const ultimo = soloMensajes(mensajes).at(-1);
  if (!ultimo) return null;
  const despues = (despachado: string | null) => despachado === null || Date.parse(despachado) < Date.parse(ultimo.at);
  if (ultimo.autor !== yo) return despues(despachadoMio) ? { ultimo, teToca: true } : null;
  const reciente = Date.parse(ahora) - Date.parse(ultimo.at) < DIAS_DE_ESPERA * 86_400_000;
  return despues(despachadoSuyo) && reciente ? { ultimo, teToca: false } : null;
}

/** El panel en dos partes: lo que me toca (lo más viejo arriba: lleva más esperando) y lo que espero. */
export function partirHilos(hilos: readonly Hilo[]): { tocan: Hilo[]; esperan: Hilo[] } {
  const porFecha = (a: Hilo, b: Hilo) => Date.parse(a.at) - Date.parse(b.at);
  return {
    tocan: hilos.filter((h) => h.teToca).sort(porFecha),
    esperan: hilos.filter((h) => !h.teToca).sort((a, b) => porFecha(b, a)),
  };
}

/** La línea del último mensaje: «Tú: …» si es mío; una nota de voz dice «Nota de voz». */
export function lineaDeHilo(h: Pick<Hilo, "autor" | "texto" | "voz">, yo: string): string {
  const texto = h.voz ? TEXTO_DE_VOZ : h.texto;
  return h.autor === yo ? `Tú: ${texto}` : texto;
}

/** Los ids de las fichas cuya conversación me toca (para la marca en la tarjeta y en Enviados). */
export function fichasQueMeTocan(hilos: readonly Hilo[]): Set<string> {
  return new Set(hilos.filter((h) => h.teToca).map((h) => h.fichaId));
}
