"use client";

// «Repetir» en la ficha (paquete 1, punto 6): un selector dentro de «Más detalles». Las opciones
// se nombran con el día ancla (la Entrega deseada si hay; si no, hoy). «Personalizado…» se abre
// ahí mismo, debajo. Con regla, una frase la dice completa y cuándo toca la próxima.

import { useEffect, useRef } from "react";
import {
  acotarCada,
  campoVacio,
  fraseRegla,
  nombreDelDia,
  nombreUnidad,
  opcionesDelMes,
  opcionesRepetir,
  reglaDelCampo,
  type CadaCuanto,
  type CampoRepetir,
  type OpcionRepetir,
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

export function SelectorRepetir({ campo, alCambiar, ancla, hoy }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const personalizado = campo.opcion === "custom";
  const regla = reglaDelCampo(campo, ancla);

  // Personalizado aparece con un deslizamiento corto (sin él con «reducir movimiento»).
  const antes = useRef(personalizado);
  useEffect(() => {
    const abrio = personalizado && !antes.current;
    antes.current = personalizado;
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
  }, [personalizado]);

  /** Al pasar de «No se repite» a Personalizado, arranca en el día de la fecha ancla. */
  const elegir = (opcion: OpcionRepetir) => {
    if (opcion === "custom" && campo.opcion === "") alCambiar({ ...campo, opcion, days: campoVacio(ancla).days });
    else alCambiar({ ...campo, opcion });
  };

  const alternarDia = (dia: number) => {
    const puestos = campo.days.includes(dia);
    // Siempre queda al menos uno.
    if (puestos && campo.days.length === 1) return;
    alCambiar({ ...campo, days: puestos ? campo.days.filter((d) => d !== dia) : [...campo.days, dia] });
  };

  return (
    <div className="field" id="fRecField">
      <label htmlFor="fRec">Repetir</label>
      <select id="fRec" value={campo.opcion} onChange={(e) => elegir(e.target.value as OpcionRepetir)}>
        {opcionesRepetir(ancla).map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
      {personalizado ? (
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
            <select id="fRecU" aria-label="Periodo" value={campo.unidad} onChange={(e) => alCambiar({ ...campo, unidad: e.target.value as CadaCuanto })}>
              {(["day", "week", "month"] as const).map((u) => (
                <option key={u} value={u}>
                  {nombreUnidad(u, campo.n)}
                </option>
              ))}
            </select>
          </div>
          {campo.unidad === "week" ? (
            <div className="rec-days" id="fRecDays" role="group" aria-label="Qué días de la semana">
              {SEMANA.map((d) => (
                <button type="button" key={d} data-dow={d} aria-pressed={campo.days.includes(d)} aria-label={nombreDelDia(d)} onClick={() => alternarDia(d)}>
                  {nombreDelDia(d).charAt(0).toUpperCase()}
                </button>
              ))}
            </div>
          ) : null}
          {campo.unidad === "month" ? (
            <div className="rec-month" id="fRecMonth" role="radiogroup" aria-label="Qué día del mes">
              {opcionesDelMes(ancla).map((o) => (
                <button type="button" role="radio" key={o.valor} data-mk={o.valor} aria-checked={campo.mk === o.valor} onClick={() => alCambiar({ ...campo, mk: o.valor })}>
                  {o.texto}
                </button>
              ))}
            </div>
          ) : null}
          {campo.unidad === "day" ? (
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
