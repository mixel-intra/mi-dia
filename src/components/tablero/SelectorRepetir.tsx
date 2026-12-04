"use client";

// «Repetir» en la ficha (paquete 1, punto 6): un selector dentro de «Más detalles». Las opciones
// son «No se repite», Diario, Semanal y Mensual; los controles de cada una se abren ahí mismo,
// debajo, y arrancan en el día ancla (la Entrega deseada si hay; si no, hoy). Con regla, una frase la dice completa y cuándo toca la próxima.

import { useEffect, useRef } from "react";
import {
  FRECUENCIAS,
  ORDINALES,
  acotarCada,
  campoVacio,
  fraseRegla,
  nombreDelDia,
  nombreUnidad,
  reglaDelCampo,
  type CampoRepetir,
  type DiaDelMes,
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

export function SelectorRepetir({ campo, alCambiar, ancla, hoy }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const seRepite = campo.cada !== "";
  const regla = reglaDelCampo(campo, ancla);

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

  /** Al pasar de «No se repite» a una frecuencia, los controles arrancan en el día ancla de ahora. */
  const elegir = (cada: Frecuencia) => alCambiar(campo.cada === "" ? { ...campoVacio(ancla), cada } : { ...campo, cada });

  const alternarDia = (dia: number) => {
    const puestos = campo.days.includes(dia);
    // Siempre queda al menos uno.
    if (puestos && campo.days.length === 1) return;
    alCambiar({ ...campo, days: puestos ? campo.days.filter((d) => d !== dia) : [...campo.days, dia] });
  };

  const opcionDelMes = (mk: DiaDelMes, texto: string) => (
    <button type="button" role="radio" data-mk={mk} aria-checked={campo.mk === mk} onClick={() => alCambiar({ ...campo, mk })}>
      {texto}
    </button>
  );

  return (
    <div className="field" id="fRecField">
      <label htmlFor="fRec">Repetir</label>
      <select id="fRec" value={campo.cada} onChange={(e) => elegir(e.target.value as Frecuencia)}>
        {FRECUENCIAS.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
      {campo.cada !== "" ? (
        <div className="rec-custom" id="fRecCustom" ref={caja}>
          <div className="rec-line">
            <span>Cada</span>
            <input
              type="number"
              id="fRecN"
              min={1}
              max={30}
              inputMode="numeric"
              aria-label="Cada cuántos"
              value={campo.n || ""}
              onChange={(e) => alCambiar({ ...campo, n: Number(e.target.value) })}
              onBlur={() => alCambiar({ ...campo, n: acotarCada(campo.n) })}
            />
            <span id="fRecU">{nombreUnidad(campo.cada, campo.n)}</span>
          </div>
          {campo.cada === "week" ? (
            <div className="rec-days" id="fRecDays" role="group" aria-label="Qué días de la semana">
              {SEMANA.map((d) => (
                <button type="button" key={d} data-dow={d} aria-pressed={campo.days.includes(d)} aria-label={nombreDelDia(d)} onClick={() => alternarDia(d)}>
                  {nombreDelDia(d).charAt(0).toUpperCase()}
                </button>
              ))}
            </div>
          ) : null}
          {campo.cada === "month" ? (
            <>
              <div className="rec-month" id="fRecMonth" role="radiogroup" aria-label="Qué día del mes">
                <div className="rec-opt">
                  {opcionDelMes("dom", "El día")}
                  <select id="fRecDom" aria-label="Día del mes" value={campo.dom} onChange={(e) => alCambiar({ ...campo, mk: "dom", dom: Number(e.target.value) })}>
                    {DIAS_DEL_MES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="rec-opt">
                  {opcionDelMes("nth", "El")}
                  <select id="fRecNth" aria-label="Qué semana del mes" value={campo.nth} onChange={(e) => alCambiar({ ...campo, mk: "nth", nth: Number(e.target.value) })}>
                    {ORDINALES.map((o) => (
                      <option key={o.valor} value={o.valor}>
                        {o.texto}
                      </option>
                    ))}
                  </select>
                  <select id="fRecDow" aria-label="Día de la semana" value={campo.dow} onChange={(e) => alCambiar({ ...campo, mk: "nth", dow: Number(e.target.value) })}>
                    {SEMANA.map((d) => (
                      <option key={d} value={d}>
                        {nombreDelDia(d)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="rec-opt">{opcionDelMes("lastbiz", "El último día hábil")}</div>
              </div>
              {campo.mk === "dom" ? (
                <label className="rec-biz" id="fRecLunesRow">
                  <input type="checkbox" id="fRecLunes" className="sw" checked={campo.alLunes} onChange={(e) => alCambiar({ ...campo, alLunes: e.target.checked })} />
                  <span>Si cae en sábado o domingo, pasarlo al lunes</span>
                </label>
              ) : null}
            </>
          ) : null}
          {campo.cada === "day" ? (
            <label className="rec-biz" id="fRecBizRow">
              <input type="checkbox" id="fRecBiz" className="sw" checked={campo.biz} onChange={(e) => alCambiar({ ...campo, biz: e.target.checked })} />
              <span>Solo de lunes a viernes</span>
            </label>
          ) : null}
        </div>
      ) : null}
      <p className="rec-sum" id="fRecSum" aria-live="polite" hidden={!regla}>
        {regla ? fraseRegla(regla, hoy) : ""}
      </p>
    </div>
  );
}
