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
  const g = useRef({ v: 0, fila: Promise.resolve() as Promise<unknown>, leido: false });
  /** De los que me salí y todavía puedo deshacer: la base aún los trae. */
  const saliendo = useRef(new Set<string>());
  const leer = useCallback(async () => {
    if (!repo) return;
    await g.current.fila;
    const v = g.current.v;
    const [x, o] = await Promise.all([repo.leer(), repo.ocupados()]);
    setOcupados(o);
    if (g.current.v !== v) return;
    g.current.leido = true;
    setGrupos(x.grupos.filter((y) => !saliendo.current.has(y.id)));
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

  const refrescar = useCallback(() => void leer().catch(() => undefined), [leer]);
  /** Lo que ya se pidió guardar terminó: antes de eso, un grupo recién creado no existe en la base. */
  const listo = useCallback(() => g.current.fila, []);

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
  /** Se cambia sobre lo que diga la base: otra ventana, o mi teléfono, pudo cambiar algo antes. */
  const ponerLado = (cambio: (l: Lado) => Lado) => {
    setLado(cambio);
    guardar(async (r) => r.ponerLado(cambio((await r.leer()).lado)));
    if (!g.current.leido) refrescar();
  };
  const conOSin = (l: string[], id: string, si: boolean) => (si ? [...l.filter((x) => x !== id), id] : l.filter((x) => x !== id));
  return {
    /** Sin base para esto, no se ofrece nada. */
    hay: repo !== undefined,
    grupos,
    grupo: (id: string) => grupos.find((x) => x.id === id) ?? null,
    lado,
    ocupados,
    refrescar,
    listo,
    fijar: (id: string) => ponerLado((l) => ({ ...l, fijos: conOSin(l.fijos, id, !lado.fijos.includes(id)) })),
    callar: (id: string) => ponerLado((l) => ({ ...l, callados: conOSin(l.callados, id, !lado.callados.includes(id)) })),
    calmar: (c: Calma | null) => {
      const calmaHasta = c && hastaCuando(c, new Date(), zona);
      ponerLado((l) => ({ ...l, calmaHasta }));
    },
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
    quitar: (x: Grupo) => {
      saliendo.current.add(x.id);
      setGrupos((l) => l.filter((y) => y.id !== x.id));
    },
    regresar: (x: Grupo) => {
      saliendo.current.delete(x.id);
      setGrupos((l) => [...l.filter((y) => y.id !== x.id), x]);
    },
    confirmarSalida: (x: Grupo) =>
      guardar(async (r) => {
        // Si no se pudo, vuelve a la lista.
        await r.salir(x.id).finally(() => saliendo.current.delete(x.id));
      }, true),
  };
}
export type GruposMundo = ReturnType<typeof useGrupos>;
