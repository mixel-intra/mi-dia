"use client";

// El panel de la derecha: entra y sale de lado, sin tapar el tablero. En teléfono es la pantalla.
// Lo que se abre desde dentro queda encima y se puede regresar.

import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { movimientoReducido } from "../tablero/useFlip";
import { useMedio } from "../tablero/useGuardado";
import { Icono } from "./iconos";

const CURVA = "cubic-bezier(.32,.72,0,1)";

/** Lo que usa el encabezado: cerrar con su salida, regresar y verlo en grande. */
const DelPanel = createContext({ cerrar: () => {}, alAtras: () => {}, hayAtras: false, desde: "", grande: false, alGrande: () => {} });

export interface ControlPanel {
  /** Se va de lado y luego avisa. */
  cerrar: () => void;
  /** Antes de cambiar de página: guarda cómo se ve la que sale. */
  antes: () => void;
}

interface Props {
  nombre: string;
  /** La página: si cambia, una entra y otra sale. */
  clave: string;
  /** Lo que enseña. Si cambia mientras se va, el panel se queda con lo nuevo. */
  de: unknown;
  /** Cuántas páginas hay, con esta. */
  nivel: number;
  /** Cómo se llama la página de abajo. */
  desde: string;
  controlRef: RefObject<ControlPanel | null>;
  alCerrar: () => void;
  alAtras: () => void;
  children: ReactNode;
}

export function Panel({ nombre, clave, de, nivel, desde, controlRef, alCerrar, alAtras, children }: Props) {
  const caja = useRef<HTMLElement>(null);
  const pagina = useRef<HTMLDivElement>(null);
  const sale = useRef<HTMLElement | null>(null);
  const antes = useRef({ clave, nivel });
  const yendo = useRef<Animation | true | null>(null);
  const [grande, setGrande] = useState(false);
  const vivo = useRef({ alCerrar, alAtras, nivel, grande });
  useEffect(() => {
    vivo.current = { alCerrar, alAtras, nivel, grande };
  });

  const cerrar = useCallback(() => {
    const el = caja.current;
    if (yendo.current || !el) return;
    yendo.current = true;
    // Lo que se estaba escribiendo se guarda antes de irse.
    if (document.activeElement instanceof HTMLElement && el.contains(document.activeElement)) document.activeElement.blur();
    if (movimientoReducido()) return vivo.current.alCerrar();
    const an = el.animate([{ transform: "none" }, { transform: "translateX(102%)" }], { duration: 260, easing: "cubic-bezier(.4,0,.8,.5)", fill: "forwards" });
    yendo.current = an;
    an.onfinish = () => vivo.current.alCerrar();
  }, []);

  useEffect(() => {
    controlRef.current = {
      cerrar,
      antes: () => {
        const p = pagina.current;
        if (!p || movimientoReducido()) return;
        sale.current?.remove();
        const copia = p.cloneNode(true) as HTMLElement;
        copia.inert = true;
        copia.setAttribute("aria-hidden", "true");
        copia.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
        caja.current!.append(copia);
        const rollos = ".n-sc, .n-pla .n-ple > div";
        const suyos = copia.querySelectorAll(rollos);
        p.querySelectorAll(rollos).forEach((x, i) => (suyos[i].scrollTop = x.scrollTop));
        const campos = copia.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
        p.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea").forEach((x, i) => (campos[i].value = x.value));
        sale.current = copia;
        // Si al final no cambió nada, la copia no se queda.
        window.setTimeout(() => copia.remove(), 900);
      },
    };
    return () => {
      controlRef.current = null;
    };
  }, [controlRef, cerrar]);

  useLayoutEffect(() => {
    const a = antes.current;
    if (a.clave === clave) return;
    const atras = nivel < a.nivel;
    antes.current = { clave, nivel };
    const vieja = sale.current;
    const nueva = pagina.current;
    sale.current = null;
    if (!caja.current?.contains(document.activeElement)) caja.current?.focus({ preventScroll: true });
    if (!vieja || !nueva) return;
    const o = { duration: 420, easing: CURVA, fill: "backwards" as const };
    const debajo = [{ transform: "none", opacity: 1 }, { transform: "translateX(-26%)", opacity: 0.4 }];
    const encima = [{ transform: "translateX(100%)" }, { transform: "none" }];
    vieja.style.zIndex = atras ? "2" : "0";
    nueva.animate(atras ? [...debajo].reverse() : encima, o);
    vieja.animate(atras ? [...encima].reverse() : debajo, { ...o, fill: "both" }).onfinish = () => vieja.remove();
  }, [clave, nivel]);

  useEffect(() => {
    const an = yendo.current;
    if (!an) return;
    yendo.current = null;
    if (an !== true) {
      an.onfinish = null;
      an.cancel();
    }
  }, [de]);

  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    if (!el.contains(document.activeElement)) el.focus({ preventScroll: true });
    if (!movimientoReducido()) el.animate([{ transform: "translateX(102%)" }, { transform: "none" }], { duration: 460, easing: CURVA });
    const tecla = (e: KeyboardEvent) => {
      // Primero se cierra lo que esté encima: un menú, un diálogo, lo que se busca o se graba.
      if (e.key !== "Escape" || document.querySelector(".n-pop, dialog[open], html.dragging, .n-pg:not([inert]) :is(.n-grab, .n-mic[aria-pressed=true], .n-cita, .n-edita, .n-elegidos, .n-renombra)")) return;
      if (e.target instanceof HTMLInputElement && e.target.closest(".n-bus")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (vivo.current.grande) setGrande(false);
      else if (vivo.current.nivel > 1) vivo.current.alAtras();
      else cerrar();
    };
    window.addEventListener("keydown", tecla, true);
    return () => window.removeEventListener("keydown", tecla, true);
  }, [cerrar]);

  return (
    <aside className={`n-panel${grande ? " grande" : ""}`} ref={caja} tabIndex={-1} aria-label={nombre}>
      <DelPanel.Provider value={{ cerrar, alAtras, hayAtras: nivel > 1, desde, grande, alGrande: () => setGrande(!grande) }}>
        <div className="n-pg" key={clave} ref={pagina}>
          {children}
        </div>
      </DelPanel.Provider>
    </aside>
  );
}

