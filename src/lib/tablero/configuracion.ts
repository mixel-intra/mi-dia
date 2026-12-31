// Configuración, archivo, buscador y atajos (paquete 1, puntos 12 y 13). Reglas puras.

import { enEspera } from "./delegar";
import type { Enviado } from "./delegar";
import { diasEntre, sumarDias } from "@/lib/tiempo/tiempo";
import { fechaLarga } from "./fechas";
import { plegar } from "./reglas";
import type { Etiqueta, Ficha } from "./tipos";

// ── Perfil ──

export interface Perfil {
  /** Puesto, 40 letras a lo mucho. */
  role: string;
  /** Estado corto: «¿En qué andas hoy?», 60 letras a lo mucho. */
  status: string;
  /** Cuánto dura mi estado: 1 (hoy), 3 o 7 días; 0 = siempre. */
  statusDays: number;
  /** La foto como data URL (JPEG de 192 px); nula = iniciales. */
  photo: string | null;
  /** A los cuántos días lo hecho pasa al archivo; 0 = nunca. */
  archiveDays: number;
  /** El color de los globos de mi chat (globos.ts); vacío = los de siempre. */
  bubbles: string;
  /** El día en que puse mi estado; de ahí se cuenta. */
  statusOn?: string | null;
  /** Mi monito de pixeles (monito.ts); sin él, el de siempre. */
  monito?: string;
}

export const PERFIL_INICIAL: Perfil = { role: "", status: "", statusDays: 0, photo: null, archiveDays: 7, bubbles: "" };

/** «Se queda» */
export const DURACIONES = [
  { dias: 1, texto: "Hoy" },
  { dias: 7, texto: "Una semana" },
  { dias: 0, texto: "Hasta que lo quite" },
] as const;

export function esDuracion(v: unknown): v is number {
  // «3 días» ya no se ofrece, pero hay quien lo tiene puesto.
  return v === 3 || DURACIONES.some((d) => d.dias === v);
}

/** El estado que se enseña hoy: vacío si ya se cumplió su tiempo. `desde` es el día en que lo puse. */
export function estadoVigente(texto: string | null, dias: number | null, desde: string | null, hoy: string): string {
  if (!texto) return "";
  return !dias || !desde || diasEntre(desde, hoy) < dias ? texto : "";
}

/** Hasta cuándo se queda, dicho con su día: «una semana» deja de decir algo al día siguiente. */
export function cuandoSeQuita(dias: number, desde: string | null | undefined, hoy: string): string {
  if (!dias || !desde) return "";
  const fin = sumarDias(desde, dias);
  return diasEntre(hoy, fin) <= 1 ? "Se quita hoy a medianoche" : `Se quita el ${fechaLarga(fin).replace(",", "")}`;
}

/** La pregunta cambia con el día. */
const PREGUNTAS = ["¿En qué andas hoy?", "¿Qué traes en la cabeza?", "¿En qué estás pensando?", "¿Qué canción traes pegada?"];
export function preguntaDelDia(hoy: string): string {
  return PREGUNTAS[Math.abs(diasEntre("2026-01-01", hoy)) % PREGUNTAS.length];
}

export const MAX_PUESTO = 40;
export const MAX_ESTADO = 60;
/** Lado de la foto, en píxeles: se recorta a cuadro en el navegador. */
export const LADO_FOTO = 192;

/** «Lo hecho se guarda solo en el archivo después de»: 3, 7, 14, 30 días o nunca (0). */
export const DIAS_ARCHIVO = [3, 7, 14, 30, 0] as const;

export function esDiasArchivo(v: unknown): v is (typeof DIAS_ARCHIVO)[number] {
  return (DIAS_ARCHIVO as readonly unknown[]).includes(v);
}

export function textoDiasArchivo(dias: number): string {
  return dias ? `${dias} días` : "Nunca";
}

/** Debajo de mi nombre: el estado, si no el puesto, si no «Mi perfil». */
export function subtituloPerfil(p: Perfil, conEstado = true): string {
  return (conEstado ? p.status : "") || p.role || "Mi perfil";
}

/** «Hoy llevas 1 de 6 · racha de 3 días.» */
export function textoDiaPerfil(plan: { planeadas: number; hechas: number } | null, racha: number): string {
  const dia = plan ? `Hoy llevas ${plan.hechas} de ${plan.planeadas}` : "Hoy todavía no empiezas tu día";
  const r = racha ? `racha de ${racha} ${racha === 1 ? "día" : "días"}` : "sin racha";
  return `${dia} · ${r}.`;
}

/** Cuánto del anillo de la foto se llena: el avance del plan de hoy. */
export function avancePerfil(plan: { planeadas: number; hechas: number } | null): number {
  return plan && plan.planeadas ? Math.min(1, plan.hechas / plan.planeadas) : 0;
}

/** Con racha de 5 días o más, el anillo de la foto es rojo y respira. */
export const RACHA_ROJA = 5;

// ── Etiquetas ──

/** Iconos de una etiqueta; vacío = solo el punto de color. */
export const ICONOS_ETIQUETA = ["", "coin", "user", "mega", "gear", "star", "bolt", "heart", "flag", "ai"] as const;

export function esIconoEtiqueta(v: unknown): v is (typeof ICONOS_ETIQUETA)[number] {
  return (ICONOS_ETIQUETA as readonly unknown[]).includes(v);
}

/** El nombre de una etiqueta nueva desde Configuración: «Etiqueta 4» (o el siguiente libre). */
export function nombreEtiquetaNueva(etiquetas: readonly Etiqueta[]): string {
  const usados = new Set(etiquetas.map((t) => plegar(t.name)));
  for (let n = etiquetas.length + 1; ; n++) {
    const nombre = `Etiqueta ${n}`;
    if (!usados.has(plegar(nombre))) return nombre;
  }
}

