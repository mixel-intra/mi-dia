"use client";

// Cumpleaños y aniversario (docs/02, sección 55). Llegan al tablero con un regalo; al abrirlo sale la
// sorpresa a pantalla completa, y al cerrarla se quedan parados en la ventana hasta que acabe el día.

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { CLAVES_NUEVO } from "@/lib/tablero/nuevo";
import { anosEnIntra, debajoDeSorpresa, marcaDe, pasoDe, sorpresaDe, tituloDeSorpresa, type MisFechas, type Paso, type Sorpresa } from "@/lib/tablero/sorpresas";
import { useEnNavegador, useGuardado } from "../tablero/useGuardado";
import { movimientoReducido } from "../tablero/useFlip";
import { Icono } from "./iconos";
import { Menu } from "./Menu";
import { casita, claudio, claudioDeFiesta, FANFARRIA, invitado, obra, pastel, PASTELERA, persona, regalo, type Cancion, type Quien } from "./pixeles";
import "./sorpresa.css";

/** Un dibujo de pixeles: viene de `pixeles.ts`, nunca de lo que alguien escribió. */
export const Dibujo = ({ svg, clase }: { svg: string; clase?: string }) => <span className={clase} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;

export interface EstadoSorpresa {
  s: Sorpresa | null;
  paso: Paso;
  nombre: string;
  quien: Quien;
  hoy: string;
  poner: (paso: "queda" | "nada") => void;
}

export function useSorpresa(fechas: MisFechas | null | undefined, hoy: string, nombre: string, quien: Quien): EstadoSorpresa {
  const [guardado, guardar] = useGuardado(CLAVES_NUEVO.sorpresa);
  const listo = useEnNavegador();
  const s = listo ? sorpresaDe(fechas, hoy) : null;
  return { s, paso: s ? pasoDe(s, guardado, hoy) : "nada", nombre, quien, hoy, poner: (paso) => s && guardar(marcaDe(s, paso, hoy)) };
}

/** En el encabezado del tablero. */
export function Visita({ e, alAbrir }: { e: EstadoSorpresa; alAbrir: () => void }) {
  if (!e.s || e.paso !== "llega") return null;
  const titulo = tituloDeSorpresa(e.s, e.nombre);
  return (
    <div className="n-visita">
      <button type="button" className="n-llegan" aria-label={`${titulo}. Abrir la sorpresa`} onClick={alAbrir}>
        <Dibujo svg={persona(e.quien, 4)} />
        <Dibujo svg={regalo()} clase="n-regalo" />
        <Dibujo svg={claudio(4)} />
        <span className="n-dicen">
          <b>{titulo}</b>
          <small>Ábrelo</small>
        </span>
      </button>
      <button type="button" className="n-x" aria-label="Quitar la sorpresa" title="Quitar" onClick={() => e.poner("nada")}>
        <Icono i="x" />
      </button>
    </div>
  );
}

/** Ya abierta: se quedan parados en la orilla de la ventana. */
export function Recuerdo({ e, alAbrir }: { e: EstadoSorpresa; alAbrir: () => void }) {
  const [ancla, setAncla] = useState<HTMLElement | null>(null);
  if (!e.s || e.paso !== "queda") return null;
  return (
    <div className="n-recuerdo">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={ancla !== null}
        aria-label={tituloDeSorpresa(e.s, e.nombre)}
        onClick={(ev) => {
          const b = ev.currentTarget;
          setAncla((a) => (a ? null : b));
        }}
      >
        <Dibujo svg={persona(e.quien, 3)} />
        <Dibujo svg={e.s.tipo === "aniversario" ? casita(e.s.anos) : pastel(2.4)} />
        <Dibujo svg={claudio(3)} />
      </button>
      {ancla ? (
        <Menu
          ancla={ancla}
          nombre="La sorpresa"
          alCerrar={() => setAncla(null)}
          opciones={[
            { texto: "Verlo otra vez", alElegir: alAbrir },
            { texto: "Quitar", alElegir: () => e.poner("nada") },
          ]}
        />
      ) : null}
    </div>
  );
}

/** Cuadritos que se hacen y se tiran solos: no pasan por React. */
function suelta(caja: HTMLElement, clase: string, estilo: Record<string, string>, ms: number, texto = "") {
  const p = document.createElement("i");
  p.className = clase;
  p.setAttribute("aria-hidden", "true");
  p.textContent = texto;
  for (const [k, v] of Object.entries(estilo)) p.style.setProperty(k, v);
  caja.append(p);
  window.setTimeout(() => p.remove(), ms);
}
const CONFETI = ["#7db7ff", "#ffc94d", "#e98aa6", "#fff6ea", "#7ec8e3"];
const COHETES = ["#ffc94d", "#7db7ff", "#e98aa6", "#8be0a8", "#c9b2ff"];
const al = (de: number, a: number) => de + Math.random() * (a - de);

function estalla(caja: HTMLElement, k: number) {
  const chica = window.innerWidth <= 700;
  const x = chica ? al(20, 80) : k % 2 ? al(9, 27) : al(73, 91);
  const y = chica ? al(10, 20) : al(18, 58);
  for (let i = 0; i < 26; i++) {
    const g = (i / 13) * Math.PI * 2;
    const r = i < 13 ? 92 : 50;
    suelta(caja, "n-cohete", { left: `${x}%`, top: `${y}%`, background: i < 13 ? COHETES[k % 5] : "#fff6ea", "--x": `${(Math.cos(g) * r).toFixed()}px`, "--y": `${(Math.sin(g) * r).toFixed()}px` }, 1750);
  }
}

