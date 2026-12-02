"use client";

// Arrastrar fichas con eventos de puntero: ratón, dedo y lápiz (docs/02, sección 1; docs/07).
//
// - Ratón: el arrastre empieza al mover más de 4 px.
// - Dedo o lápiz: mantener presionado 220 ms; si el dedo se mueve antes, está desplazando.
// - Mientras arrastras: una copia de la ficha flota (fuera de React, movida con transform en
//   cada cuadro), queda un hueco donde caerá, las demás se recorren y el tablero se desplaza
//   solo cerca de los bordes. El hueco y la columna destino sí son estado de React y solo
//   cambian cuando cambia el lugar.
// - Recibidos solo acepta de regreso la ficha que salió de ella en el mismo arrastre.
// - Esc cancela. Funciona igual que en prototype/src/body.html.

import { useCallback, useEffect, useRef, useState, type PointerEvent as PointerReact, type RefObject } from "react";
import { flushSync } from "react-dom";
import type { ColumnaId } from "@/lib/tablero/tipos";
import { movimientoReducido } from "./useFlip";

const CURVA = "cubic-bezier(.2,.8,.2,1)";
const UMBRAL_RATON = 4;
const UMBRAL_DEDO = 8;
const ESPERA_DEDO = 220;
const BORDE = 56;

export interface EstadoArrastre {
  id: string;
  desde: ColumnaId;
  /** Columna donde está el hueco. */
  col: ColumnaId;
  /** La ficha que queda justo debajo del hueco; nulo = al final. */
  antesDe: string | null;
  alto: number;
}

interface Pendiente {
  card: HTMLElement;
  pid: number;
  x: number;
  y: number;
  tipo: string;
  timer: number;
}

interface Activo extends EstadoArrastre {
  card: HTMLElement;
  ghost: HTMLElement;
  pid: number;
  x: number;
  y: number;
  ox: number;
  oy: number;
  sx: number;
  sy: number;
  raf: number;
  origenAntesDe: string | null;
}

export interface OpcionesArrastre {
  tablero: RefObject<HTMLElement | null>;
  alSoltar: (id: string, col: ColumnaId, antesDe: string | null, origen: { x: number; y: number }) => void;
  alEmpezar: () => void;
  anunciar: (texto: string) => void;
  /** Mide las fichas antes de mover el hueco, para que las demás se recorran (FLIP). */
  prepararFlip: (ms: number, entrada: boolean) => void;
  /** Cuando se cancela: regresa el foco a la ficha. */
  alCancelar: (id: string) => void;
}

function esFicha(el: Element): el is HTMLElement {
  return el.classList.contains("card") && !el.classList.contains("is-source");
}

