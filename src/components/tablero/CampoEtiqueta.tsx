"use client";

// «Mi etiqueta» en la ficha (paquete 1, punto 5): un campo de texto con sugerencias, no una
// lista desplegable. Al escribir salen las mías que coinciden; si no existe, «Crear «texto»».
// Enter elige. La lista abre hacia arriba. Una «×» la quita. Lo que quede escrito al cerrar la
// ficha también cuenta: eso lo resuelve la hoja con el texto.

import { MarcaEtiqueta } from "./MarcaEtiqueta";
import { useEffect, useRef, useState } from "react";
import { MAX_ETIQUETA } from "@/lib/tablero/etiquetas";
import { plegar } from "@/lib/tablero/reglas";
import type { Etiqueta } from "@/lib/tablero/tipos";
import { IconoMas } from "./iconos";

interface Props {
  /** Mis etiquetas. */
  etiquetas: Etiqueta[];
  /** Lo escrito en el campo (el nombre de la elegida, o lo que se va tecleando). */
  texto: string;
  alEscribir: (texto: string) => void;
  /** Crea una etiqueta mía con ese nombre y la regresa. */
  alCrear: (nombre: string) => Etiqueta;
}

type Opcion = { tipo: "etiqueta"; etiqueta: Etiqueta } | { tipo: "nueva"; nombre: string };

export function CampoEtiqueta({ etiquetas, texto, alEscribir, alCrear }: Props) {
  const campo = useRef<HTMLInputElement>(null);
  const cierre = useRef<number | undefined>(undefined);
  const [abierta, setAbierta] = useState(false);
  const [indice, setIndice] = useState(0);

  useEffect(() => () => window.clearTimeout(cierre.current), []);

  const q = texto.replace(/\s+/g, " ").trim();
  const buscado = plegar(q);
  const exacta = etiquetas.find((t) => plegar(t.name) === buscado);
  const opciones: Opcion[] = etiquetas
    .filter((t) => !buscado || plegar(t.name).includes(buscado))
    .map((etiqueta): Opcion => ({ tipo: "etiqueta", etiqueta }));
  if (q && !exacta) opciones.push({ tipo: "nueva", nombre: q });
  const activa = Math.min(indice, Math.max(0, opciones.length - 1));
  const visible = abierta && opciones.length > 0;

  const elegir = (o: Opcion | undefined) => {
    if (!o) return;
    alEscribir(o.tipo === "nueva" ? alCrear(o.nombre).name : o.etiqueta.name);
    setAbierta(false);
  };

  /** Enter sin lista: lo escrito queda como etiqueta (la que ya existe con ese nombre, o una nueva). */
  const confirmar = () => {
    if (q) alEscribir((exacta ?? alCrear(q)).name);
    setAbierta(false);
  };

  return (
    <div className="field tagbox">
      <label htmlFor="fTagIn">
        Mi etiqueta <small>solo tú la ves</small>
      </label>
      <div className="combo">
        {exacta?.icon ? (
          <MarcaEtiqueta color={exacta.color} icono={exacta.icon} />
        ) : (
          <i className={`combo-dot${exacta ? " on" : ""}`} style={exacta ? { background: exacta.color } : undefined} aria-hidden="true" />
        )}
        <input
          ref={campo}
          type="text"
          id="fTagIn"
          placeholder="Escribe o elige"
          maxLength={MAX_ETIQUETA}
          autoComplete="off"
          enterKeyHint="done"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={visible}
          aria-controls="fTagList"
          aria-activedescendant={visible ? `fTagOpt-${activa}` : undefined}
          value={texto}
          onFocus={() => {
            window.clearTimeout(cierre.current);
            setIndice(0);
            setAbierta(true);
          }}
          onChange={(e) => {
            alEscribir(e.target.value);
            setIndice(0);
            setAbierta(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              if (!visible) {
                setAbierta(true);
                return;
              }
              setIndice((activa + (e.key === "ArrowDown" ? 1 : opciones.length - 1)) % opciones.length);
            } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              // Enter elige la etiqueta: no guarda ni cierra la ficha.
              e.preventDefault();
              e.stopPropagation();
              if (visible) elegir(opciones[activa]);
              else confirmar();
            } else if (e.key === "Escape" && visible) {
              // Esc cierra primero la lista; la ficha sigue abierta.
              e.preventDefault();
              e.stopPropagation();
              setAbierta(false);
            }
          }}
          onBlur={() => {
            cierre.current = window.setTimeout(() => {
              if (document.activeElement !== campo.current) setAbierta(false);
            }, 160);
          }}
        />
        <button
          type="button"
          className="combo-x"
          aria-label="Quitar etiqueta"
          hidden={!texto}
          onClick={() => {
            alEscribir("");
            campo.current?.focus();
          }}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M2 2l6 6M8 2l-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <div
        className="combo-list glass"
        id="fTagList"
        role="listbox"
        aria-label="Mis etiquetas"
        hidden={!visible}
        // Que el campo no pierda el foco mientras eliges.
        onMouseDown={(e) => e.preventDefault()}
      >
        {opciones.map((o, i) =>
          o.tipo === "etiqueta" ? (
            <button
              type="button"
              className="combo-opt"
              role="option"
              id={`fTagOpt-${i}`}
              tabIndex={-1}
              aria-selected={i === activa}
              key={o.etiqueta.id}
              onClick={() => elegir(o)}
            >
              <MarcaEtiqueta color={o.etiqueta.color} icono={o.etiqueta.icon} />
              {o.etiqueta.name}
            </button>
          ) : (
            <button
              type="button"
              className="combo-opt new"
              role="option"
              id={`fTagOpt-${i}`}
              tabIndex={-1}
              aria-selected={i === activa}
              key="nueva"
              onClick={() => elegir(o)}
            >
              <span className="plus">
                <IconoMas />
              </span>
              Crear «{o.nombre}»
            </button>
          ),
        )}
      </div>
    </div>
  );
}
