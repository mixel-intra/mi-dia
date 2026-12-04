"use client";

// Empezar y cerrar el día (docs/02, secciones 8 y 10; docs/03, «Flujo: empezar el día» y
// «Flujo: cerrar el día»). Diálogos con la ilustración de amanecer o anochecer (Fase 7): título,
// resumen y botones fijos; solo la lista se desplaza, con un desvanecido al final.

import { useEffect, useRef, useState } from "react";
import {
  avanceAlCerrar,
  botonEmpezar,
  lineaDeCierre,
  marcadorDeCierre,
  type Candidato,
  type Conteo,
  type Propuesta,
} from "@/lib/tablero/dia";
import type { Ficha } from "@/lib/tablero/tipos";
import { haceCuanto } from "@/lib/tiempo/tiempo";
import { EscenaAmanecer, EscenaAnochecer } from "../cielo/Escenas";
import type { EstadoPie } from "@/lib/tablero/dia";
import { IconoLuna, IconoPalomita, IconoSol } from "./iconos";

function useDialogo(alCerrar: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) {
      d.showModal();
      d.focus();
    }
  }, []);
  return {
    ref,
    props: {
      ref,
      tabIndex: -1,
      onClose: (e: React.SyntheticEvent<HTMLDialogElement>) => {
        if (e.target === ref.current) alCerrar();
      },
      onClick: (e: React.MouseEvent<HTMLDialogElement>) => {
        if (e.target === ref.current) ref.current?.close();
      },
    },
  };
}

function Opcion({
  c,
  marcada,
  retraso,
  alCambiar,
}: {
  c: Candidato;
  marcada: boolean;
  /** Entran una tras otra (docs/07, «Empezar y cerrar el día»). */
  retraso: number;
  alCambiar: (si: boolean) => void;
}) {
  return (
    <label className="pick" style={{ animationDelay: `${retraso}s` }}>
      <input type="checkbox" checked={marcada} onChange={(e) => alCambiar(e.target.checked)} />
      <span className="box">
        <IconoPalomita />
      </span>
      <span className="p-main">
        <span className="p-title">{c.ficha.title}</span>
        <span className={`p-why${c.vencida ? " late" : ""}`}>{c.motivo}</span>
      </span>
    </label>
  );
}

interface PropsEmpezar {
  saludo: string;
  resumen: string;
  propuesta: Propuesta;
  hoy: string;
  /** «Plan cumplido · adelantar algo»: el mismo diálogo, para agregar al día ya empezado. */
  adelantar?: boolean;
  alEmpezar: (elegidas: string[]) => void;
  alCerrar: () => void;
}

