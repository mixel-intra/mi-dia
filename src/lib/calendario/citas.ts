// De lo reciente en Google a las citas que se avisan en el chat (docs/02, sección 66). Funciones puras;
// quién es del equipo y qué ya se avisó lo sabe la base (anotar_citas).

import { MARCA, type EventoGoogle } from "./juntas";

/** Cuánto hacia atrás se buscan: quien no abrió Mi día el fin de semana las recibe el lunes. */
export const DIAS_DE_CITAS = 7;

export type CitaPorAnotar =
  | { uid: string; cancelada: true }
  | {
      uid: string;
      cancelada: false;
      organiza: string;
      creo: string;
      invitados: string[];
      /** Me invitaron con otro de mis correos. */
      voy: boolean;
      titulo: string;
      inicia: string;
      termina: string;
      todo: boolean;
      repite: boolean;
      creada: string;
    };

const mediodia = (dia: string) => `${dia}T12:00:00Z`;

export function citasDe(eventos: readonly EventoGoogle[]): CitaPorAnotar[] {
  return eventos.flatMap((e): CitaPorAnotar[] => {
    // Una sola fecha de algo que se repite: cuenta la serie.
    if (e.recurringEventId) return [];
    // De una cancelada, Google solo asegura el id; las hechas en Google usan el mismo en el iCalUID.
    const uid = e.iCalUID ?? `${e.id}@google.com`;
    if (e.status === "cancelled") return [{ uid, cancelada: true }];
    if ((e.eventType && e.eventType !== "default") || e.extendedProperties?.private?.[MARCA] || !e.created) return [];
    const van = (e.attendees ?? []).filter((a) => !a.resource && a.responseStatus !== "declined");
    const todo = Boolean(e.start?.date);
    const [inicia, termina] = todo ? [mediodia(e.start!.date!), mediodia(e.end?.date ?? e.start!.date!)] : [e.start?.dateTime, e.end?.dateTime];
    if (!van.length || !inicia || !termina) return [];
    return [
      {
        uid,
        cancelada: false,
        organiza: e.organizer?.email ?? "",
        creo: e.creator?.email ?? "",
        invitados: van.flatMap((a) => a.email ?? []),
        voy: !e.organizer?.self && van.some((a) => a.self),
        titulo: e.summary ?? "",
        inicia,
        termina,
        todo,
        repite: Boolean(e.recurrence?.length),
        creada: e.created,
      },
    ];
  });
}
