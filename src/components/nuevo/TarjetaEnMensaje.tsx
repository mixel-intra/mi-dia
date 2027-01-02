"use client";

// Lo que viaja dentro de un mensaje y lleva a otro lado (docs/02, secciones 66 y 67): una cita, que
// abre el calendario en su día, y un pendiente del que solo estoy al tanto.

import { paraCuando } from "@/lib/tablero/nuevo";
import { cuandoEsLaCita, estadoDeCopia, type Cita, type Copia } from "@/lib/tablero/tarjetas";
import { ConLigas } from "./Adjuntos";
import { Cara } from "./iconos";
import { primero, useMundo } from "./mundo";
import { CabezaPanel } from "./Panel";
import { Dato } from "./PanelFicha";
import { estiloDeBarra } from "./Platica";

export function CitaEnMensaje({ c }: { c: Cita }) {
  const { zona, hoy, verDia } = useMundo();
  const { dia, mes, numero, texto } = cuandoEsLaCita(c, zona, hoy);
  return (
    <button type="button" className={`n-tarjeta cita${c.cancelada ? " no" : ""}`} title="Ver en el calendario" onClick={() => verDia(dia)}>
      <span className="n-hojita" aria-hidden="true">
        <i>{mes}</i>
        <b>{numero}</b>
      </span>
      <span>
        <b>{c.titulo}</b>
        <small>{texto}</small>
      </span>
    </button>
  );
}

export function CopiaEnMensaje({ id, c, mia }: { id: string; c: Copia; mia: boolean }) {
  const { nombre, ir, irAFicha, pila } = useMundo();
  const encima = pila.length > 0;
  const cuerpo = (
    <span>
      <small>Para que estés al tanto</small>
      <b>{c.titulo}</b>
      <small className="n-de">
        {c.para && !c.retirada ? <Cara nombre={nombre(c.para)} chica /> : null}
        {c.para && !c.retirada ? `${primero(nombre(c.para))}, ${estadoDeCopia(c).toLowerCase()}` : estadoDeCopia(c)}
      </small>
    </span>
  );
  if (c.retirada) return <span className="n-tarjeta">{cuerpo}</span>;
  return (
    <button type="button" className="n-tarjeta" onClick={() => (mia ? irAFicha(c.id, encima) : ir({ k: "copia", id }, encima))}>
      {cuerpo}
    </button>
  );
}

/** El pendiente que me copiaron: se lee. Para decir algo está el chat. */
export function PanelCopia({ c, de }: { c: Copia; de: string }) {
  const { nombre, hoy } = useMundo();
  const fecha = c.vence ? paraCuando(c.vence, hoy) : null;
  return (
    <>
      <CabezaPanel titulo={`De ${primero(nombre(de))}`} callado />
      <div className="n-sc">
        <div className="n-fi">
          <h3 className="n-titulo">{c.titulo}</h3>
        </div>
        <div className="n-da">
          <Dato nombre="Estado">
            <span className="n-val">{estadoDeCopia(c)}</span>
          </Dato>
          {c.para ? (
            <Dato nombre="Lo hace">
              <span className="n-val">
                <Cara nombre={nombre(c.para)} chica />
                {nombre(c.para)}
              </span>
            </Dato>
          ) : null}
          {fecha && c.col !== "done" ? (
            <Dato nombre="Para">
              <span className={`n-val${fecha.vencida ? " r" : ""}`}>{fecha.texto}</span>
            </Dato>
          ) : null}
          {c.avance && c.col !== "done" ? (
            <Dato nombre="Avance">
              <div className="n-barra" role="img" aria-label={`Avance ${c.avance}%`}>
                <i style={estiloDeBarra(c.avance)} />
              </div>
              <output>{c.avance}%</output>
            </Dato>
          ) : null}
          {c.notas ? (
            <p className="n-leida">
              <ConLigas texto={c.notas} />
            </p>
          ) : null}
        </div>
      </div>
    </>
  );
}
