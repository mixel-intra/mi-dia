"use client";

// Una columna del tablero: punto de color, nombre, conteo, «+» (menos en Recibidos), el campo
// de crear rápido y la lista. Mientras se arrastra, el hueco se pinta aquí.

import { Fragment, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import type { Columna as DatosColumna, Etiqueta, Ficha } from "@/lib/tablero/tipos";
import { FichaTarjeta } from "./FichaTarjeta";
import { IconoMas } from "./iconos";
import type { EstadoArrastre } from "./useArrastre";
import { movimientoReducido } from "./useFlip";

interface Props {
  col: DatosColumna;
  fichas: Ficha[];
  etiquetas: Map<string, Etiqueta>;
  hoy: string;
  arrastre: EstadoArrastre | null;
  compositor: ReactNode;
  alAgregar: () => void;
  alAbrir: (id: string) => void;
  alPalomear: (id: string, origen: { x: number; y: number }) => void;
  alTecla: (e: KeyboardEvent<HTMLElement>, id: string) => void;
}

export function Columna({ col, fichas, etiquetas, hoy, arrastre, compositor, alAgregar, alAbrir, alPalomear, alTecla }: Props) {
  const conteo = useRef<HTMLSpanElement>(null);
  const anterior = useRef<number | null>(null);
  const n = fichas.length;

  // El conteo brinca cuando cambia (no al cargar).
  useLayoutEffect(() => {
    const el = conteo.current;
    if (anterior.current !== null && anterior.current !== n && el && !movimientoReducido()) {
      el.classList.remove("bump");
      void el.offsetWidth;
      el.classList.add("bump");
    }
    anterior.current = n;
  }, [n]);

  const aqui = arrastre && arrastre.col === col.id ? arrastre : null;
  const hueco = aqui ? <div className="placeholder" style={{ height: aqui.alto }} aria-hidden="true" /> : null;
  const oculta = col.id === "inbox" && n === 0;
  const vacio = col.id === "done" ? "Lo que termines aparece aquí." : "Sin pendientes.";

  return (
    <section
      className={`column tone-${col.tono}${oculta ? " is-hidden" : ""}${aqui ? " is-target" : ""}`}
      id={`col-${col.id}`}
      data-col={col.id}
      aria-labelledby={`h-${col.id}`}
    >
      <header className="col-head">
        <span className="dot" />
        <h2 id={`h-${col.id}`}>{col.nombre}</h2>
        <span className="count" ref={conteo} aria-label={`${n} pendientes`}>
          {n}
        </span>
        {col.id === "inbox" ? null : (
          <button
            className="col-add"
            type="button"
            data-add={col.id}
            aria-label={`Nuevo pendiente en ${col.nombre}`}
            title="Nuevo pendiente"
            onClick={alAgregar}
          >
            <IconoMas />
          </button>
        )}
      </header>
      <div className="col-slot">{compositor}</div>
      <div className="list" role="list">
        {n === 0 ? <p className="empty">{vacio}</p> : null}
        {fichas.map((f) => (
          <Fragment key={f.id}>
            {aqui && aqui.antesDe === f.id && f.id !== aqui.id ? hueco : null}
            <FichaTarjeta
              ficha={f}
              etiqueta={f.tagId ? etiquetas.get(f.tagId) : undefined}
              hoy={hoy}
              esOrigen={arrastre?.id === f.id}
              alAbrir={alAbrir}
              alPalomear={alPalomear}
              alTecla={alTecla}
            />
          </Fragment>
        ))}
        {aqui && aqui.antesDe === null ? hueco : null}
      </div>
    </section>
  );
}
