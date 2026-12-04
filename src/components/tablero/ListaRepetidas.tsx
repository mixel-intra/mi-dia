"use client";

// «Tareas que se repiten» (paquete 1, puntos 6 y 12): la lista de mis reglas, desde
// Configuración → Mi día. Cada una dice cada cuándo y cuándo toca; el basurero la deja de repetir.

import { useEffect, useRef, type ReactNode } from "react";
import { proximaDespues, textoRegla, type Repeticion } from "@/lib/tablero/repetir";
import { vencimiento } from "@/lib/tiempo/tiempo";
import { IconoBasurero } from "./iconos";

interface Props {
  repeticiones: Repeticion[];
  hoy: string;
  alQuitar: (id: string) => void;
  alCerrar: () => void;
  /** El aviso inferior: un diálogo deja inerte la página, así que se pinta aquí dentro. */
  aviso?: ReactNode;
}

export function ListaRepetidas({ repeticiones, hoy, alQuitar, alCerrar, aviso }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogo.current;
    if (!d || d.open) return;
    d.showModal();
    d.focus();
  }, []);

  return (
    <dialog
      ref={dialogo}
      className="find gap"
      aria-labelledby="gapT"
      tabIndex={-1}
      onClose={alCerrar}
      onClick={(e) => {
        if (e.target === dialogo.current) dialogo.current.close();
      }}
    >
      <div className="gap-head">
        <b id="gapT">Tareas que se repiten</b>
        <span>Se crean solas en tu día cuando les toca</span>
      </div>
      <div className="find-list">
        {repeticiones.map((r) => {
          const proxima = proximaDespues(r, hoy);
          return (
            <div className="find-row rec" key={r.id}>
              <span className="find-t">{r.title}</span>
              <span className="find-m">
                {textoRegla(r)}
                {proxima ? ` · ${vencimiento(proxima, hoy).texto.toLowerCase()}` : ""}
              </span>
              <button type="button" className="icon-sm" aria-label={`Dejar de repetir ${r.title}`} title="Dejar de repetir" onClick={() => alQuitar(r.id)}>
                <IconoBasurero />
              </button>
            </div>
          );
        })}
        {!repeticiones.length ? <p className="find-empty">Nada se repite todavía. En una ficha, elige «Repetir».</p> : null}
      </div>
      {aviso}
    </dialog>
  );
}
