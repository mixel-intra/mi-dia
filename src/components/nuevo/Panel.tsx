"use client";

// El panel de la derecha: entra y sale de lado, sin tapar el tablero. En teléfono es la pantalla.

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { movimientoReducido } from "../tablero/useFlip";
import { Icono } from "./iconos";

const CURVA = "cubic-bezier(.32,.72,0,1)";

/** Lo que usa el encabezado: cerrar con su salida y verlo en grande. */
const DelPanel = createContext({ cerrar: () => {}, grande: false, alGrande: () => {} });

/** `de`: lo que enseña. Si cambia mientras se va, el panel se queda con lo nuevo. */
export function Panel({ nombre, de, alCerrar, children }: { nombre: string; de: unknown; alCerrar: () => void; children: ReactNode }) {
  const caja = useRef<HTMLElement>(null);
  const yendo = useRef<Animation | true | null>(null);
  const [grande, setGrande] = useState(false);
  const fin = useRef(alCerrar);
  useEffect(() => {
    fin.current = alCerrar;
  });

  const cerrar = useCallback(() => {
    const el = caja.current;
    if (yendo.current || !el) return;
    yendo.current = true;
    // Lo que se estaba escribiendo se guarda antes de irse.
    if (document.activeElement instanceof HTMLElement && el.contains(document.activeElement)) document.activeElement.blur();
    if (movimientoReducido()) return fin.current();
    const an = el.animate([{ transform: "none" }, { transform: "translateX(102%)" }], { duration: 260, easing: "cubic-bezier(.4,0,.8,.5)", fill: "forwards" });
    yendo.current = an;
    an.onfinish = () => fin.current();
  }, []);

  useEffect(() => {
    const an = yendo.current;
    if (!an) return;
    yendo.current = null;
    if (an !== true) {
      an.onfinish = null;
      an.cancel();
    }
  }, [de]);

  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    if (!movimientoReducido()) el.animate([{ transform: "translateX(102%)" }, { transform: "none" }], { duration: 460, easing: CURVA });
    const tecla = (e: KeyboardEvent) => {
      // Primero se cierra lo que esté encima: un menú, un diálogo o el panel de chats.
      if (e.key !== "Escape" || document.querySelector(".n-pop, dialog[open], .chats-panel, html.dragging")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      cerrar();
    };
    window.addEventListener("keydown", tecla, true);
    return () => window.removeEventListener("keydown", tecla, true);
  }, [cerrar]);

  return (
    <aside className={`n-panel${grande ? " grande" : ""}`} ref={caja} tabIndex={-1} aria-label={nombre}>
      <DelPanel.Provider value={{ cerrar, grande, alGrande: () => setGrande(!grande) }}>{children}</DelPanel.Provider>
    </aside>
  );
}

export function CabezaPanel({ titulo, callado, children }: { titulo: string; callado?: boolean; children?: ReactNode }) {
  const { cerrar, grande, alGrande } = useContext(DelPanel);
  return (
    <div className="n-ph">
      <h2 className={callado ? "q" : undefined}>{titulo}</h2>
      {children}
      {callado ? (
        <button type="button" className="n-x n-gran" aria-label={grande ? "Hacer chico" : "Ver en grande"} title={grande ? "Hacer chico" : "Ver en grande"} onClick={alGrande}>
          <Icono i={grande ? "chico" : "grande"} />
        </button>
      ) : null}
      <button type="button" className="n-x" aria-label="Cerrar" onClick={cerrar}>
        <Icono i="x" />
      </button>
    </div>
  );
}

export function Acordeon({ nombre, resumen = "", abierto = false, children }: { nombre: string; resumen?: string; abierto?: boolean; children: ReactNode }) {
  const [si, setSi] = useState(abierto);
  const id = useId();
  return (
    <div className="n-ac">
      <button type="button" aria-expanded={si} aria-controls={id} onClick={() => setSi(!si)}>
        {nombre}
        <small>{si && abierto ? "" : resumen}</small>
        <Icono i="abajo" />
      </button>
      <div className={`n-ple${si ? " si" : ""}`} id={id}>
        <div>{children}</div>
      </div>
    </div>
  );
}
