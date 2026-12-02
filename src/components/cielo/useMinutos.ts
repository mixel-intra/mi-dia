"use client";

import { useCallback, useSyncExternalStore } from "react";
import { minutosDelDia } from "@/lib/tiempo/tiempo";

// Un solo reloj para el cielo y el reloj del pie: minutos desde la medianoche en la zona del
// usuario, revisados cada 30 s (sky.json, reloj.actualiza_cada_s) y al volver a la pestaña.
// Los dos leen el mismo valor, así a las 19:00 cambian juntos sin recargar.

const CADA_MS = 30_000;

interface Reloj {
  valor: number;
  oyentes: Set<() => void>;
  parar?: () => void;
}

const relojes = new Map<string, Reloj>();

function relojDe(zona: string): Reloj {
  let r = relojes.get(zona);
  if (!r) {
    r = { valor: minutosDelDia(zona, new Date()), oyentes: new Set() };
    relojes.set(zona, r);
  }
  return r;
}

function revisar(zona: string, r: Reloj) {
  const v = minutosDelDia(zona, new Date());
  if (v === r.valor) return;
  r.valor = v;
  r.oyentes.forEach((avisar) => avisar());
}

function suscribir(zona: string, avisar: () => void): () => void {
  const r = relojDe(zona);
  r.oyentes.add(avisar);
  if (r.oyentes.size === 1) {
    revisar(zona, r);
    const intervalo = window.setInterval(() => revisar(zona, r), CADA_MS);
    const alVolver = () => {
      if (document.visibilityState === "visible") revisar(zona, r);
    };
    document.addEventListener("visibilitychange", alVolver);
    r.parar = () => {
      clearInterval(intervalo);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }
  return () => {
    r.oyentes.delete(avisar);
    if (!r.oyentes.size) r.parar?.();
  };
}

/** Minutos del día en la zona del usuario; `null` en el servidor (la hora se pinta en el navegador). */
export function useMinutos(zona: string): number | null {
  const suscribirse = useCallback((avisar: () => void) => suscribir(zona, avisar), [zona]);
  const leer = useCallback(() => {
    const r = relojDe(zona);
    // Sin nadie escuchando, el valor guardado puede ser viejo.
    if (!r.oyentes.size) r.valor = minutosDelDia(zona, new Date());
    return r.valor;
  }, [zona]);
  return useSyncExternalStore(suscribirse, leer, () => null);
}
