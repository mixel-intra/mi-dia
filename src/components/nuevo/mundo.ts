"use client";

// Lo que comparten Chats, Equipo y las páginas del panel: datos ya listos y qué se puede hacer.
// Lo arma Tablero.tsx; aquí no se guarda nada.

import { createContext, useContext, type CSSProperties } from "react";
import type { Archivo, ArchivoListo, LigaLista } from "@/lib/tablero/adjuntos";
import type { DatosDePersona, Movimiento, Reaccion, VistoHasta } from "@/lib/tablero/chats";
import type { CambiosEnviada, Enviado, MensajeNuevo } from "@/lib/tablero/delegar";
import type { CalendarioMundo } from "../tablero/useCalendario";
import type { GruposMundo } from "../tablero/useGrupos";
import type { RobotsMundo } from "../tablero/useRobots";
import type { TuChatMundo } from "../tablero/useTuChat";
import type { Grupo } from "@/lib/tablero/grupos";
import type { Etiqueta, Ficha, Persona } from "@/lib/tablero/tipos";

/** Lo que puede enseñar el panel de la derecha. */
export interface Pagina {
  k: "ficha" | "enviada" | "guardada" | "chat" | "lista" | "destacados" | "archivo" | "avisos" | "persona" | "archivos" | "tema" | "junta" | "copia" | "grupo" | "nuevo-grupo" | "agregar";
  /** De la ficha, de la persona o el grupo, del tema o de la junta. */
  id: string;
  /** Se tocó «Le falta»: el campo de abajo pregunta qué. */
  falta?: boolean;
  /** Llegar a este mensaje. `n` distingue dos saltos al mismo. */
  mensaje?: string;
  n?: number;
}

/** Un mensaje con lo suyo todavía sin subir. `tras`: va después de ese (varios archivos a la vez). */
export type MensajePorMandar = Omit<MensajeNuevo, "archivo" | "liga"> & { archivo?: ArchivoListo; liga?: Promise<LigaLista | null>; tras?: Promise<unknown> };

export interface Mundo {
  yo: string;
  /** El color de los globos que elegí: clases y variables para la plática. */
  globos: { clase: string; estilo: CSSProperties | undefined };
  zona: string;
  hoy: string;
  minutos: number | null;
  /** El minuto del día; 0 mientras se sabe. */
  ahora: number;
  /** Mis calendarios y el tiempo que aparté (docs/02, sección 54). */
  cal: CalendarioMundo;
  personas: Persona[];
  /** De una persona o de un grupo. */
  nombre: (id: string) => string;
  /** El primer nombre de una persona; el de un grupo, completo. */
  corto: (id: string) => string;
  /** Grupos, chats fijos y silencio (docs/02, sección 57). */
  grupos: GruposMundo;
  salirDelGrupo: (g: Grupo) => void;
  /** Los robots de mis grupos y los que creé (docs/02, sección 61). */
  robots: RobotsMundo;
  configurarRobot: (id: string) => void;
  miMonito: string | undefined;
  /** «En junta hasta las 11:30», si está en una. */
  ocupado: (persona: string) => string;
  /** Un mensaje se vuelve pendiente: abre «Nuevo pendiente» con lo que dice. */
  hacerPendiente: (mensajes: readonly Movimiento[]) => void;
  miFoto: string | null;
  /** Mi chat (docs/02, sección 53): sus mensajes van en `chat`, con `otro` igual a mí. */
  tuyo: TuChatMundo;
  etiquetas: Etiqueta[];
  porId: Map<string, Etiqueta>;
  /** Del más viejo al más nuevo. */
  chat: Movimiento[];
  vistos: readonly VistoHasta[];
  /** A quién más se le contó de cada pendiente (docs/02, sección 67). */
  copias: Readonly<Record<string, readonly string[]>>;
  copiar: (fichaId: string, persona: string, si: boolean) => void;
  /** Abre el calendario en ese día. */
  verDia: (dia: string) => void;
  enviados: Enviado[];
  fichas: Ficha[];
  archivo: Ficha[];
  /** La que acabo de aprobar: un momento enseña «Quedó». */
  recien: string | null;
  porRevisar: ReadonlySet<string>;
  /** Lo que está abierto a la derecha. */
  pila: readonly Pagina[];
  /** Abrir algo desde fuera del panel; `encima`, desde dentro: se puede regresar. */
  ir: (p: Pagina, encima?: boolean) => void;
  /** Regresa a esa página si es la de abajo; si no, la abre encima. */
  volverA: (p: Pagina) => void;
  /** Cambia algo de la página abierta sin salir de ella. */
  enEsta: (c: Partial<Pagina>) => void;
  irAMensaje: (m: Movimiento, encima?: boolean) => void;
  irAFicha: (id: string, encima?: boolean) => void;
  aprobar: (e: Enviado) => void;
  regresar: (e: Enviado, motivo: string) => void;
  editar: (e: Enviado, c: CambiosEnviada) => void;
  urge: (e: Enviado) => void;
  retirar: (e: Enviado) => void;
  eliminar: (e: Enviado) => void;
  pedir: (persona: string) => void;
  crearEtiqueta: (nombre: string) => Etiqueta;
  escribir: (otro: string, m: MensajePorMandar) => Promise<boolean>;
  /** La vista previa de una liga; se pide una vez. */
  verLiga: (url: string) => Promise<LigaLista | null>;
  archivosDe: (fichaId: string) => Promise<Archivo[]>;
  adjuntar: (fichaId: string, a: ArchivoListo, alAvanzar: (de0a1: number) => void) => Promise<Archivo>;
  quitarArchivo: (id: string) => Promise<void>;
  archivosDeFichas: (ids: string[]) => Promise<Archivo[]>;
  /** Cómo se presenta cada quien. */
  gente: Readonly<Record<string, DatosDePersona>>;
  refrescarGente: () => void;
  estaAqui: (persona: string) => boolean;
  ultimaVez: (persona: string) => Promise<string | null>;
  destacar: (m: Movimiento) => void;
  /** Mi reacción a un mensaje; sin ella, la quita. */
  reaccionar: (m: Movimiento, r: Reaccion | null) => void;
  /** Corregir un mensaje mío. */
  corregir: (m: Movimiento, texto: string) => void;
  /** Eliminarlo para los dos; se puede deshacer mientras se ve el aviso. */
  borrarMensaje: (m: Movimiento) => void;
  sacarDelArchivo: (f: Ficha) => void;
  audioDe: (idMensaje: string) => Promise<string>;
  alError: (texto: string) => void;
}

const Contexto = createContext<Mundo | null>(null);
export const DarMundo = Contexto.Provider;

export function useMundo(): Mundo {
  const m = useContext(Contexto);
  if (!m) throw new Error("Falta DarMundo");
  return m;
}

export const primero = (n: string) => n.split(" ")[0] ?? n;
