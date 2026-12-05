"use client";

// Los botones se llaman como se ven («0/4 Hoy», «1/6 Enviados»; WCAG 2.5.3) y el detalle va
// como descripción para el lector de pantalla.
//
// La columna de la derecha (docs/03, «Columna derecha: tres anillos»; docs/06, «Anillos»):
// Hoy (entra o sale del modo concentración), Racha (5 puntitos de lunes a viernes; roja con 5
// o más) y, tras una raya, Enviados (abre el panel; punto azul si hay novedades).
// En el teléfono van en una tira arriba.

import { useEffect, useRef } from "react";
import type { Racha } from "@/lib/tablero/dia";
import { textoRacha } from "@/lib/tablero/dia";
import { sinMovimiento } from "../cielo/movimiento";

const VUELTA = 119.38;

function Arco({ fraccion, clase }: { fraccion: number; clase: string }) {
  const f = Math.max(0, Math.min(1, fraccion));
  return (
    <circle
      className={`arc ${clase}`}
      cx="25"
      cy="25"
      r="19"
      fill="none"
      strokeWidth="4"
      strokeLinecap="round"
      strokeDasharray={VUELTA}
      strokeDashoffset={VUELTA * (1 - f)}
      transform="rotate(-90 25 25)"
    />
  );
}

/** El anillo da un pequeño brinco cuando cambia su número (docs/07, «Anillos y racha»). */
function useBrinco<T extends HTMLElement>(valor: string) {
  const ref = useRef<T>(null);
  const antes = useRef(valor);
  useEffect(() => {
    const el = ref.current;
    if (antes.current !== valor && el && !sinMovimiento()) {
      el.classList.remove("tick");
      void el.offsetWidth;
      el.classList.add("tick");
    }
    antes.current = valor;
  }, [valor]);
  return ref;
}

interface Props {
  hoy: { valor: string; fraccion: number; etiqueta: string };
  racha: Racha;
  enviados: { resueltos: number; total: number; novedades: number };
  concentrado: boolean;
  /** Llevas menos de lo que toca a esta hora: la etiqueta dice «Vas atrás» (paquete 1, punto 14). */
  atras?: boolean;
  alConcentrar: () => void;
  alAbrirEnviados: () => void;
}

export function Anillos({ hoy, racha, enviados, concentrado, atras = false, alConcentrar, alAbrirEnviados }: Props) {
  const hoyRef = useBrinco<HTMLButtonElement>(hoy.valor);
  const rachaRef = useBrinco<HTMLDivElement>(String(racha.dias));
  const enviadosRef = useBrinco<HTMLButtonElement>(`${enviados.resueltos}/${enviados.total}`);
  const valorRacha = textoRacha(racha.dias);
  return (
    <aside className="dock glass" aria-label="Resumen de avance">
      <button
        ref={hoyRef}
        className={`stat stat-btn${atras ? " behind" : ""}`}
        id="stDay"
        type="button"
        aria-pressed={concentrado}
        aria-describedby="stDayDesc"
        title={concentrado ? "Salir de concentración" : "Modo concentración: ver solo tu día"}
        onClick={alConcentrar}
      >
        <svg className="ring" viewBox="0 0 50 50" aria-hidden="true">
          <circle className="trk" cx="25" cy="25" r="19" fill="none" strokeWidth="4" />
          <Arco fraccion={hoy.fraccion} clase="arc-all" />
          <path className="ico" d="M19.5 25.5l3.8 3.8 7.2-8.2" />
        </svg>
        <span className="txt">
          <b>{hoy.valor}</b>
          <span className="lbl">{atras ? "Vas atrás" : "Hoy"}</span>
        </span>
      </button>
      <span className="sr-only" id="stDayDesc">
        {hoy.etiqueta}. {atras ? "Vas atrás para la hora que es. " : ""}{concentrado ? "Sal de concentración" : "Modo concentración: ver solo tu día"}
      </span>
      <div
        ref={rachaRef}
        className={`stat${racha.roja ? " hot" : ""}`}
        id="stStreak"
        role="img"
        aria-label={`Racha: ${racha.dias} ${racha.dias === 1 ? "día hábil seguido" : "días hábiles seguidos"} cerrando pendientes`}
      >
        <svg className="ring" viewBox="0 0 50 50" aria-hidden="true">
          <circle className="trk" cx="25" cy="25" r="19" fill="none" strokeWidth="4" />
          <Arco fraccion={racha.dias / 5} clase="arc-streak" />
          <path className="ico" d="M25 17c.6 2.8 4.6 4.6 4.6 8.6a4.6 4.6 0 0 1-9.2 0c0-1.7.8-3 1.8-3.8.2 1.2.9 1.9 1.6 1.9-.3-2.6.2-4.9 1.2-6.7z" />
        </svg>
        <span className="txt">
          <b>{valorRacha}</b>
          <span className="lbl">Racha</span>
          <span className="week" aria-hidden="true">
            {racha.semana.map((d, i) => (
              <i key={i} className={`${d.encendido ? "on" : ""}${d.hoy ? " now" : ""}`} />
            ))}
          </span>
        </span>
      </div>
      <span className="dock-sep" aria-hidden="true" />
      <button
        ref={enviadosRef}
        className="stat stat-btn"
        id="stSent"
        type="button"
        aria-haspopup="dialog"
        aria-describedby="stSentDesc"
        onClick={alAbrirEnviados}
      >
        <svg className="ring" viewBox="0 0 50 50" aria-hidden="true">
          <circle className="trk" cx="25" cy="25" r="19" fill="none" strokeWidth="4" />
          <Arco fraccion={enviados.total ? enviados.resueltos / enviados.total : 0} clase="arc-sent" />
          <path className="ico" d="M32 18.5l-13 4.9 5 2.2 2.2 5z M24 25.6l3.6-3.2" />
        </svg>
        <span className="txt">
          <b>
            {enviados.resueltos}/{enviados.total}
          </b>
          <span className="lbl">Enviados</span>
        </span>
        {enviados.novedades ? <span className="news" /> : null}
      </button>
      <span className="sr-only" id="stSentDesc">
        {enviados.resueltos} de {enviados.total} resueltos
        {enviados.novedades ? `. ${enviados.novedades} ${enviados.novedades === 1 ? "novedad" : "novedades"}` : ""}. Abrir seguimiento
      </span>
    </aside>
  );
}
