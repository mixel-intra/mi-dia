"use client";

// Grupos, chats fijos, silencio y quién está en junta (docs/02, sección 57). Se ve al instante y se
// guarda en fila; lo que se lee mientras tanto no pisa lo que acabo de cambiar.

import { useCallback, useEffect, useRef, useState } from "react";
import { hastaCuando, limpiarGrupo, SIN_LADO, type Calma, type Grupo, type Lado, type Ocupado } from "@/lib/tablero/grupos";
import type { RepositorioGrupos } from "@/lib/tablero/repositorio-delegar";

const CADA = 60_000;

interface Opciones {
  yo: string;
  repo: RepositorioGrupos | undefined;
  zona: string;
  nuevoId: () => string;
  avisar: (texto: string) => void;
  /** Lo que pasa en un grupo también se ve en su chat. */
  recargarChat: () => Promise<void>;
}

export function useGrupos({ yo, repo, zona, nuevoId, avisar, recargarChat }: Opciones) {
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [lado, setLado] = useState<Lado>(SIN_LADO);
  const [ocupados, setOcupados] = useState<Readonly<Record<string, Ocupado>>>({});
  const g = useRef({ v: 0, fila: Promise.resolve() as Promise<unknown> });
  const leer = useCallback(async () => {
    if (!repo) return;
    await g.current.fila;
    const v = g.current.v;
    const [x, o] = await Promise.all([repo.leer(), repo.ocupados()]);
    setOcupados(o);
    if (g.current.v !== v) return;
    setGrupos(x.grupos);
    setLado(x.lado);
  }, [repo]);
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

  const guardar = (operacion: (r: RepositorioGrupos) => Promise<void>, enChat = false) => {
    if (!repo) return;
    g.current.v += 1;
    g.current.fila = g.current.fila
      .then(() => operacion(repo))
      .then(() => (enChat ? recargarChat() : undefined))
      .catch(() => {
        avisar("No se pudo guardar. Revisa tu conexión.");
        void leer().catch(() => undefined);
      });
  };
  const ponerLado = (c: Partial<Lado>) => {
    const nuevo = { ...lado, ...c };
    setLado(nuevo);
    guardar((r) => r.ponerLado(nuevo));
  };
  const alternar = (l: string[], id: string) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]);
  return {
    /** Sin base para esto, no se ofrece nada. */
    hay: repo !== undefined,
    grupos,
    grupo: (id: string) => grupos.find((x) => x.id === id) ?? null,
    lado,
    ocupados,
    fijar: (id: string) => ponerLado({ fijos: alternar(lado.fijos, id) }),
    callar: (id: string) => ponerLado({ callados: alternar(lado.callados, id) }),
    calmar: (c: Calma | null) => ponerLado({ calmaHasta: c && hastaCuando(c, new Date(), zona) }),
    crear: (nombre: string, personas: string[]): Grupo => {
      const nuevo = { id: nuevoId(), nombre: limpiarGrupo(nombre), miembros: [yo, ...personas] };
      setGrupos((l) => [...l, nuevo]);
      guardar((r) => r.crear(nuevo), true);
      return nuevo;
    },
    nombrar: (x: Grupo, escrito: string) => {
      const nombre = limpiarGrupo(escrito);
      if (!nombre || nombre === x.nombre) return;
      setGrupos((l) => l.map((y) => (y.id === x.id ? { ...y, nombre } : y)));
      guardar((r) => r.nombrar(x.id, nombre), true);
    },
    ponerFoto: (x: Grupo, foto: string | null) => {
      setGrupos((l) => l.map((y) => (y.id === x.id ? { ...y, foto } : y)));
      guardar((r) => r.ponerFoto(x.id, foto), true);
    },
    agregar: (x: Grupo, personas: string[]) => {
      setGrupos((l) => l.map((y) => (y.id === x.id ? { ...y, miembros: [...y.miembros, ...personas] } : y)));
      guardar((r) => r.agregar(x.id, personas), true);
    },
    /** Se quita de la lista; `confirmarSalida` lo guarda cuando ya no se puede deshacer. */
    quitar: (x: Grupo) => setGrupos((l) => l.filter((y) => y.id !== x.id)),
    regresar: (x: Grupo) => setGrupos((l) => [...l.filter((y) => y.id !== x.id), x]),
    confirmarSalida: (x: Grupo) => guardar((r) => r.salir(x.id)),
  };
}
export type GruposMundo = ReturnType<typeof useGrupos>;
