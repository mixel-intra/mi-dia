"use client";

// Una columna del tablero: punto de color, nombre, conteo, «+» (menos en Recibidos), el campo
// de crear rápido y la lista. Mientras se arrastra, el hueco se pinta aquí.
// Con filtros, la lista trae solo lo que pasa y el conteo dice «2/5».

import { Fragment, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import type { Conversacion } from "@/lib/tablero/delegar";
import type { Columna as DatosColumna, Etiqueta, Ficha } from "@/lib/tablero/tipos";
import { FichaTarjeta } from "./FichaTarjeta";
import { IconoCaja, IconoMas } from "./iconos";
import type { EstadoArrastre } from "./useArrastre";
import { movimientoReducido } from "./useFlip";

interface Props {
  col: DatosColumna;
  /** Las que se ven (con filtros, solo las que pasan). */
  fichas: Ficha[];
  /** Cuántas hay en la columna, filtradas o no. */
  total: number;
  filtrando: boolean;
  etiquetas: Map<string, Etiqueta>;
  nombre: (id: string) => string;
  /** Mensajes y toques de las fichas recibidas (Fase 4). */
  conversaciones: Record<string, Conversacion>;
  /** Las fichas del plan de hoy (Fase 6). */
  enPlan?: ReadonlySet<string>;
  hoy: string;
  textoEspera?: string;
  arrastre: EstadoArrastre | null;
  compositor: ReactNode;
  /** Solo en Hecho: la caja que archiva lo hecho (paquete 1, punto 13). */
  alArchivar?: () => void;
  alAgregar: () => void;
  alAbrir: (id: string) => void;
  alPalomear: (id: string, origen: { x: number; y: number }) => void;
  alPedirOk: (id: string) => void;
  alAvanzar: (id: string, valor: number, origen: { x: number; y: number }) => void;
  alTecla: (e: KeyboardEvent<HTMLElement>, id: string) => void;
}

export function Columna({
  col,
  fichas,
  total,
  filtrando,
  etiquetas,
  nombre,
  conversaciones,
  enPlan,
  hoy,
  textoEspera,
  arrastre,
  compositor,
  alArchivar,
  alAgregar,
  alAbrir,
  alPalomear,
  alPedirOk,
  alAvanzar,
  alTecla,
}: Props) {
  const conteo = useRef<HTMLSpanElement>(null);
  const anterior = useRef<string | null>(null);
  const n = fichas.length;
  const texto = filtrando ? `${n}/${total}` : String(total);

  // El conteo brinca cuando cambia (no al cargar).
  useLayoutEffect(() => {
    const el = conteo.current;
    if (anterior.current !== null && anterior.current !== texto && el && !movimientoReducido()) {
      el.classList.remove("bump");
      void el.offsetWidth;
      el.classList.add("bump");
    }
    anterior.current = texto;
  }, [texto]);

  const aqui = arrastre && arrastre.col === col.id ? arrastre : null;
  const hueco = aqui ? <div className="placeholder" style={{ height: aqui.alto }} aria-hidden="true" /> : null;
  const oculta = col.id === "inbox" && total === 0;
  const vacio =
    filtrando && total ? "Nada con este filtro." : col.id === "done" ? "Lo que termines aparece aquí." : "Sin pendientes.";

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
        <span
          className="count"
          ref={conteo}
          aria-label={filtrando ? `${n} de ${total} con este filtro` : `${total} pendientes`}
        >
          {texto}
        </span>
        {alArchivar ? (
          <button className="col-add col-arch" type="button" aria-label="Archivar lo hecho" title="Archivar lo hecho" onClick={alArchivar}>
            <IconoCaja />
          </button>
        ) : null}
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
              remitente={f.sentBy ? nombre(f.sentBy) : ""}
              conversacion={f.sentBy ? conversaciones[f.id] : undefined}
              urgeNombre={f.sentBy && conversaciones[f.id]?.urgePor ? nombre(conversaciones[f.id].urgePor!) : undefined}
              hoy={hoy}
              esOrigen={arrastre?.id === f.id}
              enPlan={enPlan?.has(f.id) ?? false}
              textoEspera={textoEspera}
              alAbrir={alAbrir}
              alPalomear={alPalomear}
              alPedirOk={alPedirOk}
              alAvanzar={alAvanzar}
              alTecla={alTecla}
            />
          </Fragment>
        ))}
        {aqui && aqui.antesDe === null ? hueco : null}
      </div>
    </section>
  );
}
