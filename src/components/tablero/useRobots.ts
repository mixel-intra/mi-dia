"use client";

// Los robots de los grupos (docs/02, sección 61). Se ve al instante y se guarda en fila; lo que se lee
// mientras tanto no pisa lo que acabo de cambiar. Con `iniciales` (en /prueba) viven en memoria.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RepositorioRobots } from "@/lib/tablero/repositorio-delegar";
import { escribirPinta, leerPinta, limpiarRobot, nombreLibre, type Robot } from "@/lib/tablero/robots";

const CADA = 60_000;
/** La llave de su dirección. */
const nuevoSecreto = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) => n.toString(16).padStart(2, "0")).join("");

interface Opciones {
  yo: string;
  iniciales: Robot[] | undefined;
  repo: RepositorioRobots | undefined;
  nuevoId: () => string;
  avisar: (texto: string) => void;
  /** Meterlo o sacarlo también se ve en el chat del grupo. */
  recargarChat: () => Promise<void>;
}

export function useRobots({ yo, iniciales, repo, nuevoId, avisar, recargarChat }: Opciones) {
  const [robots, setRobots] = useState<Robot[]>(iniciales ?? []);
  const [puedo, setPuedo] = useState(iniciales !== undefined);
  const g = useRef({ v: 0, fila: Promise.resolve() as Promise<unknown> });
  const leer = useCallback(async () => {
    if (!repo) return;
    await g.current.fila;
    const v = g.current.v;
    const x = await repo.leer();
    if (g.current.v !== v) return;
    setPuedo(x.puedo);
    setRobots(x.robots);
  }, [repo]);
  const refrescar = useCallback(() => void leer().catch(() => undefined), [leer]);
  useEffect(() => {
    if (!repo) return;
    const siSeVe = () => {
      if (document.visibilityState === "visible") leer().catch(() => undefined);
    };
    siSeVe();
    const t = window.setInterval(siSeVe, CADA);
    document.addEventListener("visibilitychange", siSeVe);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", siSeVe);
    };
  }, [repo, leer]);

  const guardar = (operacion: (r: RepositorioRobots) => Promise<void>, enChat = false) => {
    if (!repo) return;
    g.current.v += 1;
    g.current.fila = g.current.fila
      .then(() => operacion(repo))
      .then(() => (enChat ? recargarChat() : undefined))
      .catch(() => {
        avisar("No se pudo guardar. Revisa tu conexión.");
        refrescar();
      });
  };
  const cambiar = (id: string, c: (r: Robot) => Partial<Robot>) => setRobots((l) => l.map((r) => (r.id === id ? { ...r, ...c(r) } : r)));
  const retocar = (id: string, c: Partial<Pick<Robot, "nombre" | "pinta">>) => {
    const r = robots.find((x) => x.id === id);
    if (!r) return;
    const { nombre, pinta } = { ...r, ...c };
    if (nombre === r.nombre && pinta === r.pinta) return;
    cambiar(id, () => c);
    guardar((x) => x.cambiar(id, nombre, pinta));
  };
  const vivos = useMemo(() => robots.filter((r) => !r.borrado), [robots]);
  return {
    /** Crearlos es solo de algunas personas. */
    puedo,
    /** Con los eliminados: lo que dijeron sigue con su nombre. */
    robots,
    robot: (id: string) => robots.find((r) => r.id === id) ?? null,
    mios: vivos.filter((r) => r.de === yo),
    enGrupo: (grupo: string) => vivos.filter((r) => r.grupos.includes(grupo)),
    refrescar,
    crear: (): Robot => {
      const id = nuevoId();
      const r: Robot = { id, nombre: nombreLibre(vivos), pinta: escribirPinta(leerPinta(null, id)), de: yo, grupos: [], secreto: nuevoSecreto() };
      setRobots((l) => [...l, r]);
      guardar((x) => x.crear(r));
      return r;
    },
    nombrar: (id: string, escrito: string) => {
      const nombre = limpiarRobot(escrito);
      if (nombre) retocar(id, { nombre });
    },
    pintar: (id: string, pinta: string) => retocar(id, { pinta }),
    meter: (ids: string[], grupo: string) => {
      setRobots((l) => l.map((r) => (ids.includes(r.id) && !r.grupos.includes(grupo) ? { ...r, grupos: [...r.grupos, grupo] } : r)));
      for (const id of ids) guardar((x) => x.enGrupo(id, grupo, true), true);
    },
    sacar: (id: string, grupo: string) => {
      cambiar(id, (r) => ({ grupos: r.grupos.filter((x) => x !== grupo) }));
      guardar((x) => x.enGrupo(id, grupo, false), true);
    },
    quitar: (id: string) => {
      cambiar(id, () => ({ borrado: true }));
      guardar((x) => x.eliminar(id, true));
    },
    regresar: (r: Robot) => {
      cambiar(r.id, () => ({ borrado: undefined }));
      guardar((x) => x.eliminar(r.id, false));
    },
  };
}
export type RobotsMundo = ReturnType<typeof useRobots>;
