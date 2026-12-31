"use client";

// Tiempo real (docs/02, sección 3; decisión 93): lo que llega a mi Recibidos, los mensajes y los
// toques entran sin recargar. Supabase Realtime respeta la RLS: cada quien recibe solo los
// cambios de lo que puede leer. Lo que el otro hace con una ficha que le envié no me llega por
// aquí (no puedo leer su fila): el panel de Enviados lo vuelve a leer mientras está abierto.
// Un mensaje se avisa al instante; lo demás, por ráfagas. Lo que pasó sin conexión no se repite: al
// reconectar o al volver a la ventana se lee todo otra vez (docs/02, sección 44).

import { useEffect, useRef } from "react";
import { crearClienteNavegador } from "@/lib/supabase/cliente";
import { tocaLeer } from "@/lib/tablero/al-corriente";

export type CambioEnVivo = "fichas" | "conversacion" | "avisos";

const TODO: readonly CambioEnVivo[] = ["fichas", "conversacion", "avisos"];

/**
 * Avisa cuando algo cambió en la base: los mensajes al instante (`alMensaje`) y todo agrupado, una vez
 * por ráfaga (`alCambio`). Con `real` apagado (en /prueba) los cambios los dice la prueba con el
 * evento «prueba:cambio».
 */
export function useTiempoReal(real: boolean, yo: string, alMensaje: () => void, alCambio: (que: Set<CambioEnVivo>) => void) {
  const alCambioRef = useRef(alCambio);
  const alMensajeRef = useRef(alMensaje);
  useEffect(() => {
    alCambioRef.current = alCambio;
    alMensajeRef.current = alMensaje;
  });

  useEffect(() => {
    if (!yo) return;
    // Lo primero que se pintó lo leyó el servidor.
    let leido = Date.now();
    let conectado = !real;
    let cayo = false;
    let primera = true;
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
    const alLlegarMensaje = () => {
      alMensajeRef.current();
      avisar("conversacion");
    };
    const ponerse = (porque: Parameters<typeof tocaLeer>[0]) => {
      if (!tocaLeer(porque, { ahora: Date.now(), leido, visible: document.visibilityState === "visible", conectado })) return;
      leido = Date.now();
      alMensajeRef.current();
      TODO.forEach(avisar);
    };
    const alVolver = () => ponerse("volvio");
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("focus", alVolver);
    window.addEventListener("online", alVolver);
    const reloj = window.setInterval(() => ponerse("reloj"), 5000);
    const soltar = () => {
      clearTimeout(timer);
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("focus", alVolver);
      window.removeEventListener("online", alVolver);
    };
    if (!real) {
      window.addEventListener("prueba:cambio", alLlegarMensaje);
      return () => {
        soltar();
        window.removeEventListener("prueba:cambio", alLlegarMensaje);
      };
    }
    const supabase = crearClienteNavegador();
    const canal = supabase
      .channel(`mi-dia-${yo}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `owner_id=eq.${yo}` }, () => avisar("fichas"))
      .on("postgres_changes", { event: "*", schema: "public", table: "comments" }, alLlegarMensaje)
      // Lo que pasa en mis grupos: alguien entra, sale, o les cambia el nombre.
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "group_events" }, alLlegarMensaje)
      .on("postgres_changes", { event: "*", schema: "public", table: "nudges" }, alLlegarMensaje)
      // Fase 5: mis avisos. También le dicen al remitente que algo que envió cambió de columna.
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${yo}` }, () =>
        avisar("avisos"),
      )
      .subscribe((estado) => {
        conectado = estado === "SUBSCRIBED";
        if (!conectado) cayo = true;
        else if (cayo) {
          cayo = false;
          ponerse("revivio");
        } else if (primera) alMensajeRef.current(); // lo que llegó mientras se abría la conexión
        if (conectado) primera = false;
      });
    return () => {
      soltar();
      void supabase.removeChannel(canal);
    };
  }, [real, yo]);
}
