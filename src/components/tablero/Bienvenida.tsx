"use client";

// El home de bienvenida (paquete 2, punto 2): pantalla completa sobre la foto. Saluda, dice
// qué espera y da una sola entrada. Con ratón: el botón (Enter), «Solo ver el tablero» (Esc).
// Con el dedo: deslizar hacia arriba desde cualquier parte, como al desbloquear el teléfono.

import { useEffect, useRef } from "react";
import { alDeslizar, entraAlSoltar, NADA_PENDIENTE, type LineaDeBienvenida } from "@/lib/tablero/bienvenida";
import { movimientoReducido } from "./useFlip";

export type ComoEntrar = "planear" | "tablero" | "enviados";

interface Props {
  /** «Sábado 5 de diciembre». */
  fecha: string;
  /** «Buenos días, Eyder». Vacío mientras no se sabe la hora. */
  titulo: string;
  lineas: LineaDeBienvenida[];
  boton: { texto: string; planea: boolean };
  alEntrar: (como: ComoEntrar) => void;
  alCambiarFondo: () => void;
}

/** La capa suave de la foto: mientras el dedo sube se va viendo, en proporción. */
function capaSuave(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".vista .sc-soft");
}

export function Bienvenida({ fecha, titulo, lineas, boton, alEntrar, alCambiarFondo }: Props) {
  const caja = useRef<HTMLElement>(null);
  const saludo = useRef<HTMLDivElement>(null);
  const flecha = useRef<HTMLButtonElement>(null);
  const principal = useRef<HTMLButtonElement>(null);
  const saliendo = useRef(false);
  const alEntrarRef = useRef(alEntrar);
  useEffect(() => {
    alEntrarRef.current = alEntrar;
  });

  // El saludo entra subiendo.
  useEffect(() => {
    if (!titulo) return;
    const el = saludo.current;
    if (!el || movimientoReducido() || !el.animate) return;
    el.animate(
      [
        { opacity: 0, transform: "translateY(22px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 1100, easing: "cubic-bezier(.2,.8,.2,1)" },
    );
  }, [titulo]);

  /** El saludo se levanta y se va; después entra el tablero. `yaSubio`: un dedo ya lo llevó arriba. */
  const salir = (como: ComoEntrar, yaSubio = false) => {
    if (saliendo.current) return;
    saliendo.current = true;
    const el = saludo.current;
    if (yaSubio || movimientoReducido() || !el?.animate) {
      alEntrarRef.current(como);
      return;
    }
    const an = el.animate(
      [
        { opacity: 1, transform: "none" },
        { opacity: 0, transform: "translateY(-26px)" },
      ],
      { duration: 360, easing: "cubic-bezier(.4,0,.8,.4)", fill: "forwards" },
    );
    an.onfinish = an.oncancel = () => alEntrarRef.current(como);
  };
  const salirRef = useRef(salir);
  useEffect(() => {
    salirRef.current = salir;
  });

  // Esc: solo ver el tablero. Enter: el botón principal, sin tener que enfocarlo antes.
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !(e.target as HTMLElement).closest?.("button")) {
        e.preventDefault();
        principal.current?.click();
        return;
      }
      if (e.key !== "Escape") return;
      e.preventDefault();
      salirRef.current("tablero");
    };
    document.addEventListener("keydown", alTeclear);
    return () => document.removeEventListener("keydown", alTeclear);
  }, []);

  // Deslizar hacia arriba. Los eventos se ponen a mano porque `touchmove` tiene que poder
  // detener el desplazamiento de la página (React los registra como pasivos).
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    let gesto: { y: number; t: number; dy: number } | null = null;
    const pintar = (dy: number | null, conTransicion: boolean) => {
      const s = saludo.current;
      const suave = capaSuave();
      const f = flecha.current;
      if (s) s.style.transition = conTransicion ? "transform .35s var(--ease), opacity .35s" : dy === null ? "" : "none";
      if (suave) suave.style.transition = conTransicion ? "opacity .35s" : dy === null ? "" : "none";
      if (dy === null) {
        if (s) s.style.transform = s.style.opacity = "";
        if (suave) suave.style.opacity = "";
        if (f) f.style.opacity = "";
        return;
      }
      const p = alDeslizar(dy);
      if (s) {
        s.style.transform = `translateY(${p.sube}px)`;
        s.style.opacity = String(p.saludo);
      }
      if (suave) suave.style.opacity = String(p.suave);
      if (f) f.style.opacity = String(p.flecha);
    };
    const alTocar = (e: TouchEvent) => {
      if (saliendo.current || e.touches.length !== 1 || (e.target as HTMLElement).closest("button")) return;
      gesto = { y: e.touches[0].clientY, t: Date.now(), dy: 0 };
    };
    const alMover = (e: TouchEvent) => {
      if (!gesto) return;
      gesto.dy = Math.min(0, e.touches[0].clientY - gesto.y);
      pintar(gesto.dy, false);
      if (e.cancelable) e.preventDefault();
    };
    const alSoltar = () => {
      if (!gesto) return;
      const g = gesto;
      gesto = null;
      if (entraAlSoltar(g.dy, Date.now() - g.t)) {
        salirRef.current("tablero", true);
        return;
      }
      // No alcanzó: todo regresa en 0.35 s.
      pintar(null, true);
      window.setTimeout(() => {
        if (!gesto && !saliendo.current) pintar(null, false);
      }, 380);
    };
    el.addEventListener("touchstart", alTocar, { passive: true });
    el.addEventListener("touchmove", alMover, { passive: false });
    el.addEventListener("touchend", alSoltar);
    el.addEventListener("touchcancel", alSoltar);
    return () => {
      el.removeEventListener("touchstart", alTocar);
      el.removeEventListener("touchmove", alMover);
      el.removeEventListener("touchend", alSoltar);
      el.removeEventListener("touchcancel", alSoltar);
      // Al entrar, la capa suave vuelve a obedecer al CSS (el fundido de 1.1 s).
      const suave = capaSuave();
      if (suave) suave.style.opacity = suave.style.transition = "";
    };
  }, []);

  return (
    <section className="daystart" aria-label="Bienvenida" ref={caja}>
      <div className="dawn-hello" ref={saludo}>
        {titulo ? (
          <>
            <p className="dawn-date">{fecha}</p>
            <h1>{titulo}</h1>
            <div className="dawn-counts">
              {lineas.length ? (
                lineas.map((l) =>
                  l.abre ? (
                    <button type="button" key={l.texto} onClick={() => salir("enviados")}>
                      <b>{l.n}</b> {l.texto}
                    </button>
                  ) : (
                    <p key={l.texto}>
                      <b>{l.n}</b> {l.texto}
                    </p>
                  ),
                )
              ) : (
                <p>{NADA_PENDIENTE}</p>
              )}
            </div>
            <div className="dawn-cta">
              <button type="button" className="lq" ref={principal} onClick={() => salir(boton.planea ? "planear" : "tablero")}>
                {boton.texto}
              </button>
              {boton.planea ? (
                <button type="button" className="dawn-skip" onClick={() => salir("tablero")}>
                  Solo ver el tablero
                </button>
              ) : null}
            </div>
          </>
        ) : null}
      </div>
      <button className="dawn-swipe" type="button" aria-label="Desliza hacia arriba para abrir el tablero" ref={flecha} onClick={() => salir("tablero")}>
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <path d="M4 11l5-5 5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>Desliza hacia arriba</span>
      </button>
      <button className="vista-btn" type="button" aria-label="Cambiar el fondo" title="Cambiar el fondo" onClick={alCambiarFondo}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <rect x="1.8" y="2.8" width="12.4" height="10.4" rx="2.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M2.4 11l3.2-3 2.4 2.1 2.2-1.9 3.4 3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx="10.6" cy="6" r="1" fill="currentColor" />
        </svg>
      </button>
    </section>
  );
}
