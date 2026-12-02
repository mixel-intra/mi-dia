"use client";

// Hoja de filtros (prototipo, #fsheet): «Filtros» y «Limpiar» arriba; en el teléfono también
// «Buscar»; los grupos con sus valores (varios por grupo); abajo «Ver N de M» o «Ver todo».

import { useEffect, useRef, type CSSProperties } from "react";
import { hayFiltros } from "@/lib/tablero/reglas";
import type { Filtros } from "@/lib/tablero/tipos";
import { alternarFiltro, type GrupoFiltro } from "./gruposDeFiltro";
import { IconoBuscar } from "./iconos";

interface Props {
  filtros: Filtros;
  grupos: GrupoFiltro[];
  visibles: number;
  total: number;
  alCambiar: (f: Filtros) => void;
  alLimpiar: () => void;
  alCerrar: () => void;
}

export function HojaFiltros({ filtros, grupos, visibles, total, alCambiar, alLimpiar, alCerrar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const activo = hayFiltros(filtros);

  useEffect(() => {
    const d = dialogo.current;
    if (!d || d.open) return;
    d.showModal();
    d.scrollTop = 0;
    d.focus();
  }, []);

  return (
    <dialog
      ref={dialogo}
      className="hoja hoja-filtros"
      aria-labelledby="fsTitle"
      tabIndex={-1}
      onClose={alCerrar}
      onClick={(e) => {
        if (e.target === dialogo.current) dialogo.current.close();
      }}
    >
      <div className="sheet">
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-head">
          <h2 className="fs-title" id="fsTitle">
            Filtros
          </h2>
          <button className="text-btn" type="button" disabled={!activo} onClick={alLimpiar}>
            Limpiar
          </button>
        </div>
        <label className="f-search fs-search">
          <IconoBuscar />
          <input
            type="search"
            placeholder="Buscar"
            aria-label="Buscar pendientes"
            autoComplete="off"
            value={filtros.texto}
            onChange={(e) => alCambiar({ ...filtros, texto: e.target.value })}
          />
        </label>
        <div className="fs-groups">
          {grupos.map((g) => (
            <fieldset className="field" key={g.clave}>
              <legend>{g.titulo}</legend>
              <div className="chips">
                {g.opciones.map((o, i) => (
                  <label className="chip" key={o.valor}>
                    <input
                      type="checkbox"
                      name={g.clave}
                      id={`fs-${g.clave}-${i}`}
                      value={o.valor}
                      checked={(filtros[g.clave] as string[]).includes(o.valor)}
                      onChange={(e) => alCambiar(alternarFiltro(filtros, g.clave, o.valor, e.target.checked))}
                    />
                    <span style={o.color ? ({ "--tag": o.color } as CSSProperties) : undefined}>
                      {o.color ? <i /> : null}
                      {o.texto}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <button className="btn-wide" type="button" onClick={() => dialogo.current?.close()}>
          {activo ? `Ver ${visibles} de ${total}` : "Ver todo"}
        </button>
      </div>
    </dialog>
  );
}
