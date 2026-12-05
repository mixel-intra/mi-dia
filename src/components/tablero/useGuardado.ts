"use client";

import { useCallback, useSyncExternalStore } from "react";

// Lo que se recuerda en este equipo y no en la cuenta (paquete 2): la foto del día y cuánto se
// nota la columna. En el servidor siempre es `null`; se pinta al llegar al navegador.

const oyentes = new Set<() => void>();

function suscribir(avisar: () => void): () => void {
  oyentes.add(avisar);
  window.addEventListener("storage", avisar);
  return () => {
    oyentes.delete(avisar);
    window.removeEventListener("storage", avisar);
  };
}

/** Lo guardado ahora mismo en este equipo (fuera del render). */
export function leerGuardado(clave: string): string | null {
  try {
    return localStorage.getItem(clave);
  } catch {
    return null;
  }
}

export function guardar(clave: string, valor: string): void {
  try {
    if (localStorage.getItem(clave) === valor) return;
    localStorage.setItem(clave, valor);
  } catch {
    // Sin almacenamiento (modo privado): se queda lo de fábrica.
    return;
  }
  oyentes.forEach((avisar) => avisar());
}

/** El texto guardado bajo `clave` en este equipo, y cómo cambiarlo. */
export function useGuardado(clave: string): [string | null, (valor: string) => void] {
  const valor = useSyncExternalStore(
    suscribir,
    () => leerGuardado(clave),
    () => null,
  );
  const poner = useCallback((v: string) => guardar(clave, v), [clave]);
  return [valor, poner];
}

const nunca = () => () => {};
/** `false` en el servidor y al hidratar; `true` ya en el navegador. */
export function useEnNavegador(): boolean {
  return useSyncExternalStore(
    nunca,
    () => true,
    () => false,
  );
}

/** ¿La pantalla cumple esta consulta de medios? En el servidor, no. */
export function useMedio(consulta: string): boolean {
  const suscribirse = useCallback(
    (avisar: () => void) => {
      const m = window.matchMedia(consulta);
      m.addEventListener("change", avisar);
      return () => m.removeEventListener("change", avisar);
    },
    [consulta],
  );
  return useSyncExternalStore(
    suscribirse,
    () => window.matchMedia(consulta).matches,
    () => false,
  );
}
