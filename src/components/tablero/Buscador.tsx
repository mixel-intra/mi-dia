"use client";

// El buscador (paquete 1, punto 13): F o ⌘K abre una barra grande sobre la página que busca en mi
// tablero, en lo que envié y en el archivo. Esc limpia el texto y después cierra. Tocar algo del
// archivo lo regresa a Hecho. En modo archivo («Ver el archivo») solo enseña el archivo.

import { useEffect, useRef, useState } from "react";
import { buscar, rotuloBusqueda, textoSinResultados, type DondeBuscar, type ResultadoBusqueda } from "@/lib/tablero/configuracion";
import { columna } from "@/lib/tablero/tipos";
import { haceCuanto } from "@/lib/tiempo/tiempo";
import { IconoFiltros, IconoLupa } from "./iconos";

interface Props {
  modo: "todo" | "archivo";
  donde: DondeBuscar;
  hoy: string;
  alElegir: (r: ResultadoBusqueda) => void;
  alCerrar: () => void;
  /** Abre los filtros (prototipo limpio: buscar y filtrar entran por la misma lupa). */
  alFiltrar?: () => void;
}

const idDe = (r: ResultadoBusqueda) => (r.tipo === "enviada" ? r.enviado.id : r.ficha.id);

export function Buscador({ modo, donde, hoy, alElegir, alCerrar, alFiltrar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const [texto, setTexto] = useState("");
  const [elegido, setElegido] = useState(0);
  const resultados = buscar(texto, donde, modo);
  const actual = Math.min(elegido, Math.max(0, resultados.length - 1));
  const hayTexto = texto.trim() !== "";

  useEffect(() => {
    const d = dialogo.current;
    if (!d || d.open) return;
    d.showModal();
    d.querySelector("input")?.focus();
  }, []);

  useEffect(() => {
    lista.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [actual, texto]);

  const ir = (i: number) => {
    const r = resultados[i];
    if (!r) return;
    dialogo.current?.close();
    alElegir(r);
  };

  return (
    <dialog
      ref={dialogo}
      className="find"
      aria-label="Buscar un pendiente"
      tabIndex={-1}
      onClose={alCerrar}
      onCancel={(e) => {
        // Esc limpia el texto y después cierra.
        if (!texto) return;
        e.preventDefault();
        setTexto("");
        setElegido(0);
      }}
      onClick={(e) => {
        if (e.target === dialogo.current) dialogo.current.close();
      }}
    >
      <label className="find-top">
        <IconoLupa />
        <input
          type="search"
          value={texto}
          placeholder={modo === "archivo" ? "Buscar en el archivo" : "Buscar un pendiente"}
          aria-label="Buscar un pendiente"
          autoComplete="off"
          enterKeyHint="search"
          role="combobox"
          aria-controls="findList"
          aria-expanded="true"
          aria-activedescendant={resultados.length ? `find-${actual}` : undefined}
          onChange={(e) => {
            setTexto(e.target.value);
            setElegido(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              if (resultados.length) setElegido((actual + (e.key === "ArrowDown" ? 1 : resultados.length - 1)) % resultados.length);
            } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              ir(actual);
            } else if (e.key === "Escape" && texto) {
              // Algunos navegadores cierran el diálogo sin avisar al segundo Esc seguido.
              e.preventDefault();
              e.stopPropagation();
              setTexto("");
              setElegido(0);
            }
          }}
        />
        {alFiltrar ? (
          <button type="button" className="find-filtrar" aria-label="Filtros" title="Filtros" onClick={alFiltrar}>
            <IconoFiltros tam={16} />
          </button>
        ) : (
          <kbd>esc</kbd>
        )}
        {/* En teléfono no hay Esc: «Cancelar» cierra. */}
        <button type="button" className="text-btn find-cancel" onClick={() => dialogo.current?.close()}>
          Cancelar
        </button>
      </label>
      <div className="find-list" id="findList" role="listbox" aria-label="Resultados" ref={lista}>
        {!resultados.length ? <p className="find-empty">{textoSinResultados(texto, modo)}</p> : null}
        {resultados.map((r, i) => {
          const rotulo = rotuloBusqueda(r, hayTexto);
          const cabeza = i === 0 || rotulo !== rotuloBusqueda(resultados[i - 1], hayTexto) ? rotulo : null;
          const titulo = r.tipo === "enviada" ? r.enviado.title : r.ficha.title;
          const col = r.tipo === "enviada" ? r.enviado.col : r.ficha.col;
          const etiqueta = r.tipo === "mia" && r.ficha.tagId ? donde.etiqueta(r.ficha.tagId) : "";
          return (
            <div key={`${r.tipo}-${idDe(r)}`} role="presentation" style={{ display: "contents" }}>
              {cabeza ? <p className="find-h">{cabeza}</p> : null}
              <button type="button" className="find-row" role="option" id={`find-${i}`} aria-selected={i === actual} onClick={() => ir(i)}>
                <span className="find-t">{titulo}</span>
                {r.tipo === "archivo" ? (
                  <span className="find-m">
                    <span>{r.ficha.doneOn ? `Hecho ${haceCuanto(r.ficha.doneOn, hoy)}` : "Hecho"}</span>
                  </span>
                ) : (
                  <span className="find-m">
                    {r.tipo === "enviada" ? <span>Para {donde.persona(r.enviado.para).split(" ")[0]}</span> : etiqueta ? <span>{etiqueta}</span> : null}
                    <span className={`status tone-${columna(col).tono}`}>
                      <i />
                      {columna(col).corto}
                    </span>
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </dialog>
  );
}
