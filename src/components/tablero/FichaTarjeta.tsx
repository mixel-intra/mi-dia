"use client";

// La ficha en el tablero (docs/03, «La ficha en el tablero»): palomita, título y la fila de
// datos. En esta fase: etiqueta, fecha y prioridad alta. Estatus y avance llegan en la Fase 3;
// remitente, «Urge» y mensajes en la Fase 4; la marca «Hoy» del plan en la Fase 6.

import { memo, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { vencimiento } from "@/lib/tiempo/tiempo";
import { columna, type Etiqueta, type Ficha } from "@/lib/tablero/tipos";
import { IconoBandera, IconoCalendario, IconoPalomita } from "./iconos";

interface Props {
  ficha: Ficha;
  etiqueta: Etiqueta | undefined;
  hoy: string;
  esOrigen: boolean;
  alAbrir: (id: string) => void;
  alPalomear: (id: string, origen: { x: number; y: number }) => void;
  alTecla: (e: KeyboardEvent<HTMLElement>, id: string) => void;
}

function FichaTarjetaSinMemo({ ficha, etiqueta, hoy, esOrigen, alAbrir, alPalomear, alTecla }: Props) {
  const hecha = ficha.col === "done";
  const vence = ficha.dueOn ? vencimiento(ficha.dueOn, hoy, hecha) : null;
  const alta = ficha.priority === "alta" && !hecha;
  const conDatos = Boolean(etiqueta || vence || alta);

  const palomear = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    alPalomear(ficha.id, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };

  return (
    <article
      className={`card${hecha ? " is-done" : ""}${esOrigen ? " is-source" : ""}`}
      role="listitem"
      tabIndex={0}
      data-id={ficha.id}
      style={etiqueta ? ({ "--tag": etiqueta.color } as CSSProperties) : undefined}
      aria-label={`${ficha.title}. ${columna(ficha.col).nombre}. Enter para abrir, Mayús más flechas para mover.`}
      onClick={() => alAbrir(ficha.id)}
      onKeyDown={(e) => alTecla(e, ficha.id)}
    >
      <button
        className="check"
        type="button"
        aria-label={hecha ? "Regresar a pendiente" : "Marcar como hecho"}
        aria-pressed={hecha}
        onClick={palomear}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <span className="ring">
          <IconoPalomita />
        </span>
      </button>
      <div className="card-body">
        <div className="title">{ficha.title}</div>
        {conDatos ? (
          <div className="meta">
            {etiqueta ? (
              <span className="tag">
                <i />
                {etiqueta.name}
              </span>
            ) : null}
            {vence ? (
              <span className={`due${vence.vencida ? " is-late" : ""}${vence.esHoy ? " is-today" : ""}`}>
                <IconoCalendario />
                {vence.texto}
              </span>
            ) : null}
            {alta ? (
              <span className="prio">
                <IconoBandera />
                Alta
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

export const FichaTarjeta = memo(FichaTarjetaSinMemo);
