"use client";

// Iconos de línea del diseño nuevo: una sola cuadrícula de 24 y un solo trazo. Heredan el color.

import { createContext, useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { leerPinta } from "@/lib/tablero/robots";
import { Bichito } from "./Bichito";
import { DibujoEtiqueta } from "../tablero/MarcaEtiqueta";
import type { Etiqueta } from "@/lib/tablero/tipos";

const D = {
  mas: "M12 5v14M5 12h14",
  x: "M6 6l12 12M18 6L6 18",
  atras: "M14.5 5.5L8 12l6.5 6.5",
  adelante: "M9.5 5.5L16 12l-6.5 6.5",
  abajo: "M5.5 9l6.5 6.5L18.5 9",
  ok: "M5 12.5l4.5 4.5L19 7.5",
  regresa: "M8.5 6L4.5 10l4 4M4.5 10h10a5 5 0 0 1 0 10H11",
  urge: "M12 6.5v6.5M12 17v.4",
  burbuja: "M20 11.5a7.5 7.5 0 0 1-11 6.6L4.5 19.5l1.4-4A7.5 7.5 0 1 1 20 11.5z",
  sube: "M12 19V5M6 11l6-6 6 6",
  campana: "M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2.2 2.2 0 0 0 4 0",
  caja: "M4 5.5h16v4H4zM5.5 9.5V18a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9.5M10 13h4",
  grande: "M14 4.5h5.5V10M19.5 4.5l-6.5 6.5M10 19.5H4.5V14M4.5 19.5L11 13",
  chico: "M19.5 4.5L13.5 10.5M13.5 5.5v5h5M4.5 19.5l6-6M5.5 13.5h5v5",
  dado: "M7 4.5h10A2.5 2.5 0 0 1 19.5 7v10a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 17V7A2.5 2.5 0 0 1 7 4.5zM9 9v.2M15 9v.2M12 12v.2M9 15v.2M15 15v.2",
  repetir: "M4.5 11a7 7 0 0 1 12.5-3.5L19 9.5M19 5v4.5h-4.5M19.5 13A7 7 0 0 1 7 16.5L5 14.5M5 19v-4.5h4.5",
  estrella: "M12 4.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4-3.9-3.8 5.4-.8z",
  lista: "M4 6.5l1.3 1.3L8 5.2M4 12.5l1.3 1.3L8 11.2M4 18.5l1.3 1.3L8 17.2M12 6.5h8M12 12.5h8M12 18.5h8",
  micro: "M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5",
  clip: "M19.5 11.5l-7.6 7.6a4.6 4.6 0 0 1-6.5-6.5l7.9-7.9a3.1 3.1 0 0 1 4.4 4.4l-7.9 7.9a1.6 1.6 0 0 1-2.2-2.2l7.1-7.1",
  filtro: "M4.5 7.5h15M7.5 12.5h9M10.5 17.5h3",
  menu: "M4.5 7.5h15M4.5 12h15M4.5 16.5h15",
  tocar: "M8.5 5.5v13l10-6.5z",
  pausa: "M9 6v12M15 6v12",
  descarga: "M12 4.5v11M7 11l5 5 5-5M5 19.5h14",
  correo: "M4 6.5h16v11H4zM4.5 7l7.5 6 7.5-6",
  cara: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM9.2 10v.2M14.8 10v.2M8.8 14c.8 1.1 1.9 1.7 3.2 1.7s2.4-.6 3.2-1.7",
  etiqueta: "M4.5 12V5.5a1 1 0 0 1 1-1H12l7.5 7.5-7.5 7.5zM8.6 8.6v.1",
  pendiente: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM8.6 12.3l2.4 2.4 4.5-4.9",
  camara: "M4.5 8.5h3.2l1.5-2.3h5.6l1.5 2.3h3.2v9.3h-15zM15 12.8a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  lapiz: "M5 19l.9-3.8L16.4 4.7a1.7 1.7 0 0 1 2.4 0l.5.5a1.7 1.7 0 0 1 0 2.4L8.8 18.1zM14.6 6.5l2.9 2.9",
  basura: "M5 7h14M10 7V4.8h4V7M7 7l.8 12.2h8.4L17 7M10.6 10.6v5.4M13.4 10.6v5.4",
  calendario: "M4.5 9.8h15M6.5 5.5h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2zM8.5 3.5v3.5M15.5 3.5v3.5",
  reloj: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM12 7.8V12l2.8 1.8",
  mudo: "M4.5 9.8v4.4h3l4.5 3.8V6L7.5 9.8zM15.5 9.8l4.5 4.4M20 9.8l-4.5 4.4",
  fijo: "M9 4.5h6l-.8 6 3.3 3.5h-11l3.3-3.5zM12 14v6",
  bandeja: "M4.5 13.5l2.300-7h10.400l2.300 7v4.500h-15zM4.500 13.500h4.200c.3 1.600 1.600 2.600 3.300 2.600s3-1 3.300-2.600h4.200",
  avion: "M19.500 4.500L4 10.400l6.400 3.200 3.200 6.400zM19.500 4.500l-9.100 9.100",
  ojo: "M3.5 12c2-3.700 4.900-5.500 8.500-5.500s6.500 1.800 8.500 5.500c-2 3.700-4.900 5.500-8.500 5.500S5.500 15.700 3.500 12zM14.600 12a2.600 2.600 0 1 1-5.200 0 2.600 2.600 0 0 1 5.200 0z",
  calma: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM8.5 12h7",
  casa: "M4.5 11.5L12 5l7.5 6.5M6.5 10v9h11v-9M10.3 19v-4.800h3.400V19",
  engrane: "M10.6 6.0L10.7 3.8L13.3 3.8L13.4 6.0L15.3 6.7L16.9 5.3L18.7 7.1L17.3 8.7L18.0 10.6L20.2 10.7L20.2 13.3L18.0 13.4L17.3 15.3L18.7 16.9L16.9 18.7L15.3 17.3L13.4 18.0L13.3 20.2L10.7 20.2L10.6 18.0L8.7 17.3L7.1 18.7L5.3 16.9L6.7 15.3L6.0 13.4L3.8 13.3L3.8 10.7L6.0 10.6L6.7 8.7L5.3 7.1L7.1 5.3L8.7 6.7zM14.6 12a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0z",
  luna: "M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z",
} as const;

export type NombreIcono = keyof typeof D | "lupa" | "tablero" | "equipo" | "puntos" | "sol";

export function Icono({ i, className }: { i: NombreIcono; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      {i === "lupa" ? (
        <>
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4 4" />
        </>
      ) : i === "tablero" ? (
        <>
          <rect x="4" y="5" width="4.4" height="14" rx="1.5" />
          <rect x="10.8" y="5" width="4.4" height="9.5" rx="1.5" />
          <path d="M19 5.8v5" />
        </>
      ) : i === "equipo" ? (
        <>
          <circle cx="9" cy="8.5" r="3.2" />
          <path d="M3.5 19c.3-3.4 2.5-5.2 5.5-5.2s5.2 1.8 5.5 5.2M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17 14.2c2 .6 3.3 2.2 3.5 4.8" />
        </>
      ) : i === "puntos" ? (
        <>
          <circle cx="5.5" cy="12" r=".6" />
          <circle cx="12" cy="12" r=".6" />
          <circle cx="18.5" cy="12" r=".6" />
        </>
      ) : i === "sol" ? (
        <>
          <circle cx="12" cy="12" r="3.8" />
          <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M18 6l-1.4 1.4M7.4 16.6L6 18" />
        </>
      ) : (
        <path d={D[i]} />
      )}
    </svg>
  );
}

/** El isotipo de intra, sin fondo: claro en oscuro y oscuro en claro. */
export function Isotipo() {
  return (
    <svg viewBox="0 0 1494 2000" aria-hidden="true" className="n-iso">
      <path d="M2 735A746 735 0 0 1 1494 748A728 716 0 0 1 776 1464H57A57 57 0 0 1 0 1407V1275A57 57 0 0 1 57 1218H766A500 500 0 0 0 1112 1071A480 480 0 0 0 1237 745A491 494 0 0 0 255 733V963A57 57 0 0 1 198 1020H59A57 57 0 0 1 2 963ZM57 1753H1437A57 57 0 0 1 1494 1810V1943A57 57 0 0 1 1437 2000H57A57 57 0 0 1 0 1943V1810A57 57 0 0 1 57 1753Z" />
    </svg>
  );
}

// Dibujo por nombre, para las etiquetas de siempre; si la persona le puso icono, manda el suyo.
const POR_NOMBRE: Record<string, string> = {
  marketing: "M4 10v4h3l8 4.5v-13L7 10zM18.5 9.5a4 4 0 0 1 0 5",
  ventas: "M4 16.5l5.5-5.5 4 4L20 8.5M15 8h5v5",
  finanzas: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM14.6 9.6c-.5-.8-1.4-1.2-2.6-1.2-1.5 0-2.6.7-2.6 1.8 0 2.6 5.3 1.1 5.3 3.7 0 1.1-1.2 1.8-2.7 1.8-1.3 0-2.3-.5-2.8-1.3M12 6.8v10.4",
  operacion: "M4 8h9M17 8h3M4 16h3M11 16h9M17 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM11 16a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
  producto: "M12 4l7.5 4v8L12 20l-7.5-4V8zM4.5 8l7.5 4 7.5-4M12 12v8",
};
const GENERICA = "M4 5.5V12l8 8 7.5-7.5-8-8H5A1 1 0 0 0 4 5.5zM8.5 9h.1";

/** Sin color: el color es señal (urge, hecho), no adorno. */
export function IconoEtiqueta({ etiqueta }: { etiqueta: Etiqueta }) {
  if (etiqueta.icon)
    return (
      <span className="n-eti-ic">
        <DibujoEtiqueta icono={etiqueta.icon} />
      </span>
    );
  const clave = etiqueta.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="n-eti-ic">
      <path d={POR_NOMBRE[clave] ?? GENERICA} />
    </svg>
  );
}

