// La campana (docs/04-notificaciones.md): qué dice cada aviso, en qué orden van y a dónde lleva.
// Funciones puras; los avisos los crea la base con triggers (migración *_campana.sql).

import { columna, type ColumnaId } from "./tipos";

export type TipoAviso = "nudge" | "done" | "new" | "comment" | "reply" | "status";

export interface Aviso {
  id: string;
  tipo: TipoAviso;
  fichaId: string;
  /** Quién lo provocó. */
  actor: string;
  /** Su nombre, como lo trae la base: sirve aunque mi lista del equipo esté vieja. */
  actorNombre?: string;
  /** El mensaje (comment, reply). */
  texto: string | null;
  /** A qué columna la pasó (status). */
  aCol: ColumnaId | null;
  /** Instante (ISO, UTC). */
  at: string;
  /** Título del pendiente. */
  titulo: string;
  /** La cerraron y falta mi visto bueno (paquete 1, punto 7): el aviso se queda hasta responder. */
  faltaOk?: boolean;
  /** No es algo que envié: la otra persona me pide el visto bueno de algo suyo (docs/02 §33). */
  pedido?: boolean;
  /** Ya lo vi (paquete 1, punto 11): se queda bajo «Ya leídas». Sin valor, es nuevo. */
  leido?: boolean;
}

/** Cuántos avisos ya leídos enseña la campana. */
export const MAX_LEIDOS = 20;

/**
 * La campana en dos partes: arriba los nuevos, en su orden (rojos, verdes, resto); abajo los ya
 * leídos, de la más reciente a la más vieja, 20 a lo mucho. El número rojo solo cuenta los nuevos.
 */
export function separarAvisos(lista: readonly Aviso[]): { nuevos: Aviso[]; leidos: Aviso[] } {
  return {
    nuevos: ordenarAvisos(lista.filter((a) => !a.leido)),
    leidos: lista
      .filter((a) => a.leido)
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
      .slice(0, MAX_LEIDOS),
  };
}

/** «Marcar todo como leído»: todo baja a «Ya leídas», menos lo que espera mi visto bueno. */
export function marcarLeidos(lista: readonly Aviso[]): Aviso[] {
  return lista.map((a) => (a.leido || a.faltaOk ? a : { ...a, leido: true }));
}

/** Lo que se dice al tocar un aviso cuyo pendiente ya no está. */
export const TEXTO_YA_NO_ESTA = "Ese pendiente ya no está en tu tablero.";

export function esTipoAviso(v: unknown): v is TipoAviso {
  return v === "nudge" || v === "done" || v === "new" || v === "comment" || v === "reply" || v === "status";
}

/** Orden: los toques (rojos), los terminados (verdes) y todo lo demás; dentro, lo más nuevo arriba. */
export function ordenarAvisos(lista: readonly Aviso[]): Aviso[] {
  const peso = (a: Aviso) => (a.tipo === "nudge" ? 0 : a.tipo === "done" ? 1 : 2);
  return [...lista].sort((a, b) => peso(a) - peso(b) || Date.parse(b.at) - Date.parse(a.at));
}

/** El globo se pone rojo si hay al menos un toque. */
export function hayToque(lista: readonly Aviso[]): boolean {
  return lista.some((a) => a.tipo === "nudge");
}

const primerNombre = (n: string) => n.split(" ")[0] ?? n;

/**
 * Quién provocó el aviso. Si mi lista del equipo no lo trae (entró después de que abrí la página),
 * vale el nombre que manda la base; nunca queda en blanco.
 */
export function quienFue(a: Pick<Aviso, "actor" | "actorNombre">, nombre: (id: string) => string): string {
  return primerNombre(nombre(a.actor) || a.actorNombre || "") || "Alguien";
}

/** Lo que dice de un vistazo: verde, se hizo; ámbar, me toca responder; rojo, urge; sin color, solo se movió. */
export function senalDe(a: Aviso): { icono: "ok" | "urge" | "regresa" | "sube" | "adelante"; color: "v" | "a" | "r" | "" } {
  if (a.tipo === "nudge") return { icono: "urge", color: "r" };
  if (a.tipo === "done") return { icono: "ok", color: a.faltaOk ? "a" : "v" };
  if (a.tipo === "status" && a.texto) return { icono: "regresa", color: "a" };
  return { icono: a.tipo === "new" ? "sube" : "adelante", color: "" };
}

/** Los mensajes ya no van en la campana: viven en Conversaciones (decisión 197). */
export function sinMensajes<T extends Pick<Aviso, "tipo">>(lista: readonly T[]): T[] {
  return lista.filter((a) => a.tipo !== "comment" && a.tipo !== "reply");
}

/** Primera línea del aviso, con el nombre de quien lo provocó. */
export function tituloAviso(a: Aviso, nombre: (id: string) => string): string {
  const quien = quienFue(a, nombre);
  switch (a.tipo) {
    case "nudge":
      return `${quien} te dio un toque: esto urge`;
    case "done":
      if (a.pedido) return a.faltaOk ? `${quien} pide tu visto bueno` : `${quien} pidió tu visto bueno`;
      return a.faltaOk ? `${quien} cerró un pendiente tuyo: falta tu visto bueno` : `${quien} terminó un pendiente tuyo`;
    case "new":
      return `${quien} te envió un pendiente`;
    case "comment":
      return `${quien} comentó en "${a.titulo}"`;
    case "reply":
      return `${quien} respondió en "${a.titulo}"`;
    case "status":
      // Me regresaron algo mío a lo que le pedí visto bueno: el texto es qué le falta.
      if (a.texto) return `${quien} te regresó un pendiente`;
      return `${quien} pasó un pendiente tuyo a ${a.aCol ? columna(a.aCol).nombre : "otra columna"}`;
  }
}

/** Segunda línea: el mensaje (comment, reply) o el título del pendiente. */
export function segundaLinea(a: Aviso): string {
  return (a.tipo === "comment" || a.tipo === "reply" || a.tipo === "status") && a.texto ? a.texto : a.titulo;
}

export type DestinoAviso =
  | { tipo: "ficha" }
  | { tipo: "enviados"; persona: string; estado: "open" | "done"; conversacion: boolean; fila: boolean };

/** Cada aviso es un atajo a su lugar. */
export function destinoAviso(a: Aviso): DestinoAviso {
  if (a.tipo === "nudge" || a.tipo === "new" || a.tipo === "comment") return { tipo: "ficha" };
  // Falta mi visto bueno: Enviados se abre en esa tarea, con la pregunta a la vista.
  if (a.tipo === "done") return { tipo: "enviados", persona: a.actor, estado: "done", conversacion: false, fila: a.faltaOk === true };
  return { tipo: "enviados", persona: a.actor, estado: "open", conversacion: a.tipo === "reply", fila: a.tipo === "reply" };
}
