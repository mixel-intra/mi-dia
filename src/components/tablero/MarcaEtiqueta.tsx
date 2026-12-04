// La marca de una etiqueta (paquete 1, punto 12): un punto de su color o, si tiene, su icono de
// línea en ese color. Los iconos son los del prototipo (LICON).

import type { ReactNode } from "react";

const trazo = { fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const DIBUJOS: Record<string, ReactNode> = {
  coin: (
    <>
      <circle cx="6" cy="6" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M6 3.6v4.8M7.4 4.7c-.3-.4-.8-.6-1.4-.6-.8 0-1.3.4-1.3 1s.5.8 1.3.9c.9.1 1.4.4 1.4 1s-.6 1-1.4 1c-.7 0-1.2-.3-1.5-.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </>
  ),
  user: (
    <>
      <circle cx="6" cy="4" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M1.8 10.6c.5-2 2.1-3.1 4.2-3.1s3.7 1.1 4.2 3.1" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  mega: <path d="M1.6 4.8v2.4h1.8l4.4 2.6V2.2L3.4 4.8zM9.8 4.6c.5.4.8.9.8 1.4s-.3 1-.8 1.4" {...trazo} />,
  gear: (
    <>
      <circle cx="6" cy="6" r="1.8" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path
        d="M6 1.2v1.6M6 9.2v1.6M1.2 6h1.6M9.2 6h1.6M2.6 2.6l1.1 1.1M8.3 8.3l1.1 1.1M2.6 9.4l1.1-1.1M8.3 3.7l1.1-1.1"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </>
  ),
  star: <path d="M6 1.5l1.4 2.9 3.1.4-2.3 2.2.6 3.1L6 8.6l-2.8 1.5.6-3.1L1.5 4.8l3.1-.4z" {...trazo} />,
  bolt: <path d="M6.8 1.2L2.6 6.8h3l-.6 4 4.4-5.8h-3z" {...trazo} />,
  heart: (
    <path d="M6 10.2S1.6 7.6 1.6 4.6c0-1.4 1.1-2.4 2.3-2.4.9 0 1.6.5 2.1 1.2.5-.7 1.2-1.2 2.1-1.2 1.2 0 2.3 1 2.3 2.4 0 3-4.400 5.6-4.4 5.6z" {...trazo} />
  ),
  flag: <path d="M2.6 10.800V1.6M2.6 2.2h6.6L7.6 4.6l1.600 2.400H2.6" {...trazo} />,
  ai: (
    <>
      <path d="M5 1.8l.9 2.3 2.3.9-2.3.9L5 8.200l-.9-2.300-2.300-.9 2.300-.9z" {...trazo} />
      <path d="M9.200 6.800l.5 1.200 1.200.5-1.200.5-.5 1.200-.5-1.200-1.200-.5 1.200-.5z" {...trazo} strokeWidth={1.1} />
    </>
  ),
};

const NOMBRES: Record<string, string> = {
  coin: "moneda",
  user: "persona",
  mega: "megáfono",
  gear: "engrane",
  star: "estrella",
  bolt: "rayo",
  heart: "corazón",
  flag: "bandera",
  ai: "IA",
};

/** Cómo se llama un icono, para quien usa lector de pantalla. */
export function nombreIcono(icono: string): string {
  return NOMBRES[icono] ?? icono;
}

/** El dibujo solo (12 × 12), para el selector de iconos. */
export function DibujoEtiqueta({ icono }: { icono: string }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      {DIBUJOS[icono]}
    </svg>
  );
}

export function MarcaEtiqueta({ color, icono }: { color: string; icono?: string }) {
  return icono && DIBUJOS[icono] ? (
    <span className={icono === "ai" ? "tag-ic ia" : "tag-ic"} style={{ color }}>
      <DibujoEtiqueta icono={icono} />
    </span>
  ) : (
    <i style={{ background: color }} />
  );
}