/** El bichito de Claude: el único icono con color propio, porque es su marca. */
export function Claude() {
  return (
    <svg viewBox="0 0 12 8" className="n-claude" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#cd7b5f" d="M2 0h8v2h2v2h-2v4H9V6H8v2H7V6H5v2H4V6H3v2H2V4H0V2h2z" />
      <path fill="#111" d="M3 1h1v1H3zM8 1h1v1H8z" />
    </svg>
  );
}

export function iniciales(nombre: string): string {
  const p = nombre.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase();
}

/** La foto y el tono de cada quien, por nombre. */
export interface DeCara {
  tono: number;
  foto?: string;
  aqui?: boolean;
  ocupado?: string;
  estado?: string;
  /** Es un robot: su avatar. */
  robot?: string;
}
const Caras = createContext<ReadonlyMap<string, DeCara>>(new Map());
export const DarCaras = Caras.Provider;

export function Cara({ nombre, foto: propia, chica, vivo, sinEstado }: { nombre: string; foto?: string | null; chica?: boolean; /** Donde su estado ya se lee. */ sinEstado?: boolean; /** Con su punto: rojo si está en junta, verde si está en Mi día. */ vivo?: boolean }) {
  const suya = useContext(Caras).get(nombre);
  if (suya?.robot !== undefined)
    return (
      <span className={`n-cara r${chica ? " s" : ""}`} aria-hidden="true">
        <Bichito de={leerPinta(suya.robot, nombre)} />
      </span>
    );
  const foto = propia ?? suya?.foto;
  const cara = (
    <span className={`n-cara${chica ? " s" : ""}${suya && !foto ? " t" : ""}`} aria-hidden="true" style={(foto ? { backgroundImage: `url("${foto}")` } : suya ? { "--tono": suya.tono } : undefined) as CSSProperties}>
      {foto ? "" : iniciales(nombre)}
    </span>
  );
  if (!vivo) return cara;
  const dice = suya?.ocupado ?? (suya?.aqui ? "Está en Mi día" : "");
  const estado = sinEstado ? "" : suya?.estado;
  return (
    <span className={`n-viva${dice ? " si" : ""}${estado ? " est" : ""}`}>
      {cara}
      {estado ? <Senal texto={estado} /> : null}
      {dice ? <i role="img" className={suya?.ocupado ? "j" : undefined} aria-label={dice} title={dice} /> : null}
    </span>
  );
}

