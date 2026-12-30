// El tiempo que aparté para mis pendientes (docs/02, sección 54): se lee al abrir y al volver a la
// pestaña, y se guarda en fila. Lo que se lee mientras se guarda no pisa lo que acabo de cambiar.

import { useCallback, useEffect, useRef, useState } from "react";
import type { Bloque } from "@/lib/tablero/calendario";
import type { RepositorioDelegar } from "@/lib/tablero/repositorio-delegar";

export function useApartados(activo: boolean, repo: RepositorioDelegar, avisar: (texto: string) => void) {
  const [bloques, setBloques] = useState<Bloque[]>([]);
  const g = useRef({ v: 0, fila: Promise.resolve() as Promise<unknown> });
  const leer = useCallback(async () => {
    await g.current.fila;
    const v = g.current.v;
    try {
      const b = await repo.apartados();
      if (g.current.v === v) setBloques(b);
    } catch {
      // sin conexión: se queda lo que había
    }
  }, [repo]);
  useEffect(() => {
    if (!activo) return;
    void Promise.resolve().then(leer);
    const alVolver = () => {
      if (document.visibilityState === "visible") void leer();
    };
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
  }, [activo, leer]);
  const guardar = (operacion: () => Promise<void>) => {
    g.current.v += 1;
    g.current.fila = g.current.fila.then(operacion).catch(() => {
      avisar("No se pudo guardar. Revisa tu conexión.");
      window.setTimeout(leer);
    });
  };
  return {
    bloques,
    apartar: (b: Bloque) => {
      setBloques((l) => [...l.filter((x) => x.fichaId !== b.fichaId), b]);
      guardar(() => repo.apartar(b));
    },
    quitarApartado: (fichaId: string) => {
      setBloques((l) => l.filter((x) => x.fichaId !== fichaId));
      guardar(() => repo.quitarApartado(fichaId));
    },
  };
}
