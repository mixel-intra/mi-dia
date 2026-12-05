"use client";

// «Repetir» en la ficha (paquete 1, punto 6): un selector dentro de «Más detalles». Las opciones
// son «No se repite», Diario, Semanal y Mensual, en una lista agrupada como las de iOS (decisión
// 149); los controles de cada una van debajo y arrancan en el día ancla (la Entrega deseada si
// hay; si no, hoy). Mensual es una vez al mes, el día que se elija en la cuadrícula. Con regla, una frase la dice completa y cuándo toca la próxima.

import { useEffect, useRef, useState } from "react";
import {
  FRECUENCIAS,
  acotarCada,
  campoVacio,
  fraseRegla,
  nombreDelDia,
  nombreUnidad,
  reglaDelCampo,
  textoRegla,
  type CampoRepetir,
  type Frecuencia,
} from "@/lib/tablero/repetir";

interface Props {
  campo: CampoRepetir;
  alCambiar: (campo: CampoRepetir) => void;
  /** El día al que está anclada la ficha. */
  ancla: string;
  hoy: string;
}

/** L M M J V S D: de lunes a domingo (0 = domingo). */
const SEMANA = [1, 2, 3, 4, 5, 6, 0];
const DIAS_DEL_MES = Array.from({ length: 31 }, (_, k) => k + 1);

function Flechas() {
  return (
    <svg aria-hidden="true" width="10" height="16" viewBox="0 0 10 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 6l3-3 3 3M2 10l3 3 3-3" />
    </svg>
  );
}

export function SelectorRepetir({ campo, alCambiar, ancla, hoy }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const seRepite = campo.cada !== "";
  const regla = reglaDelCampo(campo, ancla);
  const [eligiendoDia, setEligiendoDia] = useState(false);

  // Los controles aparecen con un deslizamiento corto (sin él con «reducir movimiento»).
  const antes = useRef(seRepite);
  useEffect(() => {
    const abrio = seRepite && !antes.current;
    antes.current = seRepite;
    const el = caja.current;
    if (!abrio || !el || typeof el.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate(
      [
        { opacity: 0, transform: "translateY(-6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 280, easing: "cubic-bezier(.2,.8,.2,1)" },
    );
  }, [seRepite]);

  /**
   * Al pasar de «No se repite» a una frecuencia, los controles arrancan en el día ancla de ahora.
   * Mensual es una vez al mes: no hay «cada 2 meses».
   */
  const elegir = (cada: Frecuencia) => {
    const base = campo.cada === "" ? campoVacio(ancla) : campo;
    alCambiar({ ...base, cada, n: cada === "month" ? 1 : base.n });
  };

  const alternarDia = (dia: number) => {
    const puestos = campo.days.includes(dia);
    // Siempre queda al menos uno.
    if (puestos && campo.days.length === 1) return;
    alCambiar({ ...campo, days: puestos ? campo.days.filter((d) => d !== dia) : [...campo.days, dia] });
  };

  const n = acotarCada(campo.n);
  // Una regla guardada de «el primer viernes» o «el último día hábil» se dice tal cual hasta que se elige un día.
  const diaElegido = campo.mk === "dom" ? String(campo.dom) : regla ? textoRegla(regla).split(", ").slice(1).join(", ") : "";

  return (
    <div className="field rp" id="fRecField">
      <div className="rp-group">
        <div className="rp-row">
          <label htmlFor="fRec">Repetir</label>
          <span className="rp-val">
            <select id="fRec" value={campo.cada} onChange={(e) => elegir(e.target.value as Frecuencia)}>
              {FRECUENCIAS.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.texto}
                </option>
              ))}
            </select>
            <Flechas />
          </span>
        </div>
        {campo.cada === "day" || campo.cada === "week" ? (
          <div className="rp-row" id="fRecCada">
            <span>Cada</span>
            <span className="rp-val">
              <span className="rp-num">
                <span id="fRecN">{n}</span> <span id="fRecU">{nombreUnidad(campo.cada, n)}</span>
              </span>
              <span className="rp-step">
                <button type="button" aria-label="Menos" disabled={n <= 1} onClick={() => alCambiar({ ...campo, n: acotarCada(n - 1) })}>
                  −
                </button>
                <button type="button" aria-label="Más" disabled={n >= 30} onClick={() => alCambiar({ ...campo, n: acotarCada(n + 1) })}>
                  +
                </button>
              </span>
            </span>
          </div>
        ) : null}
      </div>
      <p className="rec-sum" id="fRecSum" aria-live="polite" hidden={!regla}>
        {regla ? fraseRegla(regla, hoy) : ""}
      </p>
      {seRepite ? (
        <div className="rp-group" id="fRecCustom" ref={caja}>
          {campo.cada === "week" ? (
            <div className="rp-days" id="fRecDays" role="group" aria-label="Qué días de la semana">
              {SEMANA.map((d) => (
                <button type="button" key={d} data-dow={d} aria-pressed={campo.days.includes(d)} aria-label={nombreDelDia(d)} onClick={() => alternarDia(d)}>
                  <span>{nombreDelDia(d).charAt(0).toUpperCase()}</span>
                </button>
              ))}
            </div>
          ) : null}
          {campo.cada === "day" ? (
            <label className="rp-row" id="fRecBizRow">
              <span>Solo de lunes a viernes</span>
              <input type="checkbox" id="fRecBiz" className="sw" checked={campo.biz} onChange={(e) => alCambiar({ ...campo, biz: e.target.checked })} />
            </label>
          ) : null}
          {campo.cada === "month" ? (
            <>
              <button type="button" className="rp-row" id="fRecDom" aria-expanded={eligiendoDia} aria-controls="fRecMonth" onClick={() => setEligiendoDia(!eligiendoDia)}>
                <span>El día</span>
                <span className="rp-val" data-on={eligiendoDia}>
                  {diaElegido}
                </span>
              </button>
              {eligiendoDia ? (
                <div className="rp-grid" id="fRecMonth" role="group" aria-label="Día del mes">
                  {DIAS_DEL_MES.map((d) => (
                    <button
                      type="button"
                      key={d}
                      aria-pressed={campo.mk === "dom" && campo.dom === d}
                      aria-label={`Día ${d}`}
                      onClick={() => alCambiar({ ...campo, mk: "dom", dom: d })}
                    >
                      <span>{d}</span>
                    </button>
                  ))}
                </div>
              ) : null}
              {campo.mk === "dom" ? (
                <label className="rp-row" id="fRecLunesRow">
                  <span>Si cae en fin de semana, al lunes</span>
                  <input type="checkbox" id="fRecLunes" className="sw" checked={campo.alLunes} onChange={(e) => alCambiar({ ...campo, alLunes: e.target.checked })} />
                </label>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