/** Tres puntitos en la foto: trae un estado. Se lee al pasar el cursor por ellos, o al tocarlos. */
function Senal({ texto }: { texto: string }) {
  const [en, setEn] = useState<{ x: number; y: number; arriba: boolean } | null>(null);
  const reloj = useRef(0);
  const cerrar = () => {
    clearTimeout(reloj.current);
    setEn(null);
  };
  const abrir = (e: { currentTarget: Element }) => {
    const r = e.currentTarget.getBoundingClientRect();
    const arriba = r.bottom + 70 > window.innerHeight;
    setEn({ x: Math.min(r.left + r.width / 2, window.innerWidth - 40), y: arriba ? r.top - 8 : r.bottom + 8, arriba });
  };
  useEffect(() => {
    if (!en) return;
    const fuera = () => setEn(null);
    window.addEventListener("scroll", fuera, true);
    document.addEventListener("pointerdown", fuera);
    return () => {
      window.removeEventListener("scroll", fuera, true);
      document.removeEventListener("pointerdown", fuera);
      clearTimeout(reloj.current);
    };
  }, [en]);
  return (
    <>
      <span
        className="n-senal"
        role="img"
        aria-label={`Estado: ${texto}`}
        onPointerEnter={(e) => e.pointerType === "mouse" && abrir(e)}
        onPointerLeave={(e) => e.pointerType === "mouse" && cerrar()}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          // La foto va dentro de un botón: aquí solo se lee.
          e.stopPropagation();
          e.preventDefault();
          if (en) return;
          abrir(e);
          reloj.current = window.setTimeout(() => setEn(null), 4000);
        }}
      >
        <u />
        <u />
        <u />
      </span>
      {en
        ? createPortal(
            <span className={`n-dice${en.arriba ? " arriba" : ""}`} aria-hidden="true" style={{ "--x": `${en.x}px`, "--y": `${en.y}px` } as CSSProperties}>
              {texto}
            </span>,
            document.body,
          )
        : null}
    </>
  );
}

/** El bichito dormido, para cuando Hoy queda en ceros. */
export function Dormido() {
  return (
    <svg viewBox="0 0 12 9" className="n-dormido" aria-hidden="true" shapeRendering="crispEdges">
      <path className="z" fill="currentColor" d="M8 0h2v1H9v1H8zM5 2h1v1H5z" />
      <path fill="#cd7b5f" d="M2 4h8v2h2v2h-2v1H2V8H0V6h2z" />
      <path fill="#111" d="M2 6h2v1H2zM8 6h2v1H8z" />
    </svg>
  );
}
