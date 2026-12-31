"use client";

// El inicio: la foto limpia, el saludo y lo que espera. Se entra con el botón, Enter, Esc o
// deslizando hacia arriba; cada cuenta lleva directo a su lugar.

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { entraAlSoltar } from "@/lib/tablero/bienvenida";
import { cuentasDeInicio, type DestinoInicio } from "@/lib/tablero/nuevo";
import { movimientoReducido } from "../tablero/useFlip";
import { Detalles } from "./Escena";
import { Icono } from "./iconos";

interface Props {
  fecha: string;
  titulo: string;
  cuentas: { hoy: number; revisar: number; mensajes: number };
  fondo: string;
  anima: boolean;
  /** El 31 de diciembre, los monitos sobre el agua (docs/02, sección 56). */
  fin?: ReactNode;
  alEntrar: (a: DestinoInicio) => void;
}

const VELOZ = "cubic-bezier(.4,0,.7,.4)";

export function Inicio({ fecha, titulo, cuentas, fondo, anima, fin, alEntrar }: Props) {
  const caja = useRef<HTMLElement>(null);
  const yendo = useRef(false);
  const lista = cuentasDeInicio(cuentas);

  const entrar = (a: DestinoInicio) => {
    if (yendo.current) return;
    yendo.current = true;
    const el = caja.current;
    if (!el || movimientoReducido()) return alEntrar(a);
    const an = el.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(-34px)" }], { duration: 380, easing: VELOZ, fill: "forwards" });
    an.onfinish = an.oncancel = () => alEntrar(a);
  };
  const vigente = useRef(entrar);
  useEffect(() => {
    vigente.current = entrar;
  });

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      // El mismo Esc que trajo aquí no regresa al tablero.
      if (e.defaultPrevented || document.querySelector("dialog[open]")) return;
      if (e.key !== "Escape" && !(e.key === "Enter" && !(e.target as HTMLElement).closest?.("button"))) return;
      e.preventDefault();
      vigente.current("tablero");
    };
    document.addEventListener("keydown", alTeclear);
    return () => document.removeEventListener("keydown", alTeclear);
  }, []);

  // `touchmove` a mano: React lo registra pasivo y la página se desplazaría.
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    let g: { y: number; t: number; dy: number } | null = null;
    const empieza = (e: TouchEvent) => {
      if (!yendo.current && e.touches.length === 1) g = { y: e.touches[0].clientY, t: Date.now(), dy: 0 };
    };
    const mueve = (e: TouchEvent) => {
      if (!g) return;
      g.dy = Math.min(0, e.touches[0].clientY - g.y);
      el.style.transform = `translateY(${g.dy * 0.35}px)`;
      el.style.opacity = String(Math.max(0.25, 1 + g.dy / 420));
      if (e.cancelable && g.dy < -4) e.preventDefault();
    };
    const suelta = () => {
      if (!g) return;
      const { dy, t } = g;
      g = null;
      if (entraAlSoltar(dy, Date.now() - t)) return vigente.current("tablero");
      el.style.transform = el.style.opacity = "";
    };
    el.addEventListener("touchstart", empieza, { passive: true });
    el.addEventListener("touchmove", mueve, { passive: false });
    el.addEventListener("touchend", suelta);
    el.addEventListener("touchcancel", suelta);
    return () => {
      el.removeEventListener("touchstart", empieza);
      el.removeEventListener("touchmove", mueve);
      el.removeEventListener("touchend", suelta);
      el.removeEventListener("touchcancel", suelta);
    };
  }, []);

  const paso = (i: number) => ({ "--i": i }) as CSSProperties;
  return (
    <section className="n-inicio" aria-label="Inicio" ref={caja}>
      <div className="n-velo" aria-hidden="true" />
      {anima ? <Detalles fondo={fondo} /> : null}
      <div className="n-saludo">
        {titulo ? (
          <>
            <p style={paso(0)}>{fecha}</p>
            <h1 style={paso(1)}>{titulo}</h1>
            <div className="n-cuentas" style={paso(2)}>
              {lista.length ? (
                lista.map((c) => (
                  <button type="button" key={c.a} onClick={() => entrar(c.a)}>
                    <b>{c.n}</b> {c.texto}
                  </button>
                ))
              ) : (
                <p>Nada pendiente</p>
              )}
            </div>
          </>
        ) : null}
      </div>
      {titulo ? fin : null}
      <button type="button" className="n-abre" style={paso(3)} onClick={() => entrar("tablero")}>
        <Icono i="abajo" />
        <span className="n-raton">Ver mi día</span>
        <span className="n-dedo">Desliza hacia arriba</span>
      </button>
    </section>
  );
}
