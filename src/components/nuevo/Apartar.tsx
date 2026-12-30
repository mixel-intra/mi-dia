"use client";

// Apartar tiempo para un pendiente (docs/02, sección 54): propone el primer rato libre y se arrastra.

import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { ABRE, ajustar, chocaCon, CIERRA, cuandoEs, hora, hueco, primerHueco, yaPaso, type Bloque, type Evento } from "@/lib/tablero/calendario";
import { sumarDias } from "@/lib/tiempo/tiempo";
import { movimientoReducido } from "../tablero/useFlip";
import { useOcupado } from "./Calendario";
import { Icono } from "./iconos";
import { useMundo } from "./mundo";

/** Lo que mide una hora, en px. */
const ALTO = 40;
const y = (min: number) => ((min - ABRE) / 60) * ALTO;
type Rato = Pick<Bloque, "dia" | "de" | "a">;
const dice = (r: Rato, hoy: string) => `${cuandoEs(r.dia, hoy)}, ${hora(r.de)} a ${hora(r.a)}`;

export function ApartarTiempo({ fichaId }: { fichaId: string }) {
  const { cal, hoy, ahora } = useMundo();
  const ocupado = useOcupado().filter((e) => e.fichaId !== fichaId);
  const [r, setR] = useState<Rato | null>(null);
  const puesto = cal.bloques.find((b) => b.fichaId === fichaId && !yaPaso(b, hoy, ahora));
  return (
    <>
      <div className="n-dato">
        <span>Tiempo</span>
        <button type="button" className="n-val" aria-expanded={r !== null} aria-label={r ? `Tiempo: ${dice(r, hoy)}. Cerrar` : puesto ? `Tiempo: ${dice(puesto, hoy)}. Cambiar` : "Apartar tiempo"} onClick={() => setR(r ? null : (puesto ?? primerHueco(ocupado, hoy, ahora)))}>
          {r ? (
            dice(r, hoy)
          ) : puesto ? (
            dice(puesto, hoy)
          ) : (
            <>
              <Icono i="reloj" />
              Apartar tiempo
            </>
          )}
        </button>
        {puesto && !r ? (
          <button type="button" className="n-x" aria-label="Quitar el tiempo apartado" title="Quitar" onClick={() => cal.quitarApartado(fichaId)}>
            <Icono i="x" />
          </button>
        ) : null}
      </div>
      {r ? (
        <Tira
          r={r}
          ocupado={ocupado}
          alCambiar={setR}
          alApartar={() => {
            cal.apartar({ fichaId, ...r });
            setR(null);
          }}
        />
      ) : null}
    </>
  );
}

function Tira({ r, ocupado, alCambiar, alApartar }: { r: Rato; ocupado: Evento[]; alCambiar: (r: Rato) => void; alApartar: () => void }) {
  const { hoy, ahora } = useMundo();
  const caja = useRef<HTMLDivElement>(null);
  const [mueve, setMueve] = useState(false);
  const agarre = useRef<{ y: number; de: Rato; largo: boolean } | null>(null);
  const largo = r.a - r.de;
  const choque = chocaCon(ocupado, r);
  const tarde = r.dia === hoy && r.de < ahora;
  const mejor = choque || tarde ? hueco(ocupado, r.dia, largo, hoy, ahora, tarde ? 0 : r.de) : null;
  // El rato nunca se queda fuera de la vista.
  const abrio = useRef(false);
  useLayoutEffect(() => {
    const c = caja.current!;
    const [arriba, abajo] = [y(r.de), y(r.a) + 24];
    const top = !abrio.current ? arriba - ALTO * 1.5 : arriba < c.scrollTop ? arriba - 10 : abajo > c.scrollTop + c.clientHeight ? abajo - c.clientHeight + 14 : null;
    if (top !== null) c.scrollTo({ top, behavior: abrio.current && !agarre.current && !movimientoReducido() ? "smooth" : "auto" });
    // Al abrir, que «Apartar» quede a la vista sin tener que bajar.
    if (!abrio.current) c.closest(".n-aparta")!.scrollIntoView({ block: "nearest" });
    abrio.current = true;
  }, [r]);
  const agarra = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    agarre.current = { y: e.clientY + caja.current!.scrollTop, de: r, largo: (e.target as Element).tagName === "I" };
    setMueve(true);
  };
  const arrastra = (e: PointerEvent) => {
    const g = agarre.current;
    if (g) alCambiar(ajustar(g.de, ((e.clientY + caja.current!.scrollTop - g.y) / ALTO) * 60, g.largo));
  };
  const suelta = () => {
    agarre.current = null;
    setMueve(false);
  };
  const tecla = (e: KeyboardEvent) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    alCambiar(ajustar(r, e.key === "ArrowUp" ? -15 : 15, e.shiftKey));
  };
  return (
    <div className="n-aparta">
      <div className="n-cuando" role="group" aria-label="Qué día">
        {[0, 1, 2].map((n) => {
          const dia = sumarDias(hoy, n);
          return (
            <button type="button" key={dia} aria-pressed={dia === r.dia} onClick={() => alCambiar(hueco(ocupado, dia, largo, hoy, ahora) ?? { dia, de: 9 * 60, a: 9 * 60 + largo })}>
              {cuandoEs(dia, hoy)}
            </button>
          );
        })}
      </div>
      <div className="n-tira" ref={caja}>
        <div style={{ height: y(CIERRA) }}>
          {Array.from({ length: (CIERRA - ABRE) / 60 }, (_, i) => (
            <span key={i} className="n-hr" style={{ top: i * ALTO }} aria-hidden="true">
              {i % 2 ? "" : ABRE / 60 + i}
            </span>
          ))}
          {ocupado
            .filter((e) => e.dia === r.dia && e.a > ABRE && e.de < CIERRA)
            .map((e) => (
              <div className="n-ocupa" key={e.id} style={{ top: y(Math.max(ABRE, e.de)) + 1, height: y(Math.min(CIERRA, e.a)) - y(Math.max(ABRE, e.de)) - 2, "--c": e.color } as CSSProperties}>
                {e.titulo}
              </div>
            ))}
          {r.dia === hoy && ahora > ABRE && ahora < CIERRA ? <span className="n-raya" style={{ top: y(ahora) }} aria-hidden="true" /> : null}
          <div
            className={`n-rato${choque ? " choca" : ""}${mueve ? " mueve" : ""}`}
            style={{ top: y(r.de) + 1, height: (largo / 60) * ALTO - 2 }}
            role="slider"
            tabIndex={0}
            aria-label="Tiempo apartado"
            aria-orientation="vertical"
            aria-valuemin={ABRE}
            aria-valuemax={CIERRA}
            aria-valuenow={r.de}
            aria-valuetext={`${hora(r.de)} a ${hora(r.a)}${choque ? `, choca con ${choque.titulo}` : ""}`}
            onPointerDown={agarra}
            onPointerMove={arrastra}
            onPointerUp={suelta}
            onPointerCancel={suelta}
            onKeyDown={tecla}
          >
            {hora(r.de)}
            <i />
          </div>
        </div>
      </div>
      <div className="n-remata">
        {choque || tarde ? <p role="status">{choque ? `Choca con ${choque.titulo}` : "Esa hora ya pasó"}</p> : null}
        <div>
          {mejor ? (
            <button type="button" className="n-bt" onClick={() => alCambiar(mejor)}>
              Mejor a las {hora(mejor.de)}
            </button>
          ) : null}
          {tarde ? null : (
            <button type="button" className="n-bt si" onClick={alApartar}>
              {choque ? "Apartar igual" : "Apartar"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
