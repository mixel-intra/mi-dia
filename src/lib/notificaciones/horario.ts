// Horario de las notificaciones (docs/02, sección 43). Quien decide si algo suena es la base, con la
// hora de la persona; aquí se valida y se edita. Funciones puras.

export interface Horario {
  /** 0 = domingo … 6 = sábado. */
  dias: number[];
  /** «09:00», 24 horas. */
  desde: string;
  hasta: string;
}

/** Con lo que empieza al prenderlo: horas de oficina. */
export const HORARIO_INICIAL: Horario = { dias: [1, 2, 3, 4, 5], desde: "09:00", hasta: "18:00" };

/** En el orden de la semana. */
export const DIAS_SEMANA = [
  { d: 1, letra: "L", nombre: "Lunes" },
  { d: 2, letra: "M", nombre: "Martes" },
  { d: 3, letra: "M", nombre: "Miércoles" },
  { d: 4, letra: "J", nombre: "Jueves" },
  { d: 5, letra: "V", nombre: "Viernes" },
  { d: 6, letra: "S", nombre: "Sábado" },
  { d: 0, letra: "D", nombre: "Domingo" },
] as const;

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export function esHorario(h: unknown): h is Horario {
  if (!h || typeof h !== "object") return false;
  const { dias, desde, hasta } = h as Horario;
  return (
    Array.isArray(dias) && dias.length > 0 && new Set(dias).size === dias.length && dias.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) &&
    typeof desde === "string" && typeof hasta === "string" && HORA.test(desde) && HORA.test(hasta) && desde !== hasta
  );
}

/** Quita o pone un día. El último no se quita: para no recibir nada está el interruptor. */
export function alternarDia(h: Horario, dia: number): Horario {
  const dias = h.dias.includes(dia) ? h.dias.filter((d) => d !== dia) : [...h.dias, dia].sort();
  return dias.length ? { ...h, dias } : h;
}
