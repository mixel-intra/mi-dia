"use client";

// Fin de año (docs/02, sección 56): los monitos piden prender el último cohete, en el inicio o ya
// adentro. Al picarlo, el año se vuelve cohetes y regresa como el que sigue; después se quedan
// arriba, sobre el número, hasta que acabe el 1 de enero.

import { useEffect, useRef, useState } from "react";
import { anchoDe, anoQueLlega, cuadrosDe, cuadrosDeHora, debajoDelFin, enReloj, paraLasDoce, TITULO_FIN, yaVi } from "@/lib/tablero/fin-de-ano";
import { CLAVES_NUEVO, fondoDe } from "@/lib/tablero/nuevo";
import { useEnNavegador, useGuardado } from "../tablero/useGuardado";
import { movimientoReducido } from "../tablero/useFlip";
import { estiloFoto } from "./Escena";
import { Icono } from "./iconos";
import { ANO_NUEVO, claudio, cohete, festejando, type Quien } from "./pixeles";
import { Dibujo } from "./Sorpresa";
import "./sorpresa.css";
import "./fin-de-ano.css";

export interface EstadoFin {
  ano: number | null;
  hoy: string;
  zona: string;
  visto: boolean;
  quien: Quien;
  abierto: boolean;
  abrir: () => void;
  cerrar: () => void;
}

export function useFinDeAno(hoy: string | null, quien: Quien, zona: string): EstadoFin {
  const [guardado, guardar] = useGuardado(CLAVES_NUEVO.finDeAno);
  const [abierto, setAbierto] = useState(false);
  const callar = useRef<(() => void) | null>(null);
  const listo = useEnNavegador();
  const ano = listo && hoy ? anoQueLlega(hoy) : null;
  useEffect(() => () => callar.current?.(), []);
  return {
    ano,
    hoy: hoy ?? "",
    zona,
    visto: ano !== null && yaVi(ano, guardado),
    quien,
    abierto: abierto && ano !== null,
    abrir: () => {
      // La música arranca en el mismo toque: Safari no deja que empiece después.
      callar.current?.();
      callar.current = tocar();
      setAbierto(true);
    },
    cerrar: () => {
      callar.current?.();
      callar.current = null;
      setAbierto(false);
      if (ano !== null) guardar(String(ano));
    },
  };
}

/** Melodía y bajo, de consola vieja. Regresa cómo callarla. */
function tocar(): () => void {
  try {
    const a = new AudioContext();
    let t = a.currentTime + 0.05;
    const nota = (n: number, dura: number, fuerza: number, tipo: OscillatorType) => {
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = tipo;
      o.frequency.value = 440 * 2 ** ((n - 69) / 12);
      g.gain.setValueAtTime(fuerza, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dura * 0.96);
      o.connect(g).connect(a.destination);
      o.start(t);
      o.stop(t + dura);
    };
    for (const [n, cuanto] of ANO_NUEVO) {
      const dura = cuanto * 0.4;
      nota(n, dura, 0.045, "square");
      nota(n - 12, dura, 0.05, "triangle");
      t += dura;
    }
    return () => void a.close().catch(() => undefined);
  } catch {
    // Sin sonido, la animación sigue.
    return () => undefined;
  }
}

/** El número en chico, con los mismos colores que los cohetes. */
function Numero({ ano }: { ano: number }) {
  const w = anchoDe(ano);
  return (
    <svg className="n-pix n-fin-num" viewBox={`0 0 ${w} 7`} width={w * 4} height={28} aria-hidden="true">
      {cuadrosDe(ano).map((c, i) => (
        <path key={i} className={`t${i % 5}`} d={`M${c.x} ${c.y}h.75v.75h-.75z`} />
      ))}
    </svg>
  );
}

/** Lo que falta para las doce, junto al año. En el teléfono, sin segundos. Al llegar a cero se va. */
function Contador({ zona }: { zona: string }) {
  const [faltan, setFaltan] = useState<number | null>(null);
  useEffect(() => {
    // La meta se fija una vez: así, pasadas las doce, no vuelve a empezar.
    const meta = Date.now() + paraLasDoce(new Date(), zona) * 1000;
    const contar = () => setFaltan(Math.max(0, Math.round((meta - Date.now()) / 1000)));
    contar();
    const t = window.setInterval(contar, 1000);
    return () => clearInterval(t);
  }, [zona]);
  if (!faltan) return null;
  const reloj = enReloj(faltan);
  return (
    <span className="n-fin-falta" title="Lo que falta para las 12">
      {[reloj, reloj.slice(0, 5)].map((hora, i) => {
        const { cuadros, ancho } = cuadrosDeHora(hora);
        return (
          <svg key={i} className={i ? "corto" : "largo"} viewBox={`0 0 ${ancho} 7`} width={ancho * 3} height={21} aria-hidden="true">
            <path d={cuadros.map((c) => `M${c.x} ${c.y}h.75v.75h-.75z`).join("")} />
          </svg>
        );
      })}
    </span>
  );
}