export function EmpezarDia({ saludo, resumen, propuesta, hoy, adelantar = false, alEmpezar, alCerrar }: PropsEmpezar) {
  const { ref, props } = useDialogo(alCerrar);
  const [marcadas, setMarcadas] = useState<Set<string>>(() => new Set(propuesta.marcadas));
  const [verOtras, setVerOtras] = useState(propuesta.enHoy.length === 0 && propuesta.sugeridas.length === 0);
  const marcar = (id: string, si: boolean) =>
    setMarcadas((m) => {
      const n = new Set(m);
      if (si) n.add(id);
      else n.delete(id);
      return n;
    });
  // El orden en que se eligieron: lo de Hoy, las sugerencias y luego las otras, como se ven.
  const orden = [...propuesta.enHoy, ...propuesta.sugeridas, ...propuesta.otras].map((c) => c.ficha.id);
  const boton = botonEmpezar(marcadas.size, adelantar);
  return (
    <dialog className="hoja ritual-dlg" aria-labelledby="planTitle" {...props}>
      <EscenaAmanecer />
      <div className="sheet ritual">
        <h2 className="ritual-title" id="planTitle">
          {saludo}
        </h2>
        <p className="ritual-sub">{resumen}</p>
        <div className="ritual-scroll" tabIndex={-1}>
          <div className="sent-body plan-body">
            {propuesta.enHoy.length ? (
              <>
                <p className="pick-h">Ya traes en Hoy</p>
                <div className="picklist">
                  {propuesta.enHoy.map((c, i) => (
                    <Opcion
                      key={c.ficha.id}
                      c={c.puntaje > 0 ? c : { ...c, motivo: `Ahí desde ${haceCuanto(c.ficha.sinceOn, hoy)}` }}
                      marcada={marcadas.has(c.ficha.id)}
                      retraso={1.1 + i * 0.06}
                      alCambiar={(si) => marcar(c.ficha.id, si)}
                    />
                  ))}
                </div>
                <p className="pick-note">Lo que desmarques regresa a Por hacer.</p>
              </>
            ) : null}
            {propuesta.sugeridas.length ? (
              <>
                <p className="pick-h">{propuesta.enHoy.length ? "Te sugiero agregar" : "Te sugiero"}</p>
                <div className="picklist">
                  {propuesta.sugeridas.map((c, i) => (
                    <Opcion
                      key={c.ficha.id}
                      c={c}
                      marcada={marcadas.has(c.ficha.id)}
                      retraso={1.1 + (propuesta.enHoy.length + i) * 0.06}
                      alCambiar={(si) => marcar(c.ficha.id, si)}
                    />
                  ))}
                </div>
              </>
            ) : null}
            {propuesta.otras.length && !verOtras ? (
              <button className="more-btn" type="button" aria-expanded={false} onClick={() => setVerOtras(true)}>
                {propuesta.otras.length === 1 ? "Ver el otro pendiente" : `Ver los otros ${propuesta.otras.length}`}
              </button>
            ) : null}
            {propuesta.otras.length && verOtras ? (
              <div className="picklist plan-otras">
                {propuesta.otras.map((c, i) => (
                  <Opcion
                    key={c.ficha.id}
                    c={c}
                    marcada={marcadas.has(c.ficha.id)}
                    retraso={(propuesta.enHoy.length + propuesta.sugeridas.length + i) * 0.04}
                    alCambiar={(si) => marcar(c.ficha.id, si)}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </div>
        <div className="ritual-foot">
          <p className="ritual-hint" aria-live="polite">
            {boton.aviso}
          </p>
          <button
            className="btn-wide"
            type="button"
            disabled={!boton.activo}
            onClick={() => {
              alEmpezar(orden.filter((id) => marcadas.has(id)));
              ref.current?.close();
            }}
          >
            {boton.texto}
          </button>
          <button className="text-btn center" type="button" onClick={() => ref.current?.close()}>
            Ahora no
          </button>
        </div>
      </div>
    </dialog>
  );
}

interface PropsCerrar {
  titulo: string;
  conteo: Conteo;
  delPlan: Ficha[];
  consejos: string[];
  /** Días de racha, para el mensaje. */
  racha: number;
  hoy: string;
  alCerrarDia: (manana: string[]) => void;
  alCerrar: () => void;
}

const VUELTA = 119.38;

export function CerrarDia({ titulo, conteo, delPlan, consejos, racha, hoy, alCerrarDia, alCerrar }: PropsCerrar) {
  const { ref, props } = useDialogo(alCerrar);
  const pendientes = delPlan.filter((f) => f.col !== "done");
  const [despues, setDespues] = useState<Set<string>>(new Set());
  const marcador = marcadorDeCierre(conteo);
  const fraccion = conteo.planeadas ? conteo.cerradas / conteo.planeadas : 0;
  return (
    <dialog className="hoja ritual-dlg" aria-labelledby="closeTitle" {...props}>
      <EscenaAnochecer />
      <div className="sheet ritual">
        <h2 className="ritual-title" id="closeTitle">
          {titulo}
        </h2>
        <p className="ritual-sub">{lineaDeCierre(conteo, racha)}</p>
        <div className="score">
          <svg viewBox="0 0 50 50" aria-hidden="true">
            <circle className="trk" cx="25" cy="25" r="19" fill="none" strokeWidth="5" />
            <circle
              className="arc"
              cx="25"
              cy="25"
              r="19"
              fill="none"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={VUELTA}
              strokeDashoffset={VUELTA * (1 - fraccion)}
              transform="rotate(-90 25 25)"
            />
          </svg>
          <div>
            <b>{marcador.numero}</b>
            <span>{marcador.detalle}</span>
          </div>
        </div>
        <div className="ritual-scroll" tabIndex={-1}>
          <div className="picklist">
            {delPlan.map((f, i) => {
              const hecha = f.col === "done";
              return (
                <div className={`rev-row${hecha ? " is-done" : ""}`} key={f.id} style={{ animationDelay: `${1.1 + i * 0.07}s` }}>
                  <span className="box">
                    <IconoPalomita />
                  </span>
                  <span className="p-title">
                    {f.title}
                    {avanceAlCerrar(f, hoy)}
                  </span>
                  {hecha ? null : (
                    <div className="seg mini" role="group" aria-label={`Qué hacer con: ${f.title}`}>
                      <label>
                        <input
                          type="radio"
                          name={`cv-${f.id}`}
                          checked={!despues.has(f.id)}
                          onChange={() =>
                            setDespues((d) => {
                              const n = new Set(d);
                              n.delete(f.id);
                              return n;
                            })
                          }
                        />
                        <span>Mañana</span>
                      </label>
                      <label>
                        <input
                          type="radio"
                          name={`cv-${f.id}`}
                          checked={despues.has(f.id)}
                          onChange={() => setDespues((d) => new Set(d).add(f.id))}
                        />
                        <span>Después</span>
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {consejos.length ? (
            <>
              <p className="pick-h">Para mañana</p>
              <div className="advice">
                {consejos.map((c) => (
                  <p key={c}>{c}</p>
                ))}
              </div>
            </>
          ) : null}
        </div>
        <div className="ritual-foot">
          <button
            className="btn-wide"
            type="button"
            onClick={() => {
              alCerrarDia(pendientes.filter((f) => !despues.has(f.id)).map((f) => f.id));
              ref.current?.close();
            }}
          >
            Cerrar el día
          </button>
          <button className="text-btn center" type="button" onClick={() => ref.current?.close()}>
            Seguir trabajando
          </button>
        </div>
      </div>
    </dialog>
  );
}

/**
 * Lo que va a la derecha del reloj del pie (docs/03, «Pie de página»): «Empezar mi día» hasta
 * empezarlo; «Cerrar mi día» desde las 17:00 con el día empezado; «Día cerrado · 2 de 4»; «Todo
 * hecho» o «Sin pendientes». Antes de las 17:00, con el día empezado, el reloj queda solo (la
 * raya y el botón se recogen), salvo con el plan ya cumplido: «Plan cumplido · adelantar algo».
 */
export function BotonDelDia({
  estado,
  alEmpezar,
  alAdelantar,
  alCerrar,
}: {
  estado: EstadoPie;
  alEmpezar: () => void;
  alAdelantar: () => void;
  alCerrar: () => void;
}) {
  const visible = estado.tipo !== "reloj";
  return (
    <div className={`dp-extra${visible ? " on" : ""}`} inert={!visible}>
      <div className="dp-in">
        <span className="dp-sep" aria-hidden="true" />
        {estado.tipo === "empezar" ? (
          <button className="day-btn sun" type="button" aria-haspopup="dialog" onClick={alEmpezar}>
            <IconoSol />
            <span>Empezar mi día</span>
          </button>
        ) : estado.tipo === "adelantar" ? (
          <button className="day-btn sun" type="button" aria-haspopup="dialog" onClick={alAdelantar}>
            <IconoSol />
            <span>Plan cumplido · adelantar algo</span>
          </button>
        ) : estado.tipo === "cerrar" || estado.tipo === "reloj" ? (
          <button className="day-btn moon" type="button" aria-haspopup="dialog" onClick={alCerrar}>
            <IconoLuna />
            <span>Cerrar mi día</span>
          </button>
        ) : (
          <span className="dp-done">{estado.texto}</span>
        )}
      </div>
    </div>
  );
}
