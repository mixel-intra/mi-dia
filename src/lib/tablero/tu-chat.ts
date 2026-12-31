// Tu chat (docs/02, sección 53): lo que me mando a mí y sus temas. Funciones puras: cómo queda lo
// escrito, qué temas salen al buscar, qué va junto y qué pendiente sale de unos mensajes.

import { textoDeArchivo } from "./adjuntos";
import { diaDe, horaDe, llano, type Movimiento } from "./chats";

export interface Tema {
  id: string;
  nombre: string;
}
export const LARGO_DE_TEMA = 24;
/** Más de esto no es un título: se corta y completo va en las notas. */
const LARGO_DE_TITULO = 120;
/** Lo que caben las notas de una ficha. */
const LARGO_DE_NOTAS = 10_000;
const JUNTOS_MS = 2 * 60_000;

const unEspacio = (s: string) => s.replace(/\s+/g, " ").trim();

/** Un renglón por cosa, sin guiones ni renglones vacíos. */
export function limpiarNota(texto: string): string {
  const renglones = texto.split(/\r?\n/).map(unEspacio).filter(Boolean);
  return (renglones.length > 1 ? renglones.map((r) => r.replace(/^[-•*]\s+/, "")) : renglones).join("\n");
}

export const limpiarTema = (nombre: string) => unEspacio(nombre).slice(0, LARGO_DE_TEMA).trim();

/** Varios renglones son una lista que se palomea. */
export function listaDe(m: Movimiento): string[] | null {
  if (m.voz !== null || m.archivo) return null;
  const r = m.texto.split("\n");
  return r.length > 1 ? r : null;
}

/** Al corregir una lista, sigue palomeado lo que no cambió de texto. */
export function palomeadosTras(antes: string, despues: string, palomeados: readonly number[]): number[] {
  const viejos = antes.split("\n");
  const hechos = palomeados.map((i) => viejos[i]);
  const nuevos = despues.split("\n");
  if (nuevos.length < 2) return [];
  return nuevos.flatMap((r, i) => {
    const j = hechos.indexOf(r);
    if (j < 0) return [];
    hechos.splice(j, 1);
    return [i];
  });
}

/** En un renglón: para la lista de chats y para quien no ve la pantalla. */
export const enUnRenglon = (m: Movimiento) => m.texto.split("\n").join(", ");

/** Los que usé al último, arriba. */
export function temasPorUso(temas: readonly Tema[], notas: readonly Movimiento[]): Tema[] {
  const uso = new Map<string, number>();
  for (const m of notas) if (m.tema) uso.set(m.tema, Math.max(uso.get(m.tema) ?? 0, Date.parse(m.at)));
  return [...temas].sort((a, b) => (uso.get(b.id) ?? 0) - (uso.get(a.id) ?? 0));
}

/** Los temas que dicen eso y, si ninguno se llama igual, el nombre para crearlo. */
export function hallarTemas(temas: readonly Tema[], texto: string): { lista: Tema[]; nuevo: string } {
  const q = llano(texto);
  if (!q) return { lista: [...temas], nuevo: "" };
  const lista = temas.filter((t) => llano(t.nombre).includes(q)).sort((a, b) => Number(llano(b.nombre).startsWith(q)) - Number(llano(a.nombre).startsWith(q)));
  return { lista, nuevo: temas.some((t) => llano(t.nombre) === q) ? "" : limpiarTema(texto) };
}

/** El tema de todos, si es el mismo. */
export function temaEnComun(notas: readonly Movimiento[]): string | null {
  const t = notas[0]?.tema ?? null;
  return notas.every((m) => (m.tema ?? null) === t) ? t : null;
}

export interface Nota {
  m: Movimiento;
  /** El día, si con este empieza. */
  dia: string | null;
  /** Va separado del de arriba. */
  aparte: boolean;
  /** Es el último de los que se volvieron ese pendiente: lleva la marca. */
  marca: boolean;
  /** La hora, bajo el último de los que van juntos. */
  hora: string | null;
}

