// Una cita a la que me invitaron, en el chat (docs/02, sección 66). Funciones puras.

import { diaLocal, diaYMes, minutosDelDia, sumarDias } from "@/lib/tiempo/tiempo";
import { cuandoEs, hora } from "./calendario";

export interface Cita {
  titulo: string;
  /** Instantes (ISO, UTC). De todo el día: el mediodía UTC de ese día. */
  inicia: string;
  termina: string;
  todo: boolean;
  repite: boolean;
  cancelada: boolean;
}
/** El día al que lleva y cuándo es, en la zona de quien mira. */
export function cuandoEsLaCita(c: Cita, zona: string, hoy: string): { dia: string; mes: string; numero: string; texto: string } {
  const [i, f] = [new Date(c.inicia), new Date(c.termina)];
  const dia = diaLocal(c.todo ? "UTC" : zona, i);
  const cuando = dia === hoy || dia === sumarDias(hoy, 1) ? cuandoEs(dia, hoy) : cuandoEs(dia, hoy).replace(/ \d+$/, "");
  const texto = c.cancelada ? "Cancelada" : [cuando, c.todo ? "todo el día" : `${hora(minutosDelDia(zona, i))} a ${hora(minutosDelDia(zona, f))}`, c.repite ? "se repite" : ""].filter(Boolean).join(", ");
  return { dia, mes: diaYMes(dia).split(" ")[1], numero: String(Number(dia.slice(8))), texto };
}
