"use client";

// La foto de fondo, el vidrio y los detalles que se mueven (docs/02, sección 34): nieve en
// «Nieve»; estrellas y dos navecitas en «Planeta»; luz y polvo en «Atardecer»; fuegos artificiales en «Año nuevo». Son discretos a
// propósito: se descubren solos. Se apagan en el menú y con «reducir movimiento».

import { memo, useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import { Fuegos } from "./Fuegos";
import { fondoDe, vidrio, type FondoNuevo, type Tema } from "@/lib/tablero/nuevo";

/** Al azar pero siempre igual: el servidor y el navegador pintan lo mismo. */
function azar(semilla: number): () => number {
  let s = semilla;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COPOS: CSSProperties[] = Array.from({ length: 70 }, (_, i) => {
  const z = i % 4 ? 1.6 : 3;
  const t = 16 + ((i * 5) % 13);
  return {
    left: `${((i * 61.8 + 3) % 100).toFixed(1)}%`,
    width: z,
    height: z,
    opacity: Number((0.3 + ((i * 3) % 5) * 0.09).toFixed(2)),
    "--x": `${((i * 13) % 50) - 25}px`,
    animationDuration: `${t}s`,
    animationDelay: `-${((i * 4.3) % t).toFixed(1)}s`,
  } as CSSProperties;
});

const ESTRELLAS: { titila: boolean; estilo: CSSProperties }[] = [];
const az = azar(11);
while (ESTRELLAS.length < 64) {
  const x = az() * 100;
  const y = az() * 100;
  // Nunca encima del planeta, ni de su lado oscuro.
  if (((x - 55.65) / 22.5) ** 2 + ((y - 54.5) / 33.8) ** 2 < 1) continue;
  const k = ESTRELLAS.length;
  const z = k % 7 ? 1.5 : 2.4;
  const titila = k % 3 === 0;
  ESTRELLAS.push({
    titila,
    estilo: {
      left: `${x.toFixed(1)}%`,
      top: `${y.toFixed(1)}%`,
      width: z,
      height: z,
      ...(titila
        ? { animationDuration: `${6 + ((k * 7) % 9)}s`, animationDelay: `-${((k * 3.7) % 14).toFixed(1)}s` }
        : { opacity: Number((0.22 + ((k * 5) % 7) * 0.05).toFixed(2)) }),
    },
  });
}

const POLVO: CSSProperties[] = Array.from({ length: 30 }, () => {
  const z = Number((2 + az() * 4).toFixed(1));
  return {
    left: `${(az() * 92).toFixed(1)}%`,
    top: `${(12 + az() * 72).toFixed(1)}%`,
    width: z,
    height: z,
    "--o": (0.3 + az() * 0.4).toFixed(2),
    "--x": `${(40 + az() * 80).toFixed(0)}px`,
    "--y": `${(az() * 80 - 55).toFixed(0)}px`,
    animationDuration: `${(28 + az() * 26).toFixed(0)}s`,
    animationDelay: `-${(az() * 50).toFixed(0)}s`,
  } as CSSProperties;
});

const PIXEL: Record<string, string> = { W: "#e9eef7", S: "#8d99ad", B: "#6fb1ff", Y: "#ffd27a", F: "#ff9d5c" };
const COHETE = ["..SS.......", "..WWSS.....", "FWWWWWWW...", "FWWWWWBBWW.", "FWWWWWWW...", "..WWSS.....", "..SS......."];
const PLATILLO = ["....BBB....", "...BBBBB...", ".WWWWWWWWW.", "WWYWWYWWYWW", "..SSSSSSS.."];

function Nave({ dibujo }: { dibujo: string[] }) {
  return (
    <svg viewBox={`0 0 ${dibujo[0].length} ${dibujo.length}`} width={dibujo[0].length * 2} height={dibujo.length * 2}>
      {dibujo.flatMap((linea, y) =>
        [...linea].map((c, x) => (c === "." ? null : <path key={`${x}-${y}`} fill={PIXEL[c]} className={c === "F" ? "n-fuego" : undefined} d={`M${x} ${y}h1v1h-1z`} />)),
      )}
    </svg>
  );
}

/** Lo que se mueve sobre la foto `fondo`. `dentro`: bajo las fichas, más tenue que en el inicio. */
export const Detalles = memo(function Detalles({ fondo, dentro = false }: { fondo: string; dentro?: boolean }) {
  const caja = useRef<HTMLDivElement>(null);
  // El mismo reloj en el inicio y adentro: al entrar, la nave sigue donde iba.
  useEffect(() => {
    caja.current?.getAnimations?.({ subtree: true }).forEach((a) => {
      a.startTime = 0;
    });
  }, [fondo]);
  if (fondo !== "nieve" && fondo !== "planeta" && fondo !== "tarde" && fondo !== "fuegos") return null;
  return (
    <div className={`n-detalles n-de-${fondo}${dentro ? " dentro" : ""}`} aria-hidden="true" ref={caja}>
      {fondo === "fuegos" ? (
        // Dentro del tablero cruzaban el texto de las fichas (decisión 285).
        dentro ? null : <Fuegos />
      ) : fondo === "nieve" ? (
        COPOS.map((e, i) => <i key={i} className="n-copo" style={e} />)
      ) : (
        <div className="n-cuadro">
          {fondo === "planeta" ? (
            <>
              {ESTRELLAS.map((e, i) => (
                <i key={i} className={`n-estrella${e.titila ? " titila" : ""}`} style={e.estilo} />
              ))}
              <div className="n-tras">
                <div className="n-nave">
                  <Nave dibujo={COHETE} />
                </div>
                <div className="n-nave b">
                  <Nave dibujo={PLATILLO} />
                </div>
              </div>
            </>
          ) : (
            <>
              <i className="n-rayo" />
              <i className="n-rayo b" />
              <i className="n-rayo c" />
              {POLVO.map((e, i) => (
                <i key={i} className="n-polvo" style={e} />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
});

const rutaFondo = (id: string) => `/fondos/nuevo/${id}.jpg`;
export const rutaMini = (id: string) => `/fondos/nuevo/mini-${id}.jpg`;

/** La foto con su velo de noche: la que es de día se oscurece un poco de 19:00 a 6:00. */
export function estiloFoto(f: FondoNuevo, noche: boolean): CSSProperties {
  const velo = f.deDia && noche ? "linear-gradient(rgba(5,9,20,.55),rgba(5,9,20,.55))," : "";
  return { backgroundImage: `${velo}url("${rutaFondo(f.id)}")` };
}

/** Pone en la raíz la paleta, el vidrio y dónde cae la foto; al salir los quita. */
export function useEscena(id: string, tema: Tema, ver: number, noche: boolean) {
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    raiz.dataset.nuevo = tema;
    raiz.dataset.foto = id;
    raiz.toggleAttribute("data-foto-noche", noche && fondoDe(id).deDia);
    // Los diálogos que todavía son los de siempre siguen esta misma paleta.
    raiz.toggleAttribute("data-night", tema === "oscuro");
    if (tema === "claro") raiz.setAttribute("data-theme", "light");
    else raiz.removeAttribute("data-theme");
    const variables = { ...vidrio(ver, tema === "claro"), ...(tema === "oscuro" ? { "--tono": fondoDe(id).tono } : {}) };
    const puestas = Object.entries(variables).map(([k, v]) => [`--n${k.slice(1)}`, v]);
    puestas.forEach(([k, v]) => raiz.style.setProperty(k, v));
    // La barra de la hora y la batería, del mismo color que el borde de arriba.
    const barra = document.createElement("meta");
    barra.name = "theme-color";
    barra.content = tema === "claro" ? "#fafbfc" : fondoDe(id).tono;
    document.head.append(barra);
    return () => {
      puestas.forEach(([k]) => raiz.style.removeProperty(k));
      barra.remove();
    };
  }, [id, tema, ver, noche]);

  // La foto y su copia desenfocada caen en el mismo lugar, y los detalles sobre ella.
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    const medir = () => {
      const m = 62;
      const [W, H, alto] = [window.innerWidth, window.innerHeight, fondoDe(id).alto];
      const k = Math.max((W + 2 * m) / 2000, (H + 2 * m) / alto);
      const [w, h] = [2000 * k, alto * k];
      const datos = { w, h, x: (W - w) / 2, y: -m + (H + 2 * m - h) * 0.4 };
      Object.entries(datos).forEach(([n, v]) => raiz.style.setProperty(`--n-f${n}`, `${v.toFixed(1)}px`));
    };
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, [id]);

  useEffect(
    () => () => {
      const raiz = document.documentElement;
      delete raiz.dataset.nuevo;
      delete raiz.dataset.foto;
      ["data-foto-noche", "data-night", "data-theme"].forEach((a) => raiz.removeAttribute(a));
      ["w", "h", "x", "y"].forEach((n) => raiz.style.removeProperty(`--n-f${n}`));
    },
    [],
  );
}
