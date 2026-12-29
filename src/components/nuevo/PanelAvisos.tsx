"use client";

// Lo que pasó mientras no veías: nuevo arriba, lo ya visto abajo. Cada aviso lleva a su lugar.

import { quienFue, segundaLinea, senalDe, tituloAviso, type Aviso } from "@/lib/tablero/avisos";
import { CabezaPanel } from "./Panel";
import { Cara, Icono } from "./iconos";

interface Props {
  nuevos: Aviso[];
  leidos: Aviso[];
  nombre: (id: string) => string;
  cuando: (at: string) => string;
  alElegir: (a: Aviso) => void;
  alMarcarTodo: () => void;
}

export function PanelAvisos({ nuevos, leidos, nombre, cuando, alElegir, alMarcarTodo }: Props) {
  const fila = (a: Aviso, nuevo: boolean) => {
    const { icono, color } = senalDe(a);
    return (
      <button type="button" className="n-aviso" key={a.id} onClick={() => alElegir(a)}>
        <span className="n-aviso-de">
          {/* La foto y el tono van por el nombre completo. */}
          <Cara nombre={nombre(a.actor) || quienFue(a, nombre)} />
          <i className={`n-ic ${color}`}>
            <Icono i={icono} />
          </i>
        </span>
        <span>
          <b>{a.tipo === "nudge" ? `${quienFue(a, nombre)} te avisó que urge` : tituloAviso(a, nombre)}</b>
          <span>{segundaLinea(a)}</span>
          <small>{cuando(a.at)}</small>
        </span>
        {nuevo ? <i className={`n-punto${a.tipo === "nudge" ? " r" : ""}`} /> : null}
      </button>
    );
  };
  return (
    <>
      <CabezaPanel titulo="Avisos">
        {nuevos.length ? (
          <button type="button" className="n-texto" onClick={alMarcarTodo}>
            Marcar todo visto
          </button>
        ) : null}
      </CabezaPanel>
      <div className="n-sc n-avisos">
        {nuevos.map((a) => fila(a, true))}
        {nuevos.length && leidos.length ? <h3>Ya vistos</h3> : null}
        {leidos.map((a) => fila(a, false))}
        {nuevos.length || leidos.length ? null : <p className="n-nada">Nada nuevo</p>}
      </div>
    </>
  );
}
