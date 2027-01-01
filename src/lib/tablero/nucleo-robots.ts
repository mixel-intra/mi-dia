// Los robots de los grupos (docs/02, sección 61) contra la base. Quién puede qué lo decide la base
// (*_robots.sql); aquí se valida lo que llega.

import { validarId } from "./filas";
import type { Sesion } from "./nucleo";
import { escribirPinta, leerPinta, limpiarRobot, type Robot } from "./robots";

function falla(que: string, error: { message: string } | null): void {
  if (error) throw new Error(`No se pudo ${que}: ${error.message}`);
}
const validarNombre = (x: unknown): string => {
  const limpio = typeof x === "string" ? limpiarRobot(x) : "";
  if (!limpio) throw new Error("Dato inválido: nombre del robot");
  return limpio;
};
const validarPinta = (x: unknown): string => {
  if (typeof x !== "string" || escribirPinta(leerPinta(x, "")) !== x) throw new Error("Dato inválido: avatar");
  return x;
};

/** Los que creé y los de mis grupos; `puedo`: crearlos. */
export async function misRobots({ supabase }: Sesion): Promise<{ puedo: boolean; robots: Robot[] }> {
  const [p, r] = await Promise.all([supabase.rpc("hago_robots"), supabase.rpc("mis_robots")]);
  falla("leer los robots", p.error ?? r.error);
  type Fila = { id: string; nombre: string; pinta: string; de: string; grupos: string[]; secreto: string | null; borrado: boolean };
  return {
    puedo: p.data === true,
    robots: ((Array.isArray(r.data) ? r.data : []) as Fila[]).map((f) => ({
      id: f.id,
      nombre: f.nombre,
      pinta: f.pinta,
      de: f.de,
      grupos: f.grupos,
      ...(f.secreto ? { secreto: f.secreto } : {}),
      ...(f.borrado ? { borrado: true as const } : {}),
    })),
  };
}

export async function crearRobot({ supabase }: Sesion, r: Robot): Promise<void> {
  if (typeof r?.secreto !== "string" || !/^[0-9a-f]{64}$/.test(r.secreto)) throw new Error("Dato inválido: enlace");
  const { error } = await supabase.rpc("crear_robot", { p_id: validarId(r.id), p_nombre: validarNombre(r.nombre), p_pinta: validarPinta(r.pinta), p_secreto: r.secreto });
  falla("crear el robot", error);
}
export async function cambiarRobot({ supabase }: Sesion, id: string, nombre: string, pinta: string): Promise<void> {
  const { error } = await supabase.rpc("cambiar_robot", { p_id: validarId(id), p_nombre: validarNombre(nombre), p_pinta: validarPinta(pinta) });
  falla("cambiar el robot", error);
}
/** `si` en falso lo regresa. */
export async function eliminarRobot({ supabase }: Sesion, id: string, si: boolean): Promise<void> {
  const { error } = await supabase.rpc("eliminar_robot", { p_id: validarId(id), p_si: si === true });
  falla("eliminar el robot", error);
}
export async function robotEnGrupo({ supabase }: Sesion, id: string, grupo: string, si: boolean): Promise<void> {
  const { error } = await supabase.rpc(si === true ? "meter_robot" : "sacar_robot", { p_robot: validarId(id), p_grupo: validarId(grupo) });
  falla("cambiar el grupo del robot", error);
}