// ── Archivo ──

/** Al abrir la app: lo que lleva `dias` días o más en Hecho. Con 0 (nunca), nada. */
export function porArchivarSolas(fichas: readonly Ficha[], hoy: string, dias: number): Ficha[] {
  if (!dias) return [];
  return fichas.filter((f) => f.col === "done" && f.doneOn !== null && diasEntre(f.doneOn, hoy) >= dias && !enEspera(f));
}

/** A mano, desde la columna Hecho: todo menos lo cerrado hoy, que es la cuenta del día. */
export function porArchivarAMano(fichas: readonly Ficha[], hoy: string): Ficha[] {
  return fichas.filter((f) => f.col === "done" && f.doneOn !== hoy && !enEspera(f));
}

export const TEXTO_NADA_QUE_ARCHIVAR = "Nada que archivar: lo que cerraste hoy se queda hasta mañana.";

export function textoArchivadas(n: number): string {
  return `${n === 1 ? "Se archivó 1" : `Se archivaron ${n}`}. Búscalos con F.`;
}

/** Al cambiar los días en Configuración y archivarse algo en ese momento. */
export function textoArchivadasSolas(n: number): string {
  return `${n === 1 ? "Se archivó 1 pendiente hecho" : `Se archivaron ${n} pendientes hechos`}.`;
}

// ── Buscador (F o ⌘K) ──

export type ResultadoBusqueda =
  | { tipo: "mia"; ficha: Ficha }
  | { tipo: "enviada"; enviado: Enviado }
  | { tipo: "archivo"; ficha: Ficha };

export interface DondeBuscar {
  fichas: readonly Ficha[];
  enviados: readonly Enviado[];
  archivo: readonly Ficha[];
  /** Nombre de mi etiqueta, por id. */
  etiqueta: (id: string) => string;
  /** Nombre de una persona, por id. */
  persona: (id: string) => string;
}

const ORDEN_COLUMNAS = ["inbox", "todo", "doing", "review", "done"];

/**
 * Lo que encuentra el buscador. Sin texto: lo que está en Hoy. Con texto: mi tablero (título,
 * notas, estatus, mi etiqueta, quién la envió), lo enviado (título, estatus, persona, mi
 * etiqueta) y el archivo; 30 a lo mucho. En modo archivo: solo el archivo, 60 a lo mucho.
 */
export function buscar(texto: string, d: DondeBuscar, modo: "todo" | "archivo" = "todo"): ResultadoBusqueda[] {
  const q = plegar(texto.trim());
  const tiene = (...partes: (string | null | undefined)[]) => !q || plegar(partes.filter(Boolean).join(" ")).includes(q);
  const archivo = d.archivo
    .filter((f) => tiene(f.title, f.notes, f.statusText, f.tagId ? d.etiqueta(f.tagId) : ""))
    .map((ficha): ResultadoBusqueda => ({ tipo: "archivo", ficha }));
  if (modo === "archivo") return archivo.slice(0, 60);
  const mias = [...d.fichas]
    .sort((a, b) => ORDEN_COLUMNAS.indexOf(a.col) - ORDEN_COLUMNAS.indexOf(b.col) || a.position - b.position)
    .filter((f) => tiene(f.title, f.notes, f.statusText, f.tagId ? d.etiqueta(f.tagId) : "", f.sentBy ? d.persona(f.sentBy) : ""))
    .map((ficha): ResultadoBusqueda => ({ tipo: "mia", ficha }));
  if (!q) return mias.filter((r) => r.tipo === "mia" && r.ficha.col === "doing");
  const enviadas = d.enviados
    .filter((e) => tiene(e.title, e.statusText, d.persona(e.para), e.tagId ? d.etiqueta(e.tagId) : ""))
    .map((enviado): ResultadoBusqueda => ({ tipo: "enviada", enviado }));
  return [...mias, ...enviadas, ...archivo].slice(0, 30);
}

/** El rótulo de cada grupo de resultados. */
export function rotuloBusqueda(r: ResultadoBusqueda, hayTexto: boolean): string {
  if (r.tipo === "archivo") return "Archivo · toca para regresarlo a Hecho";
  if (r.tipo === "enviada") return "Enviados";
  return hayTexto ? "Mi tablero" : "En tu día";
}

export function textoSinResultados(texto: string, modo: "todo" | "archivo"): string {
  const q = texto.trim();
  if (q) return `Nada con «${q}».`;
  return modo === "archivo" ? "El archivo está vacío." : "Escribe para buscar en tu tablero, en lo que enviaste y en el archivo.";
}

/** El buscador de Enviados: por título, estatus, persona y mi etiqueta. */
export function coincideEnviado(e: Enviado, texto: string, persona: string, etiqueta: string): boolean {
  const q = plegar(texto.trim());
  return !q || plegar([e.title, e.statusText, persona, etiqueta].join(" ")).includes(q);
}

// ── Atajos ──

export const ATAJOS: readonly (readonly [tecla: string, que: string])[] = [
  ["N", "Nuevo pendiente"],
  ["F", "Buscar"],
  ["E", "Cambiar de vista"],
  ["Mayús + flechas", "Mover la ficha"],
  ["Esc", "Cerrar o salir"],
];

export const TEXTO_TECLADO = "Teclado: N nuevo · F buscar · E cambia de vista · Mayús + flechas mueve.";

export const TEXTO_JORNADA = "De 9:00 a 17:00. A las 12:00 y a las 15:00 te digo cómo vas, y el día se puede cerrar desde las 17:00.";
