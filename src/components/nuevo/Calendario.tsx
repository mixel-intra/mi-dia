"use client";

// El calendario (docs/02, sección 54): cada día una columna y cada cosa una tarjeta. El tiempo
// apartado es de Mi día; las juntas, de los calendarios que cada quien conectó.

import { useLayoutEffect, useMemo, useRef, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { DIAS, encabeza, eventosDeBloques, falta, hora, loQueViene, mesDe, mover, nombreDelDia, numeroDe, queSigue, renglones, semanaDe, seVe, yaPaso, type Evento, type Zoom } from "@/lib/tablero/calendario";
import { movimientoReducido } from "../tablero/useFlip";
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
  const { cal, fichas, hoy, ahora } = useMundo();
  const { bloques } = cal;
  return useMemo(() => {
    const de = new Map(fichas.map((f) => [f.id, f]));
    // Si ya la terminé, el rato que faltaba queda libre.
    const vigentes = bloques.filter((b) => de.get(b.fichaId)?.col !== "done" || yaPaso(b, hoy, ahora));
    return eventosDeBloques(vigentes, (id) => de.get(id)?.title);
  }, [bloques, fichas, hoy, ahora]);
}

/** Lo que ya tiene hora: lo que aparté y mis juntas. Lo de todo el día y lo marcado como disponible no estorban. */
export function useOcupado(): Evento[] {
  const { juntas } = useMundo().cal;
  const apartado = useApartado();
  return useMemo(() => [...juntas.filter((e) => !e.todo && !e.libre), ...apartado], [juntas, apartado]);
}

const ZOOMS = { dia: "Día", semana: "Semana", mes: "Mes" } as const;

export function MandoCalendario({ v, alCambiar }: { v: Vistazo; alCambiar: (v: Vistazo) => void }) {
  const { hoy } = useMundo();
  const que = v.z === "dia" ? "día" : v.z;
  return (
    <div className="n-mando">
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
  const { hoy, ahora, cal } = useMundo();
  const apartado = useApartado();
  const dias = v.z === "mes" ? mesDe(v.dia) : semanaDe(v.dia);
  const eventos = [...cal.juntas, ...apartado];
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
                    <em key={e.id} style={color(e)}>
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
      <Pie />
    </main>
  );
}

const color = (c: { color: string }, extra?: CSSProperties) => ({ "--c": c.color, ...extra }) as CSSProperties;

/** Adónde se va a dar permiso. Es una página de Google: no se abre dentro de Mi día. */
export const CONECTAR_GOOGLE = "/api/calendario/google";

/** Mis calendarios, que se ocultan con un toque; o lo que falta para verlos. */
function Pie() {
  const { conexion, ocultos, alternarCalendario } = useMundo().cal;
  if (!conexion) return null;
  const perdida = conexion.cuentas.find((c) => c.falla);
  const conecta = conexion.ofrece && !conexion.cuentas.length;
  if (!conexion.calendarios.length && !perdida && !conecta) return null;
  return (
    <footer>
      {conexion.calendarios.map((c) => (
        <button type="button" key={c.id} aria-pressed={!ocultos.includes(c.id)} style={color(c)} onClick={() => alternarCalendario(c.id)}>
          <i />
          <span>{c.nombre}</span>
        </button>
      ))}
      {perdida || conecta ? (
        <>
          <p>{perdida ? `Google ya no deja ver ${perdida.correo}.` : "Conecta tu calendario y aquí salen tus juntas."}</p>
          <a className="n-bt" href={CONECTAR_GOOGLE}>
            {perdida ? "Volver a conectar" : "Conectar Google"}
          </a>
        </>
      ) : null}
    </footer>
  );
}

interface PropsDia {
  eventos: Evento[];
  sigue: string | undefined;
  dia: string;
  abrir: (dia: string) => void;
}

function DeUnDia({ eventos, sigue, dia, abrir, grande }: PropsDia & { grande?: boolean }) {
  const { hoy, ahora, irAFicha, cal } = useMundo();
  const lista = renglones(eventos, dia, hoy, ahora);
  // Mientras no se sabe, no se dice que está libre.
  if (!lista.some((r) => "evento" in r) && dia !== hoy) return cal.seSabe(dia) ? <p className="n-nadie">Libre</p> : null;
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
    const clase = `n-cosa${yaPaso(e, hoy, ahora) ? " paso" : e.id === sigue ? " sig" : ""}${e.fichaId ? " foco" : ""}${e.todo ? " todo" : ""}`;
    const estilo = color(e, { viewTransitionName: `ev-${e.id}`, ...(grande && !e.todo ? { minHeight: Math.round(40 + (e.a - e.de) / 3) } : {}) } as CSSProperties);
    const dentro = (
      <>
        <small>{e.todo ? "Todo el día" : hora(e.de)}</small>
        <b>{e.titulo}</b>
        {grande && !e.todo ? <em>{falta(e.a - e.de)}</em> : null}
      </>
    );
    // Lo apartado lleva a su pendiente; una junta, a su día, y ahí a su calendario.
    if (!e.fichaId && grande)
      return e.url ? (
        <a className={clase} style={estilo} key={e.id} href={e.url} target="_blank" rel="noreferrer">
          {dentro}
        </a>
      ) : (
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
  const { hoy, ahora, cal } = useMundo();
  const apartado = useApartado();
  const x = loQueViene([...cal.juntas, ...apartado], hoy, ahora);
  if (!x) return null;
  return (
    <div className="n-viene" style={color(x.evento, { "--v": `${x.lleno}%` } as CSSProperties)}>
      <button type="button" onClick={alAbrir}>
        <i />
        <span>
          <small className={x.falta <= 5 ? "ya" : undefined}>{x.falta ? `En ${falta(x.falta)}` : "Ya empezó"}</small>
          <b>{x.evento.titulo}</b>
        </span>
      </button>
      {x.entrar ? (
        <a className="n-bt" href={x.entrar} target="_blank" rel="noreferrer" aria-label={`Entrar a ${x.evento.titulo}`}>
          Entrar
        </a>
      ) : null}
    </div>
  );
}
