// Chat por persona (prototipo, solo /prueba; docs/10). Con cada quien hay una plática suelta y,
// como carpetas, las tareas que tienen entre los dos: cada una con su propia plática.
// Funciones puras.

import { enEspera, esperaVistoBueno, TEXTO_DE_VOZ, type Enviado } from "./delegar";
import type { ColumnaId, Ficha } from "./tipos";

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

/** Una tarea entre los dos: su carpeta en el chat. */
export interface Tarea {
  id: string;
  titulo: string;
  /** Con quién. */
  persona: string;
  /** La hace la otra persona (se la envié, o me pide revisar algo suyo). */
  suya: boolean;
  col: ColumnaId;
  avance: number | null;
  /** Ya está hecha y falta un visto bueno: el mío o el de la otra persona. */
  falta: "mio" | "suyo" | null;
  /** Solo me piden (o pido) aprobarla: no lleva plática (docs/02 §33). */
  soloAprobar: boolean;
}

export interface Carpeta {
  tarea: Tarea;
  sinLeer: number;
  ultimo: Renglon | null;
}

export function tareasEntreNosotros(enviados: readonly Enviado[], fichas: readonly Ficha[]): Tarea[] {
  return [
    ...enviados.map((e): Tarea => ({
      id: e.id,
      titulo: e.title,
      persona: e.para,
      suya: true,
      col: e.col,
      avance: e.progress,
      falta: esperaVistoBueno(e) ? "mio" : null,
      soloAprobar: e.pedida === true,
    })),
    ...fichas
      .filter((f) => f.sentBy || (f.okBy && enEspera(f)))
      .map((f): Tarea => ({
        id: f.id,
        titulo: f.title,
        persona: (f.sentBy ?? f.okBy)!,
        suya: false,
        col: f.col,
        avance: f.progress,
        falta: enEspera(f) ? "suyo" : null,
        soloAprobar: !f.sentBy,
      })),
  ];
}

/**
 * Las carpetas de una persona. `vivas`: lo abierto, lo que espera un visto bueno y lo que tiene
 * algo sin leer; primero lo que espera el mío, luego lo no leído y luego lo último que se habló.
 * `otras`: lo terminado de lo que sí se habló, para que ninguna plática se pierda.
 */
export function carpetasDe(tareas: readonly Tarea[], renglones: readonly Renglon[], persona: string, yo: string): { vivas: Carpeta[]; otras: Carpeta[] } {
  const todas = tareas
    .filter((t) => t.persona === persona)
    .map((tarea): Carpeta => {
      const suyos = renglones.filter((r) => r.ficha?.id === tarea.id);
      return { tarea, sinLeer: suyos.filter((r) => sinLeer(r, yo)).length, ultimo: suyos.filter(escrito).at(-1) ?? null };
    });
  const peso = (c: Carpeta) => (c.tarea.falta === "mio" ? 2 : c.sinLeer ? 1 : 0);
  const cuando = (c: Carpeta) => (c.ultimo ? Date.parse(c.ultimo.at) : 0);
  const orden = (a: Carpeta, b: Carpeta) => peso(b) - peso(a) || cuando(b) - cuando(a);
  const viva = (c: Carpeta) => c.tarea.col !== "done" || c.tarea.falta !== null || c.sinLeer > 0;
  return { vivas: todas.filter(viva).sort(orden), otras: todas.filter((c) => !viva(c) && c.ultimo).sort(orden) };
}

/** En qué va, dicho como se lo diría a alguien que no conoce las columnas. */
export function comoVa(t: Tarea, nombre: string): string {
  if (t.falta === "mio") return "Ya la terminó. Falta tu visto bueno";
  if (t.falta === "suyo") return `Ya la terminaste. Falta el visto bueno de ${nombre}`;
  if (t.col === "done") return "Terminada";
  const avance = t.avance ? ` · ${t.avance}%` : "";
  if (!t.suya) return `Te la envió ${nombre}${avance}`;
  const texto = t.col === "doing" ? "La trabaja hoy" : t.col === "review" ? "La tiene en revisión" : "No la ha empezado";
  return texto + avance;
}

/** La segunda línea de la carpeta: el visto bueno que falta, si no lo último que se dijo, si no en qué va. */
export function lineaDeCarpeta(c: Carpeta, yo: string, nombre: string): string {
  return c.tarea.falta === null && c.ultimo ? lineaDeChat(c.ultimo, yo) : comoVa(c.tarea, nombre);
}
