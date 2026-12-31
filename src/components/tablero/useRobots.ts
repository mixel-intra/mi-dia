"use client";

// Los robots (docs/02, sección 61). Por ahora viven en memoria: sin `iniciales` no se ofrecen, y la app
// real todavía no los trae. Falta su base y la dirección que recibe sus mensajes.

import { useState } from "react";
import { escribirPinta, leerPinta, limpiarRobot, nombreLibre, type Robot } from "@/lib/tablero/robots";

export function useRobots({ yo, iniciales, puedo, nuevoId }: { yo: string; iniciales: Robot[] | undefined; /** Crearlos es solo de algunas personas. */ puedo: boolean; nuevoId: () => string }) {
  const [robots, setRobots] = useState<Robot[]>(iniciales ?? []);
  const cambiar = (id: string, c: (r: Robot) => Partial<Robot>) => setRobots((l) => l.map((r) => (r.id === id ? { ...r, ...c(r) } : r)));
  return {
    puedo: puedo && iniciales !== undefined,
    robots,
    robot: (id: string) => robots.find((r) => r.id === id) ?? null,
    mios: robots.filter((r) => r.de === yo),
    enGrupo: (g: string) => robots.filter((r) => r.grupos.includes(g)),
    crear: (): Robot => {
      const id = nuevoId();
      const r: Robot = { id, nombre: nombreLibre(robots), pinta: escribirPinta(leerPinta(null, id)), de: yo, grupos: [], enlace: `https://midia.intralabs.ai/api/robot/${id.replace(/-/g, "")}` };
      setRobots((l) => [...l, r]);
      return r;
    },
    nombrar: (id: string, escrito: string) => {
      const nombre = limpiarRobot(escrito);
      if (nombre) cambiar(id, () => ({ nombre }));
    },
    pintar: (id: string, pinta: string) => cambiar(id, () => ({ pinta })),
    meter: (ids: string[], g: string) => setRobots((l) => l.map((r) => (ids.includes(r.id) && !r.grupos.includes(g) ? { ...r, grupos: [...r.grupos, g] } : r))),
    sacar: (id: string, g: string) => cambiar(id, (r) => ({ grupos: r.grupos.filter((x) => x !== g) })),
    quitar: (id: string) => setRobots((l) => l.filter((r) => r.id !== id)),
    regresar: (r: Robot) => setRobots((l) => [...l.filter((x) => x.id !== r.id), r]),
  };
}
export type RobotsMundo = ReturnType<typeof useRobots>;
