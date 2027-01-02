"use client";

// El menú del diseño nuevo: nace de su botón, se cierra al elegir, con Esc o al tocar fuera.

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { movimientoReducido } from "../tablero/useFlip";
import { Icono } from "./iconos";

export interface Opcion {
  texto: string;
  /** En chico, abajo. */
  nota?: string;
  icono?: ReactNode;
  puesta?: boolean;
  mal?: boolean;
  /** Empieza otro grupo: lleva una raya arriba. */
  aparte?: boolean;
  alElegir: () => void;
}

interface Props {
  ancla: HTMLElement;
  nombre: string;
  opciones: Opcion[];
  /** Arriba y abajo de las opciones. */
  cabeza?: ReactNode;
  pie?: ReactNode;
  ancho?: boolean;
  /** Lleva las reacciones: toma su ancho. */
  caras?: boolean;
  clase?: string;
  alCerrar: () => void;
}

export function Menu({ ancla, nombre, opciones, cabeza, pie, ancho, caras, clase = "", alCerrar }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const cerrar = useRef(alCerrar);
  useEffect(() => {
    cerrar.current = alCerrar;
  });

  useLayoutEffect(() => {
    const p = caja.current;
    if (!p) return;
    const r = ancla.getBoundingClientRect();
    const w = p.offsetWidth;
    const h = p.offsetHeight;
    const lado = ancla.closest(".n-riel") !== null && window.innerWidth > 700;
    const arriba = r.bottom + h + 12 > window.innerHeight;
    const x = lado ? r.right + 10 : Math.min(Math.max(10, r.right > window.innerWidth - w - 20 ? r.right - w : r.left), window.innerWidth - w - 10);
    const y = lado ? Math.max(10, r.bottom - h) : arriba ? Math.max(10, r.top - h - 6) : r.bottom + 6;
    p.style.left = `${x}px`;
    // Si nace hacia arriba, crece hacia arriba: lo que se despliega adentro no se sale de la pantalla.
    if (lado || arriba) p.style.bottom = `${Math.max(10, window.innerHeight - y - h)}px`;
    else p.style.top = `${y}px`;
    p.style.setProperty("--o", `${Math.min(w, Math.max(0, r.left + r.width / 2 - x))}px ${lado || arriba ? "100%" : "0"}`);
    if (!movimientoReducido())
      p.animate([{ opacity: 0, transform: "scale(.9)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.32,.72,0,1)" });
    (p.querySelector<HTMLElement>('[aria-checked="true"]') ?? p.querySelector<HTMLElement>("button"))?.focus({ preventScroll: true });
    // Solo al nacer: el menú no persigue a su botón.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    ancla.setAttribute("aria-expanded", "true");
    const fuera = (e: PointerEvent) => {
      const en = e.target as Node;
      if (caja.current?.contains(en) || ancla.contains(en)) return;
      cerrar.current();
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        cerrar.current();
        ancla.focus({ preventScroll: true });
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      const l = [...(caja.current?.querySelectorAll<HTMLElement>("[role^=menuitem]") ?? [])];
      if (!l.length) return;
      e.preventDefault();
      const i = l.indexOf(document.activeElement as HTMLElement);
      l[(i + (e.key === "ArrowDown" ? 1 : -1) + l.length) % l.length].focus();
    };
    // El teclado de Android también cambia el tamaño: si se está buscando aquí, no se cierra.
    const mover = () => {
      if (!(document.activeElement instanceof HTMLInputElement && caja.current?.contains(document.activeElement))) cerrar.current();
    };
    document.addEventListener("pointerdown", fuera, true);
    window.addEventListener("keydown", tecla, true);
    window.addEventListener("resize", mover);
    return () => {
      ancla.setAttribute("aria-expanded", "false");
      document.removeEventListener("pointerdown", fuera, true);
      window.removeEventListener("keydown", tecla, true);
      window.removeEventListener("resize", mover);
    };
  }, [ancla]);

  // Dentro de un diálogo modal, el menú tiene que vivir en él: lo de afuera no recibe clics.
  return createPortal(
    <div ref={caja} className={`n-pop${ancho ? " an" : ""}${caras ? " caras" : ""}${clase ? ` ${clase}` : ""}`}>
      {cabeza}
      <div role="menu" aria-label={nombre}>
        {opciones.map((o, i) => (
          <button
            key={i}
            type="button"
            role={o.puesta === undefined ? "menuitem" : "menuitemradio"}
            aria-checked={o.puesta}
            className={o.mal ? "mal" : o.aparte ? "aparte" : undefined}
            onClick={() => {
              cerrar.current();
              if (ancla.isConnected) ancla.focus({ preventScroll: true });
              o.alElegir();
            }}
          >
            {o.icono}
            <span>
              {o.texto}
              {o.nota ? <small>{o.nota}</small> : null}
            </span>
            {o.puesta ? <Icono i="ok" className="n-pop-ok" /> : null}
          </button>
        ))}
      </div>
      {pie}
    </div>,
    ancla.closest("dialog") ?? document.body,
  );
}