/** Suena solo porque alguien picó: nunca al abrir. */
function useMusica() {
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => () => void audio.current?.close().catch(() => undefined), []);
  return useCallback((notas: Cancion) => {
    try {
      const a = (audio.current = new AudioContext());
      let t = a.currentTime + 0.05;
      for (const [nota, cuanto] of notas) {
        const dura = cuanto * 0.17;
        if (nota) {
          const o = a.createOscillator();
          const g = a.createGain();
          o.type = "square";
          o.frequency.value = 440 * 2 ** ((nota - 69) / 12);
          g.gain.setValueAtTime(0.045, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + dura * 0.95);
          o.connect(g).connect(a.destination);
          o.start(t);
          o.stop(t + dura);
        }
        t += dura;
      }
    } catch {
      // Sin sonido, la animación sigue.
    }
  }, []);
}

/** A pantalla completa: se pica una vez y pasa todo. */
export function Fiesta({ e, foto, alCerrar }: { e: EstadoSorpresa; foto?: CSSProperties; alCerrar: () => void }) {
  const [vez, setVez] = useState(0);
  const caja = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = caja.current!;
    if (!d.open) d.showModal();
    // El foco va a la caja: en iPhone, la «x» o el dibujo salían con un recuadro sin haberlos tocado.
    d.focus({ preventScroll: true });
  }, [vez]);
  return (
    <dialog
      ref={caja}
      className="n-fiesta"
      tabIndex={-1}
      aria-label="Tu sorpresa"
      onCancel={(ev) => {
        ev.preventDefault();
        alCerrar();
      }}
    >
      <div className="n-foto" style={foto} aria-hidden="true" />
      <button type="button" className="n-x n-cierra" aria-label="Cerrar" title="Cerrar" onClick={alCerrar}>
        <Icono i="x" />
      </button>
      {e.s ? <Escenario key={vez} e={e} s={e.s} alRepetir={() => setVez((v) => v + 1)} /> : null}
    </dialog>
  );
}

function Escenario({ e, s, alRepetir }: { e: EstadoSorpresa; s: Sorpresa; alRepetir: () => void }) {
  const [picado, setPicado] = useState(false);
  const [listo, setListo] = useState(false);
  const [puedeRepetir, setPuedeRepetir] = useState(false);
  const [arriba, setArriba] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const relojes = useRef<number[]>([]);
  const canta = useMusica();
  const aniversario = s.tipo === "aniversario";
  useEffect(() => {
    const l = relojes.current;
    return () => l.forEach(clearTimeout);
  }, []);
  const luego = (f: () => void, ms: number) => void relojes.current.push(window.setTimeout(f, ms));
  const picar = () => {
    if (picado) return;
    const quieto = movimientoReducido();
    setPicado(true);
    canta(aniversario ? FANFARRIA : PASTELERA);
    luego(() => setListo(true), aniversario && !quieto ? 900 : 0);
    luego(() => setPuedeRepetir(true), quieto ? 0 : aniversario ? 4200 : 3000);
    if (aniversario) luego(() => setArriba(true), quieto ? 0 : 1300);
    if (quieto) return;
    const en = caja.current!;
    if (aniversario) for (let k = 0; k < 7; k++) luego(() => estalla(en, k), 2300 + k * 480);
    else {
      for (let i = 0; i < 70; i++)
        suelta(en, "n-papel", { background: CONFETI[i % 5], "--x": `${al(-380, 380).toFixed()}px`, "--y": `${al(-300, -60).toFixed()}px`, "animation-delay": `${al(0, 0.25).toFixed(2)}s` }, 2900);
      for (let i = 0; i < 9; i++) luego(() => suelta(en, "n-notita", { left: i % 2 ? "calc(50% - 170px)" : "calc(50% + 150px)", "--x": `${i % 2 ? -26 : 26}px` }, 1500, i % 2 ? "♪" : "♫"), 300 + i * 520);
    }
  };
  const antes = aniversario ? ["Falta un piso", "Pícalo para ponerlo"] : ["Hay algo para ti", "Pica el pastel"];
  const pisos = Math.min(5, s.anos);
  return (
    <div className="n-escenario" ref={caja}>
      <div role="status">
        <h1>{listo ? tituloDeSorpresa(s, e.nombre) : antes[0]}</h1>
        <p>{listo ? debajoDeSorpresa(s, e.hoy) : antes[1]}</p>
      </div>
      {aniversario ? (
        <button
          type="button"
          className={`n-obra${picado ? " puesto" : ""}${arriba ? " arriba" : ""}`}
          style={{ "--sube": `${-8 * pisos}px` } as CSSProperties}
          aria-label={picado ? anosEnIntra(s.anos) : "Poner el piso"}
          aria-disabled={picado}
          onClick={picar}
        >
          <Dibujo svg={obra(s.anos, e.quien)} />
        </button>
      ) : (
        <div className={`n-pastelera${picado ? " sopla" : ""}`}>
          <Dibujo clase="n-nene" svg={invitado(e.quien)} />
          <Dibujo clase="n-bicho" svg={claudioDeFiesta()} />
          <button type="button" className="n-pastel" aria-label="Apagar la vela" aria-disabled={picado} onClick={picar}>
            <Dibujo svg={pastel(8)} />
          </button>
          <i className="n-piso" />
        </div>
      )}
      <button type="button" className={`n-repite${puedeRepetir ? " si" : ""}`} inert={!puedeRepetir} onClick={alRepetir}>
        Verlo otra vez
      </button>
    </div>
  );
}