export function useArrastre(op: OpcionesArrastre) {
  const [arrastre, setArrastre] = useState<EstadoArrastre | null>(null);
  const opciones = useRef(op);
  const pendiente = useRef<Pendiente | null>(null);
  const activo = useRef<Activo | null>(null);
  const asentando = useRef(false);
  const suprimirHasta = useRef(0);

  useEffect(() => {
    opciones.current = op;
  });

  const cancelarPendiente = useCallback(() => {
    if (pendiente.current) {
      clearTimeout(pendiente.current.timer);
      pendiente.current = null;
    }
  }, []);

  const tick = useCallback(function cuadro() {
    const d = activo.current;
    const tablero = opciones.current.tablero.current;
    if (!d || !tablero) return;
    d.ghost.style.transform = `translate(${d.x - d.ox - d.sx}px,${d.y - d.oy - d.sy}px)`;

    // La columna bajo el puntero (toda su altura cuenta); Recibidos solo recibe lo que salió de ella.
    let destino: HTMLElement | null = null;
    let mejor = Infinity;
    tablero.querySelectorAll<HTMLElement>(".column").forEach((c) => {
      if (c.classList.contains("is-hidden")) return;
      if (c.dataset.col === "inbox" && d.desde !== "inbox") return;
      const r = c.getBoundingClientRect();
      const dist = d.x < r.left ? r.left - d.x : d.x > r.right ? d.x - r.right : 0;
      if (dist < mejor) {
        mejor = dist;
        destino = c;
      }
    });
    if (!destino) {
      d.raf = requestAnimationFrame(cuadro);
      return;
    }
    const columna = destino as HTMLElement;
    const lista = columna.querySelector<HTMLElement>(".list")!;
    const lr = lista.getBoundingClientRect();
    const br = tablero.getBoundingClientRect();

    // Desplazamiento solo cerca de los bordes, para que una ficha nunca quede atrapada.
    if (d.x < br.left + BORDE) tablero.scrollLeft -= Math.ceil(Math.min(1, (br.left + BORDE - d.x) / BORDE) * 11);
    else if (d.x > br.right - BORDE) tablero.scrollLeft += Math.ceil(Math.min(1, (d.x - (br.right - BORDE)) / BORDE) * 11);
    if (d.y < lr.top + BORDE) lista.scrollTop -= Math.ceil(Math.min(1, (lr.top + BORDE - d.y) / BORDE) * 12);
    else if (d.y > lr.bottom - BORDE) lista.scrollTop += Math.ceil(Math.min(1, (d.y - (lr.bottom - BORDE)) / BORDE) * 12);

    // El hueco se abre en el lugar exacto: antes de la primera ficha cuyo centro queda abajo.
    const cy = d.y - d.oy + d.alto / 2 - lr.top + lista.scrollTop;
    let antesDe: string | null = null;
    for (const hijo of Array.from(lista.children)) {
      if (!esFicha(hijo)) continue;
      if (cy < hijo.offsetTop + hijo.offsetHeight / 2) {
        antesDe = hijo.dataset.id ?? null;
        break;
      }
    }
    const col = columna.dataset.col as ColumnaId;
    if (col !== d.col || antesDe !== d.antesDe) {
      d.col = col;
      d.antesDe = antesDe;
      opciones.current.prepararFlip(200, false);
      setArrastre({ id: d.id, desde: d.desde, col, antesDe, alto: d.alto });
    }
    d.raf = requestAnimationFrame(cuadro);
  }, []);

  const empezar = useCallback(() => {
    const p = pendiente.current;
    cancelarPendiente();
    if (!p || !p.card.isConnected) return;
    const card = p.card;
    const col = card.closest<HTMLElement>(".column")?.dataset.col as ColumnaId | undefined;
    if (!col) return;
    opciones.current.alEmpezar();
    const r = card.getBoundingClientRect();
    const ghost = card.cloneNode(true) as HTMLElement;
    ghost.classList.add("ghost");
    ghost.classList.remove("pulse");
    ghost.removeAttribute("tabindex");
    ghost.removeAttribute("data-id");
    ghost.removeAttribute("id");
    ghost.setAttribute("aria-hidden", "true");
    Object.assign(ghost.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    document.body.append(ghost);

    let siguiente = card.nextElementSibling;
    while (siguiente && !esFicha(siguiente)) siguiente = siguiente.nextElementSibling;
    const antesDe = (siguiente as HTMLElement | null)?.dataset.id ?? null;
    const id = card.dataset.id!;
    activo.current = {
      id,
      desde: col,
      col,
      antesDe,
      origenAntesDe: antesDe,
      alto: r.height,
      card,
      ghost,
      pid: p.pid,
      x: p.x,
      y: p.y,
      ox: p.x - r.left,
      oy: p.y - r.top,
      sx: r.left,
      sy: r.top,
      raf: 0,
    };
    flushSync(() => setArrastre({ id, desde: col, col, antesDe, alto: r.height }));
    opciones.current.tablero.current?.classList.add("is-dragging");
    document.documentElement.classList.add("dragging");
    requestAnimationFrame(() => ghost.classList.add("lifted"));
    try {
      navigator.vibrate?.(8);
    } catch {
      // sin vibración en este navegador
    }
    opciones.current.anunciar("Ficha levantada. Suéltala en la columna que quieras.");
    tick();
  }, [cancelarPendiente, tick]);

  const terminar = useCallback((confirmar: boolean) => {
    const d = activo.current;
    if (!d) return;
    activo.current = null;
    cancelAnimationFrame(d.raf);
    opciones.current.tablero.current?.classList.remove("is-dragging");
    document.documentElement.classList.remove("dragging");
    suprimirHasta.current = performance.now() + 400;

    if (!confirmar) {
      // El hueco regresa a donde estaba la ficha y la copia vuela de vuelta.
      flushSync(() => setArrastre({ id: d.id, desde: d.desde, col: d.desde, antesDe: d.origenAntesDe, alto: d.alto }));
      opciones.current.anunciar("Movimiento cancelado.");
    }
    const hueco = opciones.current.tablero.current?.querySelector<HTMLElement>(".placeholder");
    const pr = hueco?.getBoundingClientRect() ?? d.card.getBoundingClientRect();
    let listo = false;
    const acabar = () => {
      if (listo) return;
      listo = true;
      asentando.current = false;
      d.ghost.remove();
      setArrastre(null);
      if (confirmar) opciones.current.alSoltar(d.id, d.col, d.antesDe, { x: pr.left + 22, y: pr.top + 22 });
      else opciones.current.alCancelar(d.id);
    };
    if (movimientoReducido()) {
      acabar();
      return;
    }
    asentando.current = true;
    d.ghost.classList.remove("lifted");
    d.ghost.style.transition = `transform .2s ${CURVA},scale .2s ${CURVA},rotate .2s ${CURVA},box-shadow .2s`;
    d.ghost.style.transform = `translate(${pr.left - d.sx}px,${pr.top - d.sy}px)`;
    d.ghost.addEventListener("transitionend", (e) => {
      if (e.propertyName === "transform") acabar();
    });
    setTimeout(acabar, 280);
  }, []);

  // Al presionar sobre una ficha (no sobre su palomita).
  const alPresionar = useCallback(
    (e: PointerReact<HTMLElement>) => {
      if (activo.current || asentando.current || !e.isPrimary) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const objetivo = e.target as Element;
      const card = objetivo.closest<HTMLElement>(".card");
      if (!card || objetivo.closest(".check")) return;
      cancelarPendiente();
      const p: Pendiente = { card, pid: e.pointerId, x: e.clientX, y: e.clientY, tipo: e.pointerType, timer: 0 };
      if (e.pointerType !== "mouse") {
        p.timer = window.setTimeout(() => {
          if (pendiente.current === p) empezar();
        }, ESPERA_DEDO);
      }
      pendiente.current = p;
    },
    [cancelarPendiente, empezar],
  );

  useEffect(() => {
    const mover = (e: PointerEvent) => {
      const d = activo.current;
      if (d) {
        if (e.pointerId === d.pid) {
          d.x = e.clientX;
          d.y = e.clientY;
        }
        return;
      }
      const p = pendiente.current;
      if (!p || e.pointerId !== p.pid) return;
      const dist = Math.hypot(e.clientX - p.x, e.clientY - p.y);
      if (p.tipo === "mouse") {
        if (dist > UMBRAL_RATON) {
          p.x = e.clientX;
          p.y = e.clientY;
          empezar();
        }
      } else if (dist > UMBRAL_DEDO) {
        cancelarPendiente(); // el dedo está desplazando, no levantando
      }
    };
    const soltar = (e: PointerEvent) => {
      if (activo.current) {
        if (e.pointerId === activo.current.pid) terminar(true);
        return;
      }
      cancelarPendiente();
    };
    const cancelar = (e: PointerEvent) => {
      if (activo.current) {
        if (e.pointerId === activo.current.pid) terminar(false);
        return;
      }
      cancelarPendiente();
    };
    const perderFoco = () => {
      if (activo.current) terminar(false);
      cancelarPendiente();
    };
    // Mientras arrastras con el dedo, la página no se desplaza.
    const tocar = (e: TouchEvent) => {
      if (activo.current) e.preventDefault();
    };
    const menu = (e: MouseEvent) => {
      if ((pendiente.current || activo.current) && (e.target as Element).closest?.(".card")) e.preventDefault();
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape" && activo.current) {
        e.preventDefault();
        e.stopPropagation();
        terminar(false);
      }
    };
    window.addEventListener("pointermove", mover, { passive: true });
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", cancelar);
    window.addEventListener("blur", perderFoco);
    document.addEventListener("touchmove", tocar, { passive: false });
    document.addEventListener("contextmenu", menu);
    document.addEventListener("keydown", tecla, true);
    return () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", cancelar);
      window.removeEventListener("blur", perderFoco);
      document.removeEventListener("touchmove", tocar);
      document.removeEventListener("contextmenu", menu);
      document.removeEventListener("keydown", tecla, true);
    };
  }, [cancelarPendiente, empezar, terminar]);

  const suprimirClic = useCallback(() => performance.now() < suprimirHasta.current, []);
  const arrastrando = useCallback(() => activo.current !== null, []);

  return { arrastre, alPresionar, suprimirClic, arrastrando };
}
