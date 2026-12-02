"use client";

// Barra de filtros (docs/02, sección 14; docs/03, mapa de la pantalla): «Buscar», un botón
// «Filtros» y cada valor elegido como pastilla que se quita con un toque. Con algo filtrado:
// cuántas fichas quedan y «Limpiar». En el teléfono solo aparece mientras hay algo filtrado.

import { hayFiltros, valoresElegidos } from "@/lib/tablero/reglas";
import type { Filtros } from "@/lib/tablero/tipos";
import { alternarFiltro, textoDePastilla, type GrupoFiltro } from "./gruposDeFiltro";
import { IconoBuscar, IconoFiltros, IconoQuitar } from "./iconos";

interface Props {
  filtros: Filtros;
  grupos: GrupoFiltro[];
  visibles: number;
  total: number;
  alCambiar: (f: Filtros) => void;
  alLimpiar: () => void;
  alAbrir: () => void;
}

export function BarraFiltros({ filtros, grupos, visibles, total, alCambiar, alLimpiar, alAbrir }: Props) {
  const activo = hayFiltros(filtros);
  const n = valoresElegidos(filtros);
  const texto = filtros.texto.trim();

  return (
    <div className={`filters${activo ? " active" : ""}`} role="search" aria-label="Filtros">
      <label className="f-search glass">
        <IconoBuscar />
        <input
          type="search"
          placeholder="Buscar"
          aria-label="Buscar pendientes"
          autoComplete="off"
          value={filtros.texto}
          onChange={(e) => alCambiar({ ...filtros, texto: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Escape" && filtros.texto) {
              e.preventDefault();
              alCambiar({ ...filtros, texto: "" });
            }
          }}
        />
      </label>
      <button className="f-btn glass" type="button" aria-haspopup="dialog" onClick={alAbrir}>
        <IconoFiltros />
        <span>Filtros</span>
        {n ? <span className="n">{n}</span> : null}
      </button>
      {texto ? (
        <button
          className="pill pill-q"
          type="button"
          aria-label={`Quitar filtro: “${texto}”`}
          onClick={() => alCambiar({ ...filtros, texto: "" })}
        >
          <span>“{texto}”</span>
          <span className="x">
            <IconoQuitar />
          </span>
        </button>
      ) : null}
      {grupos.flatMap((g) =>
        (filtros[g.clave] as string[]).map((valor) => {
          const etiqueta = textoDePastilla(g, valor);
          return (
            <button
              key={`${g.clave}-${valor}`}
              className="pill"
              type="button"
              aria-label={`Quitar filtro: ${etiqueta}`}
              onClick={() => alCambiar(alternarFiltro(filtros, g.clave, valor, false))}
            >
              <span>{etiqueta}</span>
              <span className="x">
                <IconoQuitar />
              </span>
            </button>
          );
        }),
      )}
      {activo ? (
        <>
          <span className="f-count" aria-live="polite">
            {visibles} de {total}
          </span>
          <button className="f-clear" type="button" onClick={alLimpiar}>
            Limpiar
          </button>
        </>
      ) : null}
    </div>
  );
}