/** La invitación y, ya vista, los monitos sobre el número. */
export function MonitosFin({ e, enInicio }: { e: EstadoFin; enInicio?: boolean }) {
  if (e.ano === null) return null;
  return (
    <button type="button" className={`n-fin ${e.visto ? "visto" : "invita"}${enInicio ? " en-inicio" : ""}`} aria-label={e.visto ? `${e.ano}. Ver los cohetes otra vez` : undefined} title={e.visto ? "Verlo otra vez" : undefined} onClick={e.abrir}>
      <span className="n-fin-monos">
        <Dibujo svg={festejando(e.quien, 2)} />
        {e.visto ? null : <Dibujo clase="n-fin-cohete" svg={cohete(2.5)} />}
        <Dibujo svg={claudio(2)} />
      </span>
      {e.visto ? (
        <span className="n-fin-abajo">
          <Numero ano={e.ano} />
          {e.hoy.endsWith("-12-31") ? <Contador zona={e.zona} /> : null}
        </span>
      ) :  (
        <b>Prende el último cohete</b>
      )}
    </button>
  );
}

const COLORES = ["#ffd66b", "#ffc94d", "#fff6ea", "#7db7ff", "#ffb36b"];
const COHETES = ["#ffc94d", "#7db7ff", "#e98aa6", "#8be0a8", "#c9b2ff"];
/** Cuándo se lee el mensaje, en milisegundos. */
const LLEGA = 4300;
const suave = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3);
const entre = (a: number, b: number, t: number) => a + (b - a) * t;

