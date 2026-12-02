"use client";

// Tiempo real (docs/02, sección 3; decisión 93): lo que llega a mi Recibidos, los mensajes y los
// toques entran sin recargar. Supabase Realtime respeta la RLS: cada quien recibe solo los
// cambios de lo que puede leer. Lo que el otro hace con una ficha que le envié no me llega por
// aquí (no puedo leer su fila): el panel de Enviados lo vuelve a leer mientras está abierto.

import { useEffect, useRef } from "react";
import { crearClienteNavegador } from "@/lib/supabase/cliente";

export type CambioEnVivo = "fichas" | "conversacion" | "avisos";

/** Avisa (agrupado, una vez por ráfaga) cuando algo cambió en la base. Solo con la base real. */
export function useTiempoReal(activo: boolean, yo: string, alCambio: (que: Set<CambioEnVivo>) => void) {
  const alCambioRef = useRef(alCambio);
  useEffect(() => {
    alCambioRef.current = alCambio;
  });

  useEffect(() => {
    if (!activo || !yo) return;
    const supabase = crearClienteNavegador();
    let timer = 0;
    let pendiente = new Set<CambioEnVivo>();
    const avisar = (que: CambioEnVivo) => {
      pendiente.add(que);
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const lote = pendiente;
        pendiente = new Set();
        alCambioRef.current(lote);
      }, 500);
    };
    const canal = supabase
      .channel(`mi-dia-${yo}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `owner_id=eq.${yo}` }, () => avisar("fichas"))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "comments" }, () => avisar("conversacion"))
      .on("postgres_changes", { event: "*", schema: "public", table: "nudges" }, () => avisar("conversacion"))
      // Fase 5: mis avisos. También le dicen al remitente que algo que envió cambió de columna.
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${yo}` }, () =>
        avisar("avisos"),
      )
      .subscribe();
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(canal);
    };
  }, [activo, yo]);
}
