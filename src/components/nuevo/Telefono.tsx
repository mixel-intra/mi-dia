"use client";

// Lo que solo existe en teléfono (docs/02, sección 36): los puntitos para saltar de columna y el
// menú de abajo, que se recoge al bajar.

import { useCallback, useEffect, useRef, useState, type PointerEvent, type UIEvent } from "react";
import { columnaALaVista, huecoDelTeclado, sentidoDelScroll, type RastroScroll } from "@/lib/tablero/nuevo";
import { movimientoReducido } from "../tablero/useFlip";

const MARGEN = 18;

/** Un punto por columna. Tocar uno lleva ahí; arrastrar sobre ellos recorre el tablero. */
export function Puntos({ vista }: { vista: string }) {
  const raiz = useRef<HTMLDivElement>(null);
  const tablero = useRef<HTMLElement | null>(null);
  const [s, setS] = useState<{ nombres: string[]; actual: number }>({ nombres: [], actual: 0 });

  // En el teléfono se empieza por Hoy, que es a lo que se entra.
  const enHoy = useRef(false);
  const columnas = () => [...(tablero.current?.children ?? [])].filter((c): c is HTMLElement => c.tagName === "SECTION");
  useEffect(() => {
    const t = raiz.current?.closest(".n-esc")?.querySelector<HTMLElement>(".n-tablero:not([hidden])") ?? null;
    tablero.current = t;
    if (!t) return;
    let raf = 0;
    const medir = () => {
      raf = 0;
      const cols = columnas();
      const nombres = cols.map((c) => c.getAttribute("aria-label") ?? c.querySelector("h2")?.textContent ?? "");
      const actual = columnaALaVista(cols.map((c) => c.offsetLeft - MARGEN), t.scrollLeft, t.scrollWidth - t.clientWidth);
      setS((x) => (x.actual === actual && x.nombres.join("|") === nombres.join("|") ? x : { nombres, actual }));
    };
    const pedir = () => {
      raf ||= requestAnimationFrame(medir);
    };
    if (!enHoy.current && window.innerWidth <= 700) {
      enHoy.current = true;
      const hoy = columnas().find((c) => (c.getAttribute("aria-label") ?? c.querySelector("h2")?.textContent) === "Hoy");
      if (hoy) t.scrollLeft = hoy.offsetLeft - MARGEN;
    }
    pedir();
    t.addEventListener("scroll", pedir, { passive: true });
    const o = new MutationObserver(pedir);
    o.observe(t, { childList: true });
    return () => {
      cancelAnimationFrame(raf);
      t.removeEventListener("scroll", pedir);
      o.disconnect();
    };
  }, [vista]);

  const irA = (i: number) => {
    const c = columnas()[i];
    if (c) tablero.current?.scrollTo({ left: c.offsetLeft - MARGEN, behavior: movimientoReducido() ? "auto" : "smooth" });
  };
  const ultimo = useRef(-1);
  const recorrer = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.buttons) return;
    const orillas = [...e.currentTarget.children].map((b) => b.getBoundingClientRect().right);
    const i = orillas.findIndex((x, n) => e.clientX < x || n === orillas.length - 1);
    if (i === ultimo.current) return;
    if (ultimo.current >= 0) irA(i);
    ultimo.current = i;
  };
  return (
    <div className="n-puntos" ref={raiz} role="group" aria-label="Columnas" hidden={s.nombres.length < 2} onPointerDown={recorrer} onPointerMove={recorrer} onPointerUp={() => (ultimo.current = -1)} onPointerCancel={() => (ultimo.current = -1)}>
      {s.nombres.map((n, i) => (
        <button type="button" key={n} aria-label={`Ir a ${n}`} aria-current={i === s.actual ? "true" : undefined} onClick={() => irA(i)}>
          <i />
        </button>
      ))}
    </div>
  );
}

/** Con el teclado abierto, Safari empuja la página y el encabezado se va: el panel se ajusta a lo que queda a la vista. */
export function useTeclado(activo: boolean) {
  useEffect(() => {
    const v = window.visualViewport;
    if (!activo || !v) return;
    const raiz = document.documentElement;
    const quitar = () => {
      raiz.classList.remove("n-teclado");
      raiz.style.removeProperty("--n-tec-y");
      raiz.style.removeProperty("--n-tec-h");
    };
    const medir = () => {
      const h = huecoDelTeclado(raiz.clientHeight, v.height, v.offsetTop, v.scale);
      // El chat conserva lo de abajo: el último mensaje sigue junto a donde se escribe.
      const chats = [...document.querySelectorAll<HTMLElement>(".n-panel .n-ch")].map((el) => ({ el, falta: el.scrollHeight - el.clientHeight - el.scrollTop }));
      if (h) {
        raiz.style.setProperty("--n-tec-y", `${h.arriba}px`);
        raiz.style.setProperty("--n-tec-h", `${h.alto}px`);
        raiz.classList.add("n-teclado");
      } else quitar();
      for (const { el, falta } of chats) el.scrollTop = el.scrollHeight - el.clientHeight - falta;
    };
    medir();
    v.addEventListener("resize", medir);
    v.addEventListener("scroll", medir);
    return () => {
      v.removeEventListener("resize", medir);
      v.removeEventListener("scroll", medir);
      quitar();
    };
  }, [activo]);
}

/** El menú de abajo: recogido hasta que se toca o se sube; al bajar se recoge otra vez. */
export function useMenuDeAbajo(activo: boolean) {
  const [abierto, setAbierto] = useState(false);
  const rastro = useRef<{ de: EventTarget | null; r: RastroScroll; izq: number }>({ de: null, r: { y: 0, suma: 0 }, izq: 0 });
  const alDesplazar = useCallback(
    (e: UIEvent<HTMLElement>) => {
      const el = e.target as HTMLElement;
      if (!activo || el.closest(".n-panel") || document.documentElement.classList.contains("dragging")) return;
      const a = rastro.current;
      if (a.de !== el) {
        // La primera vez no se sabe de dónde venía: solo se toma nota.
        rastro.current = { de: el, r: { y: el.scrollTop, suma: 0 }, izq: el.scrollLeft };
        return;
      }
      if (Math.abs(el.scrollLeft - a.izq) > 24) {
        a.izq = el.scrollLeft;
        setAbierto(false);
      }
      const { r, sentido } = sentidoDelScroll(a.r, el.scrollTop, el.scrollHeight - el.clientHeight);
      a.r = r;
      if (sentido) setAbierto(sentido === "sube");
    },
    [activo],
  );
  // Tocar fuera lo recoge. Es «click» y no «pointerdown» para que subir con el dedo no lo haga parpadear.
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.(".n-riel, .n-pop, .n-abremenu")) setAbierto(false);
    };
    document.addEventListener("click", fuera, true);
    return () => document.removeEventListener("click", fuera, true);
  }, [abierto]);
  return { abierto: activo && abierto, setAbierto, alDesplazar };
}
