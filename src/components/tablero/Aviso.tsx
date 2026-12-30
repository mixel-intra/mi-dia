"use client";

// Aviso inferior (docs/03, «Estados vacíos y avisos»): sube con fundido y se va a los 5 s.
// Puede traer un botón, casi siempre «Deshacer».

export interface DatosAviso {
  /** Cambia con cada aviso, para reiniciar el tiempo. */
  n: number;
  texto: string;
  boton?: { etiqueta: string; alHacer: () => void };
  /** Va antes del otro. */
  abrir?: () => void;
}

export function Aviso({ aviso, visible, alOcultar }: { aviso: DatosAviso | null; visible: boolean; alOcultar: () => void }) {
  return (
    <div className={`toast${visible ? " show" : ""}`} role="status" aria-live="polite">
      {aviso ? (
        <>
          <span>{aviso.texto}</span>
          {aviso.abrir ? (
            <button
              type="button"
              onClick={() => {
                alOcultar();
                aviso.abrir?.();
              }}
            >
              Abrir
            </button>
          ) : null}
          {aviso.boton ? (
            <button
              type="button"
              onClick={() => {
                alOcultar();
                aviso.boton?.alHacer();
              }}
            >
              {aviso.boton.etiqueta}
            </button>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
