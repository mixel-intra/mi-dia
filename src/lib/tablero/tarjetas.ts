// Tarjetas en el chat (docs/02, secciones 66 y 67): una cita a la que me invitaron y un pendiente que
// me copiaron. Funciones puras.

import { diaLocal, minutosDelDia, sumarDias } from "@/lib/tiempo/tiempo";
import { cuandoEs, hora } from "./calendario";
import type { ColumnaId } from "./tipos";

export interface Cita {
  titulo: string;
  /** Instantes (ISO, UTC). De todo el día: el mediodía UTC de ese día. */
  inicia: string;
  termina: string;
  todo: boolean;
  repite: boolean;
  cancelada: boolean;
}
export interface Copia {
  id: string;
  titulo: string;
  /** Quien la pidió se la quedó: ya no hay nada que seguir. */
  retirada?: boolean;
  notas?: string;
  vence?: string | null;
  /** Quién lo hace. */
  para?: string;
  col?: ColumnaId;
  avance?: number | null;
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** El día que enseña la hojita y el renglón de abajo, en la zona de quien mira. */
export function cuandoEsLaCita(c: Cita, zona: string, hoy: string): { dia: string; mes: string; numero: string; texto: string } {
  const [i, f] = [new Date(c.inicia), new Date(c.termina)];
  const dia = diaLocal(c.todo ? "UTC" : zona, i);
  const cuando = dia === hoy || dia === sumarDias(hoy, 1) ? cuandoEs(dia, hoy) : cuandoEs(dia, hoy).replace(/ \d+$/, "");
  const texto = c.cancelada ? "Cancelada" : [cuando, c.todo ? "todo el día" : `${hora(minutosDelDia(zona, i))} a ${hora(minutosDelDia(zona, f))}`, c.repite ? "se repite" : ""].filter(Boolean).join(", ");
  return { dia, mes: MESES[Number(dia.slice(5, 7)) - 1], numero: String(Number(dia.slice(8))), texto };
}

/** En qué va, para quien solo está al tanto. */
export function estadoDeCopia(c: Copia): string {
  if (c.retirada || !c.col) return "Ya no está pedido";
  return { inbox: "Sin empezar", todo: "Sin empezar", doing: "Lo trabaja hoy", review: "Casi listo", done: "Terminado" }[c.col];
}