/** La única salida, siempre a la izquierda: regresa a la página de abajo o, si no hay, cierra. */
function Salida() {
  const { cerrar, alAtras, hayAtras } = useContext(DelPanel);
  const telefono = useMedio("(max-width: 700px)");
  const flecha = hayAtras || telefono;
  const dice = flecha ? "Regresar" : "Cerrar";
  return (
    <button type="button" className="n-x" aria-label={dice} title={dice} onClick={hayAtras ? alAtras : cerrar}>
      <Icono i={flecha ? "atras" : "x"} />
    </button>
  );
}

function EnGrande() {
  const { grande, alGrande } = useContext(DelPanel);
  const dice = grande ? "Hacer chico" : "Ver en grande";
  return (
    <button type="button" className="n-x n-gran" aria-label={dice} title={dice} onClick={alGrande}>
      <Icono i={grande ? "chico" : "grande"} />
    </button>
  );
}

/** `callado`: el título no es lo importante (una ficha); si se llegó desde otra página, dice cuál. */
export function CabezaPanel({ titulo, callado, children }: { titulo: string; callado?: boolean; children?: ReactNode }) {
  const { hayAtras, desde } = useContext(DelPanel);
  return (
    <div className="n-ph">
      <Salida />
      <h2 className={callado ? "q" : undefined}>{(callado && hayAtras && desde) || titulo}</h2>
      {children}
      <EnGrande />
    </div>
  );
}

/** El de un chat. En teléfono flota sobre los mensajes. El nombre abre su perfil. */
export function CabezaChat({ nombre, cara, estuvo, tono, titulo = "Ver perfil", alAbrir, children }: { nombre: string; cara: ReactNode; estuvo: string; /** Verde si está; rojo si está en junta. */ tono?: "si" | "j"; titulo?: string; alAbrir: () => void; children?: ReactNode }) {
  return (
    <div className="n-ph n-phc">
      <Salida />
      <h2 className="n-quien">
        <button type="button" title={titulo} onClick={alAbrir}>
          {cara}
          <span>
            {nombre}
            {estuvo ? <small className={tono}>{estuvo}</small> : null}
          </span>
        </button>
      </h2>
      {children}
      <EnGrande />
    </div>
  );
}

/** El de mi chat: el nombre abre mis temas. */
export function CabezaTuya({ titulo, cara, editor, alTocar, children }: { titulo: string; cara: ReactNode; editor: ReactNode; alTocar: (ancla: HTMLElement) => void; children?: ReactNode }) {
  return (
    <div className="n-ph n-phc">
      <Salida />
      <h2 className={`n-quien n-tuq${cara ? "" : " sin"}${editor ? " edita" : ""}`}>
        {editor ?? (
          <button type="button" aria-haspopup="menu" title="Mis temas" onClick={(e) => alTocar(e.currentTarget)}>
            {cara}
            <span>{titulo}</span>
            <Icono i="abajo" />
          </button>
        )}
      </h2>
      {children}
      <EnGrande />
    </div>
  );
}

export function Acordeon({ nombre, resumen = "", abierto = false, children }: { nombre: string; resumen?: string; abierto?: boolean; children: ReactNode }) {
  const [si, setSi] = useState(abierto);
  const id = useId();
  return (
    <div className="n-ac">
      <button type="button" aria-expanded={si} aria-controls={id} onClick={() => setSi(!si)}>
        {nombre}
        <small>{resumen && si && !/^\d+$/.test(resumen) ? "" : resumen}</small>
        <Icono i="abajo" />
      </button>
      <div className={`n-ple${si ? " si" : ""}`} id={id}>
        <div>{children}</div>
      </div>
    </div>
  );
}
