// Ponerse al corriente (docs/02, sección 44). El tiempo real no repite lo que pasó mientras no
// había conexión: hay que volver a leer. Función pura.

/** Con la conexión viva, volver a la ventana no lee otra vez si acaba de leer. */
export const RECIEN_LEIDO = 15_000;
/** Sin conexión en vivo, se pregunta cada tanto. */
export const SIN_VIVO = 20_000;

export interface Situacion {
  ahora: number;
  /** Cuándo leyó todo por última vez. */
  leido: number;
  visible: boolean;
  conectado: boolean;
}

/** `volvio`: regresé a la ventana o volvió el internet. `reloj`: pasó un rato. `revivio`: el tiempo real se reconectó. */
export function tocaLeer(porque: "volvio" | "reloj" | "revivio", { ahora, leido, visible, conectado }: Situacion): boolean {
  if (porque === "revivio") return true;
  if (!visible) return false;
  if (porque === "reloj") return !conectado && ahora - leido >= SIN_VIVO;
  return !conectado || ahora - leido >= RECIEN_LEIDO;
}