/** Lo que mandé en menos de dos minutos va junto. */
export function enNotas(notas: readonly Movimiento[], zona: string, hoy: string): Nota[] {
  let antes = "";
  const lista = notas.map((m, i) => {
    const dia = diaDe(m.at, zona, hoy);
    const previa = notas[i - 1];
    const nuevoDia = dia !== antes;
    antes = dia;
    return {
      m,
      dia: nuevoDia ? dia : null,
      aparte: !nuevoDia && Boolean(previa) && (Date.parse(m.at) - Date.parse(previa.at) > JUNTOS_MS || (previa.tema ?? null) !== (m.tema ?? null)),
      marca: Boolean(m.pendiente) && notas[i + 1]?.pendiente !== m.pendiente,
    };
  });
  return lista.map((x, i) => {
    const sig = lista[i + 1];
    return { ...x, hora: !sig || sig.dia || sig.aparte ? horaDe(x.m.at, zona) : null };
  });
}

/** Reparte el mural: cada pieza va en la columna que lleva menos alto (a ojo, por lo que trae). */
export function enColumnas(notas: readonly Nota[], cuantas: number): Nota[][] {
  const columnas = Array.from({ length: cuantas }, () => ({ alto: 0, lista: [] as Nota[] }));
  for (const x of notas) {
    const c = columnas.reduce((a, b) => (b.alto < a.alto ? b : a));
    const { archivo, liga, texto } = x.m;
    const foto = archivo?.ancho && archivo.alto ? (archivo.alto / archivo.ancho) * 8 : 0;
    c.alto += 2 + foto + (liga ? 5 : 0) + (foto ? 0 : texto.split("\n").reduce((n, r) => n + Math.ceil(r.length / 20), 0));
    c.lista.push(x);
  }
  return columnas.map((c) => c.lista);
}

export interface PendienteDeChat {
  /** A quién le toca; vacío, a mí. */
  para: string;
  title: string;
  notes: string;
}

/**
 * De un chat: una ficha por cada quien que escribió, porque cada ficha tiene un solo responsable. El
 * título sale de su primer mensaje; con varios, la plática completa va en las notas de todas.
 */
export function pendientesDeChat(mensajes: readonly Movimiento[], yo: string, nombre: (id: string) => string): PendienteDeChat[] {
  const platica = mensajes.length > 1 ? mensajes.map((m) => `${nombre(m.autor)}: ${m.texto}`).join("\n\n").slice(0, LARGO_DE_NOTAS) : "";
  return [...new Set(mensajes.map((m) => m.autor))].map((autor) => {
    const suyos = mensajes.filter((m) => m.autor === autor);
    const primera = suyos.find((m) => m.voz === null && !(m.archivo && m.texto === textoDeArchivo(m.archivo))) ?? suyos[0];
    const renglon = unEspacio(primera.texto.split("\n")[0]);
    const largo = renglon.length > LARGO_DE_TITULO;
    const title = largo ? `${renglon.slice(0, LARGO_DE_TITULO).replace(/\s+\S*$/, "")}…` : renglon;
    return { para: autor === yo ? "" : autor, title, notes: platica || (largo || primera.texto !== renglon ? primera.texto : "") };
  });
}

/**
 * Lo que se marca junto es un solo pendiente: el primer texto es el nombre y lo demás va en las
 * notas. Las fotos y archivos se le adjuntan aparte. Si solo hay fotos, se llama «Foto».
 */
export function pendienteDeNotas(notas: readonly Movimiento[]): { title: string; notes: string } {
  const conTexto = notas.filter((m) => m.voz === null && !(m.archivo && (m.texto === "Foto" || m.texto === m.archivo.nombre)));
  const primera = conTexto.find((m) => !listaDe(m)) ?? conTexto[0] ?? notas[0];
  if (!primera) return { title: "", notes: "" };
  const lista = listaDe(primera);
  const entero = enUnRenglon(primera);
  // Una liga sola se llama como su página.
  const soloLiga = primera.liga && /^\S+$/.test(primera.texto) ? primera.liga.titulo : null;
  const largo = entero.length > LARGO_DE_TITULO;
  const title = soloLiga ?? (largo ? `${entero.slice(0, LARGO_DE_TITULO).replace(/\s+\S*$/, "")}…` : entero);
  const renglones = (m: Movimiento) => listaDe(m)?.map((r) => `- ${r}`).join("\n") ?? m.texto;
  const notes = [...(lista || largo || soloLiga ? [primera] : []), ...conTexto.filter((m) => m !== primera)].map(renglones).join("\n");
  return { title, notes };
}