export function FinDeAno({ e, alCerrar }: { e: EstadoFin; alCerrar: () => void }) {
  const caja = useRef<HTMLDialogElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const [quieto] = useState(movimientoReducido);
  const [llego, setLlego] = useState(quieto);
  const ano = e.ano!;

  useEffect(() => {
    const d = caja.current!;
    if (!d.open) d.showModal();
    d.focus({ preventScroll: true });
    const reloj = window.setTimeout(() => setLlego(true), LLEGA);
    return () => window.clearTimeout(reloj);
  }, []);

  useEffect(() => {
    const c = lienzo.current!;
    const g = c.getContext("2d")!;
    const antes = cuadrosDe(ano - 1);
    const luego = cuadrosDe(ano);
    // Si el año nuevo lleva más cuadritos, algunos cohetes llegan de dos en dos.
    const luces = Array.from({ length: Math.max(antes.length, luego.length) }, (_, i) => ({
      de: antes[i % antes.length],
      a: luego[i % luego.length],
      giro: i * 2.399,
      radio: 34 + ((i * 37) % 61),
      fase: (((i * 53) % 97) / 97) * 6.28,
      color: COLORES[i % 5],
      fuera: i % 3 > 0,
    }));
    let [W, H, u] = [0, 0, 0];
    const medir = () => {
      const k = Math.min(2, window.devicePixelRatio || 1);
      [W, H] = [c.clientWidth, c.clientHeight];
      c.width = W * k;
      c.height = H * k;
      g.setTransform(k, 0, 0, k, 0, 0);
      u = Math.floor(Math.min(W > 700 ? 24 : 16, (W * 0.86) / anchoDe(ano), (H * 0.3) / 7));
      if (quieto) pintar(0);
    };
    const cuadro = (x: number, y: number, s: number, color: string, alfa: number) => {
      g.globalAlpha = alfa;
      g.fillStyle = color;
      g.fillRect(Math.round(x), Math.round(y), s, s);
    };
    const lugar = (q: { x: number; y: number }) => [(W - anchoDe(ano) * u) / 2 + q.x * u, H * 0.32 - 3.5 * u + q.y * u];
    let chispas: { x: number; y: number; dx: number; dy: number; color: string; t: number }[] = [];
    let salvas = 0;
    const inicio = performance.now();
    const pintar = (ahora: number) => {
      g.clearRect(0, 0, W, H);
      const t = quieto ? 99 : (ahora - inicio) / 1000;
      const s = u - 2;
      for (const [i, l] of luces.entries()) {
        const [ax, ay] = lugar(l.de);
        const [bx, by] = lugar(l.a);
        if (t > 4.6) {
          cuadro(bx, by, s, l.color, 0.86 + 0.14 * Math.sin(ahora / 260 + l.fase));
          continue;
        }
        // Cada cifra tiembla, sube como cohete, se abre y sus luces caen en el año nuevo.
        const cifra = l.de.cifra % 4;
        const sale = 0.55 + cifra * 0.34;
        const px = W * [0.24, 0.7, 0.42, 0.8][cifra];
        const py = H * [0.16, 0.13, 0.3, 0.27][cifra];
        if (t < sale) {
          cuadro(ax + (t > 0.1 ? Math.sin(ahora / 28 + i) * 1.6 : 0), ay, s, t > 0.2 ? l.color : "#e9edf5", 1);
          continue;
        }
        const v = t - sale;
        const sube = 0.62;
        if (v < sube) {
          const k = suave(v / sube);
          cuadro(entre(ax, px, k) + Math.sin(v * 30 + l.fase) * 3, entre(ay + H * 0.3 * Math.sin((v / sube) * 3.14), py, k), s * (1 - 0.45 * k), l.color, 1);
          continue;
        }
        const k = suave((v - sube) / 0.75);
        const r = l.radio * (W < 420 ? 0.9 : W > 700 ? 1.9 : 1.2) * (l.fuera ? 1 : 0.55);
        const ex = px + Math.cos(l.giro) * r * k;
        const ey = py + Math.sin(l.giro) * r * k + (v - sube) ** 2 * 11;
        const j = Math.min(1, Math.max(0, (t - 3.1 - l.fase * 0.06) / 1.05));
        const cae = j * j * (3 - 2 * j);
        cuadro(entre(ex, bx, cae), entre(ey, by, cae), entre(s * 0.55, s, cae), l.color, 1);
      }
      // Unas salvas a los lados del mensaje, nunca encima, y el cielo se queda en calma.
      if (!quieto && salvas < 14 && t > 4.7 + salvas * 0.62) {
        const x = W * (0.1 + Math.random() * 0.8);
        const y = H * (salvas % 2 ? 0.08 + Math.random() * 0.1 : 0.72 + Math.random() * 0.06);
        for (let i = 0; i < 26; i++) {
          const giro = (i / 13) * Math.PI * 2;
          const r = (i < 13 ? 78 : 42) * (W > 700 ? 1.5 : 1);
          chispas.push({ x, y, dx: Math.cos(giro) * r, dy: Math.sin(giro) * r, color: i < 13 ? COHETES[salvas % 5] : "#fff6ea", t: ahora });
        }
        salvas++;
      }
      chispas = chispas.filter((p) => ahora - p.t < 1700);
      for (const p of chispas) {
        const v = (ahora - p.t) / 1700;
        const k = suave(v * 1.5);
        cuadro(p.x + p.dx * k, p.y + p.dy * k + v * v * 60, 5, p.color, v > 0.55 ? (1 - v) / 0.45 : 1);
      }
      g.globalAlpha = 1;
    };
    medir();
    window.addEventListener("resize", medir);
    let id = 0;
    const gira = (ahora: number) => {
      pintar(ahora);
      id = requestAnimationFrame(gira);
    };
    if (!quieto) id = requestAnimationFrame(gira);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("resize", medir);
    };
  }, [ano, quieto]);

  return (
    <dialog
      ref={caja}
      className="n-fiesta n-ultimo"
      tabIndex={-1}
      aria-label="Fin de año"
      onCancel={(ev) => {
        ev.preventDefault();
        alCerrar();
      }}
    >
      <div className="n-foto" style={estiloFoto(fondoDe("fuegos"), true)} aria-hidden="true" />
      <canvas ref={lienzo} aria-hidden="true" />
      <button type="button" className="n-x n-cierra" aria-label="Cerrar" title="Cerrar" onClick={alCerrar}>
        <Icono i="x" />
      </button>
      <div className="n-fin-dice" role="status">
        {llego ? (
          <>
            <h1>{TITULO_FIN}</h1>
            <p>{debajoDelFin(ano, e.hoy)}</p>
          </>
        ) : null}
      </div>
      <div className={`n-fin-duo${llego ? " brincan" : ""}`}>
        <Dibujo svg={festejando(e.quien, 6)} />
        <Dibujo svg={claudio(6)} />
      </div>
    </dialog>
  );
}
