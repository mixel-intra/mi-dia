"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { cieloA, type VariablesDelCielo } from "@/lib/cielo/cielo";
import { sinMovimiento } from "./movimiento";
import { useMinutos } from "./useMinutos";
import "./cielo.css";

// El cielo detrás del tablero (06, «El cielo»): escribe las variables de la hora en la raíz
// (design/tokens.css pinta el degradado y las cambia en 1.2 s), pone la paleta nocturna de
// 19:00 a 6:00 con `data-night`, y dibuja el cielo vivo: nubes, un pájaro de vez en cuando,
// estrellas y una estrella fugaz rara de noche.

const VARIABLES: (keyof VariablesDelCielo)[] = ["--sky-top", "--sky-mid", "--glow", "--sky-k"];
const ESTRELLAS = 20;

export function Cielo({ zona }: { zona: string }) {
  const minutos = useMinutos(zona);
  const estrellas = useRef<HTMLSpanElement>(null);
  const pajaro = useRef<SVGSVGElement>(null);
  const fugaz = useRef<HTMLElement>(null);

  // Antes de pintar, para que el cambio de paleta no se vea a destiempo.
  useLayoutEffect(() => {
    if (minutos == null) return;
    const { variables, noche } = cieloA(minutos);
    const raiz = document.documentElement;
    for (const v of VARIABLES) raiz.style.setProperty(v, variables[v]);
    raiz.toggleAttribute("data-night", noche);
    // La paleta va con la hora, no con el sistema: de día clara, de noche la nocturna.
    if (noche) raiz.removeAttribute("data-theme");
    else raiz.setAttribute("data-theme", "light");
  }, [minutos]);

  // Al salir del tablero el resto de la app vuelve a su cielo por defecto.
  useEffect(
    () => () => {
      const raiz = document.documentElement;
      for (const v of VARIABLES) raiz.style.removeProperty(v);
      raiz.removeAttribute("data-night");
      raiz.removeAttribute("data-theme");
    },
    [],
  );

  // Estrellas al azar: se crean en el navegador para no chocar con lo que pintó el servidor.
  useEffect(() => {
    const caja = estrellas.current;
    if (!caja) return;
    for (let i = 0; i < ESTRELLAS; i++) {
      const e = document.createElement("i");
      e.style.left = `${2 + Math.random() * 96}%`;
      e.style.top = `${2 + Math.random() * 46}%`;
      e.style.width = e.style.height = `${(1.4 + Math.random() * 1.3).toFixed(1)}px`;
      e.style.setProperty("--d", `${(5 + Math.random() * 7).toFixed(1)}s`);
      e.style.setProperty("--w", `${(Math.random() * 9).toFixed(1)}s`);
      caja.append(e);
    }
    return () => caja.replaceChildren();
  }, []);

  // Cada 35 a 90 s: de día cruza un pájaro; de noche, una estrella fugaz.
  // Nada con movimiento reducido, con la pestaña oculta o mientras se arrastra una ficha.
  useEffect(() => {
    let timer = 0;
    const unaVez = (el: Element) => {
      el.classList.remove("go");
      void el.getBoundingClientRect();
      el.classList.add("go");
    };
    const detalle = () => {
      const raiz = document.documentElement;
      if (sinMovimiento() || document.hidden || raiz.classList.contains("dragging")) return;
      if (raiz.hasAttribute("data-night")) {
        const el = fugaz.current;
        if (!el) return;
        el.style.top = `${4 + Math.random() * 24}%`;
        el.style.left = `${45 + Math.random() * 45}%`;
        unaVez(el);
      } else {
        const el = pajaro.current;
        if (!el) return;
        el.style.top = `${6 + Math.random() * 18}%`;
        unaVez(el);
      }
    };
    const siguiente = () => {
      timer = window.setTimeout(() => {
        detalle();
        siguiente();
      }, 35_000 + Math.random() * 55_000);
    };
    siguiente();
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="skylife" aria-hidden="true">
      <i className="cloud c1" />
      <i className="cloud c2" />
      <i className="cloud c3" />
      <svg className="skybird" ref={pajaro} viewBox="0 0 24 10">
        <path className="wing" d="M1 7q5-7 11 0q6-7 11 0" />
      </svg>
      <span className="stars" ref={estrellas} />
      <i className="shoot" ref={fugaz} />
    </div>
  );
}
