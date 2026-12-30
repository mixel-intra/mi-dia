"use client";

// El calendario (docs/02, sección 54): cada día una columna y cada cosa una tarjeta. El tiempo
// apartado es de verdad; las juntas son de ejemplo hasta que se conecte el calendario de cada quien.

import { useLayoutEffect, useMemo, useRef, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { CALENDARIOS, DIAS, encabeza, eventosDeBloques, falta, hora, juntasDeEjemplo, loQueViene, mesDe, mover, nombreDelDia, numeroDe, queSigue, renglones, semanaDe, seVe, yaPaso, type Cual, type Evento, type Zoom } from "@/lib/tablero/calendario";
import { CLAVES_NUEVO } from "@/lib/tablero/nuevo";
import { movimientoReducido } from "../tablero/useFlip";
import { useGuardado } from "../tablero/useGuardado";
import { Icono } from "./iconos";
import { useMundo } from "./mundo";
import "./calendario.css";

export interface Vistazo {
  z: Zoom;
  dia: string;
}

/** Cada cosa viaja de su lugar en la semana a su lugar en el día. */
function conViaje(f: () => void) {
  if (!document.startViewTransition || movimientoReducido()) return f();
  document.startViewTransition(() => flushSync(f));
}

/** Lo que aparté, con el nombre de su pendiente. */
export function useApartado(): Evento[] {
  const { bloques, fichas, hoy, ahora } = useMundo();
  return useMemo(() => {
    const de = new Map(fichas.map((f) => [f.id, f]));
    // Si ya la terminé, el rato que faltaba queda libre.
    const vigentes = bloques.filter((b) => de.get(b.fichaId)?.col !== "done" || yaPaso(b, hoy, ahora));
    return eventosDeBloques(vigentes, (id) => de.get(id)?.title);
  }, [bloques, fichas, hoy, ahora]);
}

const ZOOMS = { dia: "Día", semana: "Semana", mes: "Mes" } as const;

export function MandoCalendario({ v, alCambiar }: { v: Vistazo; alCambiar: (v: Vistazo) => void }) {
  const { hoy } = useMundo();
  const que = v.z === "dia" ? "día" : v.z;
  return (
    <div className="n-mando">
      <span className="n-calen">Ejemplo</span>
      <div className="n-pasa">
        {seVe(v.z, v.dia, hoy) ? null : (
          <button type="button" className="n-hoy" onClick={() => conViaje(() => alCambiar({ ...v, dia: hoy }))}>
            Hoy
          </button>
        )}
        <button type="button" className="n-x" aria-label={`${que[0].toUpperCase()}${que.slice(1)} anterior`} onClick={() => conViaje(() => alCambiar({ ...v, dia: mover(v.z, v.dia, -1) }))}>
          <Icono i="atras" />
        </button>
        <button type="button" className="n-x" aria-label={`${que[0].toUpperCase()}${que.slice(1)} siguiente`} onClick={() => conViaje(() => alCambiar({ ...v, dia: mover(v.z, v.dia, 1) }))}>
          <Icono i="adelante" />
        </button>
      </div>
      <div className="n-zoom" role="group" aria-label="Cuánto se ve">
        {(Object.keys(ZOOMS) as Zoom[]).map((z) => (
          <button type="button" key={z} aria-pressed={z === v.z} onClick={() => z !== v.z && conViaje(() => alCambiar({ z, dia: seVe(v.z, v.dia, hoy) ? hoy : v.dia }))}>
            {ZOOMS[z]}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Calendario({ v, alCambiar }: { v: Vistazo; alCambiar: (v: Vistazo) => void }) {
  const { hoy, ahora } = useMundo();
  const apartado = useApartado();
  const [guardado, guardar] = useGuardado(CLAVES_NUEVO.calendarios);
  const ocultos = (guardado ?? "").split(",").filter(Boolean);
  const dias = v.z === "mes" ? mesDe(v.dia) : semanaDe(v.dia);
  const eventos = [...juntasDeEjemplo(dias).filter((e) => !ocultos.includes(e.cual)), ...apartado];
  const sigue = queSigue(eventos, hoy, ahora)?.id;
  const abrir = (dia: string) => conViaje(() => alCambiar({ z: "dia", dia }));
  const dia = { eventos, sigue, abrir };
  // En teléfono la semana va hacia abajo: abre en hoy, no en el lunes.
  const caja = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const c = caja.current!;
    const deHoy = c.querySelector<HTMLElement>(".n-sem > .hoy");
    c.scrollTop = deHoy ? deHoy.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop : 0;
  }, [v.z, v.dia]);
  return (
    <main className="n-cal" ref={caja} aria-label="Calendario">
      <div className="n-lienzo" tabIndex={0} role="group" aria-label={v.z === "mes" ? "Mes" : v.z === "semana" ? "Semana" : "Día"}>
        {v.z === "semana" ? (
          <div className="n-sem">
            {dias.map((d) => (
              <section key={d} className={d === hoy ? "hoy" : d < hoy ? "fue" : undefined} aria-label={`${nombreDelDia(d)} ${numeroDe(d)}`}>
                <button type="button" className="n-fecha" onClick={() => abrir(d)}>
                  <b>{numeroDe(d)}</b>{" "}
                  {d === hoy ? "Hoy" : DIAS[dias.indexOf(d)]}
                </button>
                <DeUnDia {...dia} dia={d} />
              </section>
            ))}
          </div>
        ) : v.z === "dia" ? (
          <UnDia {...dia} dia={v.dia} />
        ) : (
          <div className="n-mes">
            {DIAS.map((d) => (
              <span key={d}>{d}</span>
            ))}
            {dias.map((d) => {
              const l = eventos.filter((e) => e.dia === d).sort((a, b) => a.de - b.de);
              const caben = l.length > 3 ? 2 : 3;
              return (
                <button key={d} type="button" className={`${d.slice(0, 7) === v.dia.slice(0, 7) ? "" : "otro "}${d === hoy ? "hoy" : d < hoy ? "fue" : ""}`} onClick={() => abrir(d)}>
                  <b>{numeroDe(d)}</b>
                  {l.slice(0, caben).map((e) => (
                    <em key={e.id} style={color(e.cual)}>
                      <i />
                      <span>{e.titulo}</span>
                    </em>
                  ))}
                  {l.length > caben ? (
                    <em>
                      <span>{l.length - caben} más</span>
                    </em>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </div>
      <footer>
        {(["trabajo", "personal"] as const).map((c) => (
          <button type="button" key={c} aria-pressed={!ocultos.includes(c)} style={color(c)} onClick={() => guardar((ocultos.includes(c) ? ocultos.filter((x) => x !== c) : [...ocultos, c]).join(","))}>
            <i />
            {CALENDARIOS[c].nombre}
          </button>
        ))}
        <p>Estas juntas son de ejemplo. Aquí van a salir las tuyas cuando conectes tu calendario.</p>
      </footer>
    </main>
  );
}

const color = (c: Cual, extra?: CSSProperties) => ({ "--c": CALENDARIOS[c].color, ...extra }) as CSSProperties;

interface PropsDia {
  eventos: Evento[];
  sigue: string | undefined;
  dia: string;
  abrir: (dia: string) => void;
}

function DeUnDia({ eventos, sigue, dia, abrir, grande }: PropsDia & { grande?: boolean }) {
  const { hoy, ahora, irAFicha } = useMundo();
  const lista = renglones(eventos, dia, hoy, ahora);
  if (!lista.some((r) => "evento" in r) && dia !== hoy) return <p className="n-nadie">Libre</p>;
  return lista.map((r, i) => {
    if ("ahora" in r)
      return (
        <div className="n-ahora" key="ahora">
          {hora(r.ahora)}
        </div>
      );
    if ("libre" in r)
      return (
        <div className="n-libre" key={`l-${i}`}>
          {r.libre}
        </div>
      );
    const e = r.evento;
    const clase = `n-cosa${yaPaso(e, hoy, ahora) ? " paso" : e.id === sigue ? " sig" : ""}${e.fichaId ? " foco" : ""}`;
    const estilo = color(e.cual, { viewTransitionName: `ev-${e.id}`, ...(grande ? { minHeight: Math.round(40 + (e.a - e.de) / 3) } : {}) } as CSSProperties);
    const dentro = (
      <>
        <small>{hora(e.de)}</small>
        <b>{e.titulo}</b>
        {grande ? <em>{falta(e.a - e.de)}</em> : null}
      </>
    );
    // Lo apartado lleva a su pendiente; una junta de ejemplo, a su día.
    if (!e.fichaId && grande)
      return (
        <div className={clase} style={estilo} key={e.id}>
          {dentro}
        </div>
      );
    return (
      <button type="button" className={clase} style={estilo} key={e.id} onClick={() => (e.fichaId ? irAFicha(e.fichaId) : abrir(dia))}>
        {dentro}
      </button>
    );
  });
}

function UnDia(p: PropsDia) {
  const { hoy, ahora } = useMundo();
  const s = encabeza(p.eventos, p.dia, hoy, ahora);
  return (
    <div className="n-undia">
      <div className="n-sigue">
        <p>{s.arriba}</p>
        <h2>{s.grande}</h2>
      </div>
      <div className="n-listado">
        <DeUnDia {...p} grande />
      </div>
    </div>
  );
}

/** Junto al título del tablero, desde una hora antes: el color va solo en la raya, que se llena. */
export function LoQueViene({ alAbrir }: { alAbrir: () => void }) {
  const { hoy, ahora } = useMundo();
  const x = loQueViene(useApartado(), hoy, ahora);
  if (!x) return null;
  return (
    <button type="button" className="n-viene" style={color(x.evento.cual, { "--v": `${x.lleno}%` } as CSSProperties)} onClick={alAbrir}>
      <i />
      <span>
        <small className={x.falta <= 5 ? "ya" : undefined}>En {falta(x.falta)}</small>
        <b>{x.evento.titulo}</b>
      </span>
    </button>
  );
}
