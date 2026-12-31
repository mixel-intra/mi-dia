"use client";

// Lo que se puede hacer en mi chat (docs/02, sección 53). Se ve al instante y se guarda en fila:
// mientras hay algo sin guardar, lo que llegue de la base no lo pisa (`Guardando`).

import { useMemo, type Dispatch, type SetStateAction } from "react";
import type { Movimiento } from "@/lib/tablero/chats";
import type { RepositorioDelegar } from "@/lib/tablero/repositorio-delegar";
import { limpiarTema, palomeadosTras, temasPorUso, type Tema } from "@/lib/tablero/tu-chat";
import type { DatosAviso } from "./Aviso";

/** Los cambios de mi chat en camino. `v` sube con cada uno. */
export interface Guardando {
  fila: Promise<void>;
  v: number;
}

export interface TuChatMundo {
  /** El que usé al último, primero. */
  temas: Tema[];
  crearTema: (nombre: string) => Tema;
  renombrarTema: (t: Tema, nombre: string) => void;
  eliminarTema: (t: Tema) => void;
  /** Sin tema, se lo quita. */
  ponerTema: (ids: readonly string[], tema: Tema | null) => void;
  palomear: (m: Movimiento, renglon: number) => void;
  /** Sin límite de tiempo. */
  corregir: (m: Movimiento, texto: string) => void;
  eliminar: (ids: readonly string[]) => void;
  /** Todos juntos son un solo pendiente en Por hacer. */
  hacerPendiente: (ids: readonly string[]) => void;
}

interface Opciones {
  yo: string;
  repo: RepositorioDelegar;
  chat: readonly Movimiento[];
  temas: readonly Tema[];
  setChat: Dispatch<SetStateAction<Movimiento[] | null>>;
  setTemas: Dispatch<SetStateAction<Tema[]>>;
  /** Pone un cambio en la fila. */
  enFila: (operacion: () => Promise<void>) => void;
  nuevoId: () => string;
  avisar: (texto: string, boton?: DatosAviso["boton"]) => void;
  eliminar: (ids: readonly string[]) => void;
  hacerPendiente: (ids: readonly string[]) => void;
}

export function useTuChat({ yo, repo, chat, temas, setChat, setTemas, enFila: guardar, nuevoId, avisar, eliminar, hacerPendiente }: Opciones): TuChatMundo {
  const ordenados = useMemo(() => temasPorUso(temas, chat.filter((m) => m.otro === yo)), [temas, chat, yo]);
  const cambiar = (ids: readonly string[], c: Partial<Movimiento>) => setChat((l) => l && l.map((m) => (ids.includes(m.id) ? { ...m, ...c } : m)));
  const crearTema = (nombre: string): Tema => {
    const t = { id: nuevoId(), nombre: limpiarTema(nombre) };
    setTemas((l) => [...l, t]);
    guardar(() => repo.crearTema(t));
    return t;
  };
  const poner = (ids: readonly string[], tema: string | null) => {
    if (!ids.length) return;
    cambiar(ids, { tema });
    guardar(() => repo.ponerTema([...ids], tema));
  };
  return {
    temas: ordenados,
    crearTema,
    renombrarTema: (t, nombre) => {
      setTemas((l) => l.map((x) => (x.id === t.id ? { ...x, nombre } : x)));
      guardar(() => repo.renombrarTema(t.id, nombre));
    },
    eliminarTema: (t) => {
      const suyos = chat.filter((m) => m.tema === t.id).map((m) => m.id);
      setTemas((l) => l.filter((x) => x.id !== t.id));
      cambiar(suyos, { tema: null });
      guardar(() => repo.eliminarTema(t.id));
      avisar("Tema eliminado, tus mensajes siguen aquí", {
        etiqueta: "Deshacer",
        alHacer: () => {
          setTemas((l) => [...l, t]);
          guardar(() => repo.crearTema(t));
          poner(suyos, t.id);
        },
      });
    },
    ponerTema: (ids, tema) => {
      const antes = new Map<string | null, string[]>();
      for (const m of chat) {
        if (!ids.includes(m.id) || (m.tema ?? null) === (tema?.id ?? null)) continue;
        antes.set(m.tema ?? null, [...(antes.get(m.tema ?? null) ?? []), m.id]);
      }
      const cambian = [...antes.values()].flat();
      if (!cambian.length) return;
      poner(cambian, tema?.id ?? null);
      avisar(!tema ? "Sin tema" : cambian.length === 1 ? `En ${tema.nombre}` : `${cambian.length} en ${tema.nombre}`, {
        etiqueta: "Deshacer",
        alHacer: () => antes.forEach((l, t) => poner(l, t)),
      });
    },
    palomear: (m, renglon) => {
      const ya = m.palomeados ?? [];
      const palomeados = ya.includes(renglon) ? ya.filter((n) => n !== renglon) : [...ya, renglon];
      cambiar([m.id], { palomeados });
      guardar(() => repo.palomearNota(m.id, palomeados));
    },
    corregir: (m, texto) => {
      const antes = m.palomeados ?? [];
      const palomeados = palomeadosTras(m.texto, texto, antes);
      cambiar([m.id], { texto, palomeados });
      guardar(async () => {
        await repo.editarMensaje(m.id, texto);
        if (palomeados.join() !== antes.join()) await repo.palomearNota(m.id, palomeados);
      });
    },
    eliminar,
    hacerPendiente,
  };
}
