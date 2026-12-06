"use client";

// Teléfono (paquete 2, punto 5): el título grande es la columna en la que estás, con su
// contador y una flechita. Al tocarlo sale la lista de columnas y Enviados; debajo, cinco
// puntitos dicen que hay más a los lados. En escritorio no se pinta (CSS).

import { useEffect, useRef, useState } from "react";
import type { Columna, ColumnaId } from "@/lib/tablero/tipos";
import { IconoCaja } from "./iconos";

interface Props {
  columnas: readonly (Columna & { n: number })[];
  actual: ColumnaId | null;
  /** «1/16» y si hay novedades (punto azul). */
  enviados: { texto: string; novedades: boolean };
  alIr: (col: ColumnaId) => void;
  alEnviados: () => void;
  /** «Archivar lo hecho»: solo se ofrece con Hecho a la vista (decisión 180). */
  alArchivar: () => void;
}

export function TituloColumna({ columnas, actual, enviados, alIr, alEnviados, alArchivar }: Props) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const aqui = columnas.find((c) => c.id === actual) ?? columnas[0];

  useEffect(() => {
    if (!abierto) return;
    const alTocarFuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAbierto(false);
      boton.current?.focus();
    };
    document.addEventListener("pointerdown", alTocarFuera);
    document.addEventListener("keydown", alTeclear);
    return () => {
      document.removeEventListener("pointerdown", alTocarFuera);
      document.removeEventListener("keydown", alTeclear);
    };
  }, [abierto]);

  if (!aqui) return null;

  return (
    <div className="colsw" ref={caja}>
      <button
        ref={boton}
        className="col-switch"
        type="button"
        aria-haspopup="true"
        aria-expanded={abierto}
        title="Cambiar de columna"
        onClick={() => setAbierto((a) => !a)}
      >
        <span>{aqui.nombre}</span>
        <span className="n">{aqui.n}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2.6 4.4L6 7.8l3.4-3.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {aqui.id === "done" ? (
        <button className="col-arch-t" type="button" aria-label="Archivar lo hecho" title="Archivar lo hecho" onClick={alArchivar}>
          <IconoCaja />
        </button>
      ) : null}
      {abierto ? (
        <div className="menu glass col-menu">
          {columnas.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`tone-${c.tono}${c.id === aqui.id ? " is-cur" : ""}`}
              aria-current={c.id === aqui.id ? "true" : undefined}
              onClick={() => {
                setAbierto(false);
                alIr(c.id);
              }}
            >
              <i className="dot" aria-hidden="true" />
              <span>{c.nombre}</span>
              <span className="n">{c.n}</span>
            </button>
          ))}
          <hr />
          <button
            type="button"
            onClick={() => {
              setAbierto(false);
              alEnviados();
            }}
          >
            <i className="dot none" aria-hidden="true" />
            <span>Enviados</span>
            <span className="n">{enviados.texto}</span>
            {enviados.novedades ? <i className="news" aria-hidden="true" /> : null}
          </button>
        </div>
      ) : null}
      <div className="col-dots" aria-hidden="true">
        {columnas.map((c) => (
          <i key={c.id} className={c.id === aqui.id ? `on tone-${c.tono}` : undefined} />
        ))}
      </div>
    </div>
  );
}
