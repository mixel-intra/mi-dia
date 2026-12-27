// Chat por persona (prototipo, solo /prueba; docs/10). Todo lo que se habla con alguien va en un
// solo hilo, y cada renglón dice de qué pendiente es. Funciones puras.

import { TEXTO_DE_VOZ, type Enviado } from "./delegar";

/** Un pendiente del que se puede hablar con alguien: se lo envié o me lo envió. */
export interface FichaDeChat {
  id: string;
  titulo: string;
  /** La envié yo (si no, me la enviaron). */
  enviada: boolean;
}

/** Un renglón del hilo con una persona. */
export interface Renglon {
  id: string;
  /** La otra persona. */
  persona: string;
  autor: string;
  /** Lo escrito (mensaje o estatus) puede quedar sin leer; el toque, no. */
  tipo: "mensaje" | "estatus" | "toque";
  texto: string;
  at: string;
  voz?: number;
  /** De qué pendiente es; nulo si es una duda suelta. */
  ficha: FichaDeChat | null;
  leido: boolean;
  visto?: boolean;
}

export interface ChatDePersona {
  persona: string;
  /** Del más viejo al más nuevo. */
  renglones: Renglon[];
  sinLeer: number;
  ultimo: Renglon | null;
}

const escrito = (r: Pick<Renglon, "tipo">) => r.tipo === "mensaje" || r.tipo === "estatus";

/** Cuenta para el número: lo escribió la otra persona y no lo he leído. */
export function sinLeer(r: Pick<Renglon, "tipo" | "autor" | "leido">, yo: string): boolean {
  return escrito(r) && r.autor !== yo && !r.leido;
}

/** Una fila por persona: arriba la de lo último que se dijo; sin nada, al final y en su orden. */
export function chatsPorPersona(renglones: readonly Renglon[], personas: readonly string[], yo: string): ChatDePersona[] {
  const chats = personas.map((persona): ChatDePersona => {
    const suyos = renglones.filter((r) => r.persona === persona).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    return { persona, renglones: suyos, sinLeer: suyos.filter((r) => sinLeer(r, yo)).length, ultimo: suyos.filter(escrito).at(-1) ?? suyos.at(-1) ?? null };
  });
  const cuando = (c: ChatDePersona) => (c.ultimo ? Date.parse(c.ultimo.at) : -Infinity);
  return chats.sort((a, b) => (cuando(a) === cuando(b) ? 0 : cuando(b) - cuando(a)));
}

/** De qué va lo siguiente que escriba, si no elijo: de lo último que se dijo. */
export function fichaPorOmision(chat: Pick<ChatDePersona, "ultimo">): string | null {
  return chat.ultimo?.ficha?.id ?? null;
}

/** La línea de la lista: «Tú: …» si es mío. */
export function lineaDeChat(r: Renglon, yo: string): string {
  const texto = r.voz ? TEXTO_DE_VOZ : r.texto;
  return r.autor === yo ? `Tú: ${texto}` : texto;
}

/** El estatus que la otra persona escribió en algo que le envié: también es algo que me dice. */
export function estatusDeEnviado(e: Enviado, leidoHasta: string | null): Renglon | null {
  if (!e.statusText || !e.statusAt) return null;
  return {
    id: `est-${e.id}-${e.statusAt}`,
    persona: e.para,
    autor: e.para,
    tipo: "estatus",
    texto: e.statusText,
    at: e.statusAt,
    ficha: { id: e.id, titulo: e.title, enviada: true },
    leido: leidoHasta !== null && Date.parse(e.statusAt) <= Date.parse(leidoHasta),
  };
}

/** Lo que se dijo seguido sobre lo mismo: un pendiente, o nada en particular (`ficha` nula). */
export interface Tramo {
  ficha: FichaDeChat | null;
  renglones: Renglon[];
}

/** Parte la plática en tramos. `corte` es el primer mensaje nuevo: ahí siempre empieza otro. */
export function enTramos(renglones: readonly Renglon[], corte: string | null = null): Tramo[] {
  const tramos: Tramo[] = [];
  for (const r of renglones) {
    const t = tramos.at(-1);
    if (t && r.id !== corte && (t.ficha?.id ?? null) === (r.ficha?.id ?? null)) t.renglones.push(r);
    else tramos.push({ ficha: r.ficha, renglones: [r] });
  }
  return tramos;
}

/** Los pendientes de los que puedo hablar con lo último que se dijo de cada uno: arriba, lo más reciente. */
export function fichasConUltimo(fichas: readonly FichaDeChat[], renglones: readonly Renglon[]): { ficha: FichaDeChat; ultimo: Renglon | null }[] {
  const cuando = (r: Renglon | null) => (r ? Date.parse(r.at) : -Infinity);
  return fichas
    .map((ficha) => ({ ficha, ultimo: renglones.filter((r) => escrito(r) && r.ficha?.id === ficha.id).at(-1) ?? null }))
    .sort((a, b) => (cuando(a.ultimo) === cuando(b.ultimo) ? 0 : cuando(b.ultimo) - cuando(a.ultimo)));
}
