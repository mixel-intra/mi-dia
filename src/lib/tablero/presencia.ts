// Quién está en Mi día (docs/02, sección 41).

/** Cada cuánto avisa la app que sigo aquí. La base espera dos avisos y medio antes de darme por ido. */
export const CADA_CUANTO = 60_000;
/** Sin moverme este rato, ya no estoy. */
export const SIN_MOVERSE = 5 * 60_000;

export const sigoAqui = (ahora: number, movio: number): boolean => ahora - movio < SIN_MOVERSE;
