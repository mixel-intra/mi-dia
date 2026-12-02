"use client";

// El buscador grande (decisión 118): F o / lo abre al centro de la pantalla. Busca a la vez en
// mi tablero y en lo que envié. Flechas para moverse, Enter para abrir, Esc para cerrar.

import { useEffect, useMemo, useRef, useState } from "react";
import { buscarTodo, type ContextoBuscador, type Hallazgo } from "@/lib/tablero/buscador";
import type { Enviado } from "@/lib/tablero/delegar";
import type { Ficha } from "@/lib/tablero/tipos";
import { IconoBuscar, IconoEnviados, IconoPalomita } from "./iconos";

interface Props {
  fichas: readonly Ficha[];
  enviados: readonly Enviado[];
  contexto: ContextoBuscador;
  alElegir: (h: Hallazgo) => void;
  alCerrar: () => void;
}

export function Buscador({ fichas, enviados, contexto, alElegir, alCerrar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [texto, setTexto] = useState("");
  const [elegido, setElegido] = useState(0);
  const hallazgos = useMemo(() => buscarTodo(fichas, enviados, texto, contexto), [fichas, enviados, texto, contexto]);
  const activo = Math.min(elegido, Math.max(hallazgos.length - 1, 0));

  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
  }, []);

  const elegir = (h: Hallazgo | undefined) => {
    if (!h) return;
    dialogo.current?.close();
    alElegir(h);
  };

  return (
    <dialog
      ref={dialogo}
      className="spot"
      aria-label="Buscar"
      onClose={alCerrar}
      onClick={(e) => {
        if (e.target === dialogo.current) dialogo.current?.close();
      }}
    >
      <div className="spot-box">
        <label className="spot-campo">
          <IconoBuscar />
          <input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            role="combobox"
            aria-expanded={hallazgos.length > 0}
            aria-controls="spotLista"
            aria-activedescendant={hallazgos.length ? `spot-${activo}` : undefined}
            aria-label="Buscar en tu tablero y en lo que enviaste"
            placeholder="Buscar"
            autoComplete="off"
            autoFocus
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              setElegido(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                if (!hallazgos.length) return;
                const paso = e.key === "ArrowDown" ? 1 : -1;
                setElegido((activo + paso + hallazgos.length) % hallazgos.length);
              } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                elegir(hallazgos[activo]);
              }
            }}
          />
        </label>
        {hallazgos.length ? (
          <ul className="spot-lista" id="spotLista" role="listbox" aria-label="Resultados">
            {hallazgos.map((h, i) => (
              <li
                key={`${h.tipo}-${h.id}`}
                id={`spot-${i}`}
                role="option"
                aria-selected={i === activo}
                className={`spot-item${i === activo ? " on" : ""}${h.hecho ? " is-done" : ""}`}
                onPointerMove={() => setElegido(i)}
                onClick={() => elegir(h)}
              >
                <span className="spot-ico">{h.tipo === "enviado" ? <IconoEnviados /> : h.hecho ? <IconoPalomita /> : <i />}</span>
                <span className="spot-txt">
                  <b>{h.titulo}</b>
                  <small>{h.detalle}</small>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="spot-vacio">{texto.trim() ? "Nada con esa búsqueda." : "Busca en tu tablero y en lo que enviaste."}</p>
        )}
        <p className="spot-pie" aria-hidden="true">
          Flechas para moverte · Enter abre · Esc cierra
        </p>
      </div>
    </dialog>
  );
}
