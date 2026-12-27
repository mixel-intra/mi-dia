// Chat por persona (prototipo, solo /prueba; docs/10). Todo lo que se habla con alguien va en un
// solo hilo, y cada renglón dice de qué pendiente es. Funciones puras.

import { TEXTO_DE_VOZ, type Enviado } from "./delegar";
import { columna } from "./tipos";

/** Un pendiente del que se puede hablar con alguien: se lo envié o me lo envió. */
export interface FichaDeChat {
  id: string;
  titulo: string;
  /** La envié yo (si no, me la enviaron). */
  enviada: boolean;
  /** Sigue abierta: se ofrece al escribir. */
  abierta: boolean;
}

/** Un renglón del hilo con una persona. */
export interface Renglon {
  id: string;
  /** La otra persona. */
  persona: string;
  autor: string;
  /** Lo escrito (mensaje o estatus) puede quedar sin leer; el toque y el movimiento, no. */
  tipo: "mensaje" | "estatus" | "movimiento" | "toque";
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

/** El pendiente se nombra solo cuando cambia: así el hilo no repite el título en cada mensaje. */
export function llevaTitulo(renglones: readonly Renglon[], i: number): boolean {
  const r = renglones[i];
  return Boolean(r?.ficha) && renglones[i - 1]?.ficha?.id !== r.ficha!.id;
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

/** Lo que la otra persona hizo con algo que le envié: su estatus y a dónde lo pasó. */
export function eventosDeEnviado(e: Enviado, leidoHasta: string | null, movidoAt: string): Renglon[] {
  const ficha: FichaDeChat = { id: e.id, titulo: e.title, enviada: true, abierta: e.col !== "done" };
  const salida: Renglon[] = [];
  const base = { persona: e.para, autor: e.para, ficha };
  if (e.col !== "inbox") {
    salida.push({ ...base, id: `mov-${e.id}-${e.col}`, tipo: "movimiento", texto: e.col === "done" ? "Lo terminó" : `Lo pasó a ${columna(e.col).nombre}`, at: movidoAt, leido: true });
  }
  if (e.statusText && e.statusAt) {
    salida.push({ ...base, id: `est-${e.id}-${e.statusAt}`, tipo: "estatus", texto: e.statusText, at: e.statusAt, leido: leidoHasta !== null && Date.parse(e.statusAt) <= Date.parse(leidoHasta) });
  }
  return salida;
}
