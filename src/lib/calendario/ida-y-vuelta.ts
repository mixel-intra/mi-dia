import "server-only";

// Lo que se guarda mientras la persona está en la página de permiso de Google: con esto se sabe, al
// regresar, que fue ella quien salió de aquí.

import { randomBytes } from "node:crypto";

export const GALLETA = "calendario";
export const CAMINO = "/api/calendario/google";
export const regresoA = (origen: string) => `${origen}${CAMINO}/regreso`;

export interface Ida {
  estado: string;
  verificador: string;
  uid: string;
}
export const nuevaIda = (uid: string): Ida => ({ estado: randomBytes(24).toString("base64url"), verificador: randomBytes(48).toString("base64url"), uid });
export const guardarIda = (i: Ida) => `${i.estado}.${i.verificador}.${i.uid}`;

/** El verificador, si el regreso es de esta misma ida y de esta misma persona. */
export function verificadorDe(guardada: string | undefined, estado: string | null, uid: string): string | null {
  const [e, v, u] = guardada?.split(".") ?? [];
  return e && v && u && estado === e && uid === u ? v : null;
}
