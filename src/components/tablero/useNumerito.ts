"use client";

// El número rojo en el icono de la app, en el Dock y en la pantalla de inicio (docs/02, sección 43).
// Solo lo enseña la app instalada; en una pestaña no pasa nada.

import { useEffect, useRef } from "react";

export function ponerNumerito(n: number): void {
  if (!("setAppBadge" in navigator)) return;
  void (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => undefined);
  // sw.js parte de aquí para sumar con la app cerrada.
  if ("caches" in window)
    void caches
      .open("mi-dia:cuenta")
      .then((c) => c.put("/cuenta", new Response(String(n))))
      .catch(() => undefined);
}

/** `null`: todavía no se sabe cuánto hay. */
export function useNumerito(n: number | null): void {
  const cuanto = useRef(n);
  useEffect(() => {
    cuanto.current = n;
    if (n !== null) ponerNumerito(n);
  }, [n]);
  useEffect(() => {
    const otraVez = () => {
      if (cuanto.current !== null && document.visibilityState === "visible") ponerNumerito(cuanto.current);
    };
    const delServicio = (e: MessageEvent) => {
      if (e.data?.midia === "cuenta" && cuanto.current !== null) ponerNumerito(cuanto.current);
    };
    document.addEventListener("visibilitychange", otraVez);
    navigator.serviceWorker?.addEventListener("message", delServicio);
    return () => {
      document.removeEventListener("visibilitychange", otraVez);
      navigator.serviceWorker?.removeEventListener("message", delServicio);
    };
  }, []);
}
