"use client";

// Robots, en Configuración (docs/02, sección 61): crear uno, ponerle nombre y avatar, y copiar su enlace.
// Meterlo a un grupo se hace desde el grupo, como con una persona.

import { useEffect, useRef, useState } from "react";
import { enLista } from "@/lib/tablero/grupos";
import { COLOR, COLORES_DE_ROBOT, conPieza, escribirPinta, LARGO_DE_ROBOT, leerPinta, PARTES_DE_ROBOT, type Robot } from "@/lib/tablero/robots";
import type { RobotsMundo } from "../tablero/useRobots";
import { Bichito } from "./Bichito";
import { Icono } from "./iconos";

export interface DeRobots {
  robots: RobotsMundo;
  nombreDeGrupo: (id: string) => string;
  alEliminar: (r: Robot) => void;
  /** Con cuál se abre. */
  abierto?: string;
}

export function AjusteRobots({ robots, nombreDeGrupo, alEliminar, abierto }: DeRobots) {
  const [cual, setCual] = useState(abierto ?? "");
  const [recien, setRecien] = useState("");
  const r = robots.mios.find((x) => x.id === cual);
  if (r) return <UnRobot key={r.id} r={r} robots={robots} recien={recien === r.id} alVolver={() => setCual("")} alEliminar={() => (setCual(""), alEliminar(r))} />;
  return (
    <div className="pane n-aj-robs">
      {robots.mios.length ? (
        <ul>
          {robots.mios.map((x) => (
            <li key={x.id}>
              <button type="button" onClick={() => setCual(x.id)}>
                <span className="n-aj-bi">
                  <Bichito de={leerPinta(x.pinta, x.id)} />
                </span>
                <span>
                  <b>{x.nombre}</b>
                  <small>{x.grupos.length ? `En ${enLista(x.grupos.map((g) => nombreDeGrupo(g).replace(/ /g, "\u00a0")))}` : "En ningún grupo"}</small>
                </span>
                <Icono i="adelante" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p>Un robot escribe en un grupo por su cuenta: avisos, reportes, lo que le mandes. Solo lo ve la gente de ese grupo.</p>
      )}
      <button
        type="button"
        className="n-bt"
        onClick={() => {
          const n = robots.crear();
          setRecien(n.id);
          setCual(n.id);
        }}
      >
        Nuevo robot
      </button>
    </div>
  );
}

function UnRobot({ r, robots, recien, alVolver, alEliminar }: { r: Robot; robots: RobotsMundo; recien: boolean; alVolver: () => void; alEliminar: () => void }) {
  const p = leerPinta(r.pinta, r.id);
  const [parte, setParte] = useState(0);
  const [copiado, setCopiado] = useState(false);
  const direccion = r.secreto ? `${location.origin}/api/robot/${r.secreto}` : "";
  const campo = useRef<HTMLInputElement>(null);
  const enlace = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // Recién creado, lo primero es su nombre.
    if (recien) campo.current?.select();
  }, [recien]);
  useEffect(() => {
    if (!copiado) return;
    const t = window.setTimeout(() => setCopiado(false), 2000);
    return () => clearTimeout(t);
  }, [copiado]);
  const { nombre, opciones } = PARTES_DE_ROBOT[parte];
  return (
    <div className="pane n-aj-rob">
      <button type="button" className="n-aj-atras" onClick={alVolver}>
        <Icono i="atras" />
        Robots
      </button>
      <section className="n-aj-mono" aria-label="Su avatar">
        <div className="n-aj-yo">
          <Bichito de={p} px={9} />
        </div>
        <div className="n-aj-partes" role="tablist" aria-label="Qué cambiar">
          {PARTES_DE_ROBOT.map((x, i) => (
            <button key={x.nombre} type="button" role="tab" aria-selected={i === parte} onClick={() => setParte(i)}>
              {x.nombre}
            </button>
          ))}
        </div>
        <div className="n-aj-caja">
          <div className={`n-aj-opc${parte === COLOR ? " col" : ""}`} role="radiogroup" aria-label={nombre}>
            {opciones.map((o, v) => (
              <button key={o} type="button" role="radio" aria-checked={p[parte] === v} aria-label={o} title={o} onClick={() => robots.pintar(r.id, escribirPinta(conPieza(p, parte, v)))}>
                {parte === COLOR ? <i style={{ background: COLORES_DE_ROBOT[v] }} /> : <Bichito de={conPieza(p, parte, v)} px={4} />}
              </button>
            ))}
          </div>
        </div>
      </section>
      <label>
        Nombre
        <input
          ref={campo}
          type="text"
          defaultValue={r.nombre}
          maxLength={LARGO_DE_ROBOT}
          autoComplete="off"
          onBlur={(e) => {
            if (!e.target.value.trim()) e.target.value = r.nombre;
            robots.nombrar(r.id, e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
      </label>
      <label htmlFor="enlace-del-robot">Enlace para conectarlo</label>
      <div className="n-aj-enlace">
        <input ref={enlace} id="enlace-del-robot" type="text" readOnly value={direccion} onFocus={(e) => e.target.select()} />
        <button
          type="button"
          onClick={() => {
            // Sin permiso para copiar, queda seleccionado.
            const listo = navigator.clipboard?.writeText(direccion);
            if (listo) listo.then(() => setCopiado(true), () => enlace.current?.select());
            else enlace.current?.select();
          }}
        >
          <span aria-live="polite">{copiado ? "Copiado" : "Copiar"}</span>
        </button>
      </div>
      <p>
        Funciona como el webhook de Slack: se le manda <code>{'{"text": "Hola"}'}</code> y sale en sus grupos. Solo escribe, no lee nada. Quien tenga el enlace puede escribir como él.
      </p>
      <button type="button" className="n-sale" onClick={alEliminar}>
        Eliminar robot
      </button>
    </div>
  );
}
