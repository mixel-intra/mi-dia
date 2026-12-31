"use client";

// Una junta de mis calendarios, completa y sin salir de Mi día (docs/02, sección 54). Solo se lee: se
// cambia en Google, porque eso le avisa a los invitados.

import type { CSSProperties, ReactNode } from "react";
import { sitioDe } from "@/lib/tablero/adjuntos";
import { avisaAntes, cuandoEsLaJunta, queEs, yaPaso, type Evento, type Invitado } from "@/lib/tablero/calendario";
import { ConLigas } from "./Adjuntos";
import { Cara } from "./iconos";
import { useMundo } from "./mundo";
import { Acordeon, CabezaPanel } from "./Panel";
import { Dato } from "./PanelFicha";

const VA = { si: "Va", no: "No va", talvez: "Tal vez", sin: "Sin responder" } as const;
const VOY = { ...VA, si: "Vas", no: "No vas" } as const;
const deFuera = { target: "_blank", rel: "noreferrer" } as const;

const cuantos = (l: readonly Invitado[]) =>
  (["si", "talvez", "sin", "no"] as const)
    .map((va) => [l.filter((x) => x.va === va).length, va] as const)
    .flatMap(([n, va]) => (n ? [`${n} ${va === "si" && n > 1 ? "van" : va === "no" && n > 1 ? "no van" : VA[va].toLowerCase()}`] : []))
    .join(", ");

export function PanelJunta({ e }: { e: Evento }) {
  const { hoy, ahora, cal } = useMundo();
  const d = e.detalle ?? {};
  const { cuando, dura } = cuandoEsLaJunta(e, hoy);
  const calendario = cal.conexion?.calendarios.find((c) => c.id === e.cal);
  const marcas = [d.porConfirmar && "Por confirmar", e.libre && "Disponible", d.privada && "Privada"].filter(Boolean).join(", ");
  // La liga pegada en el lugar ya es el botón de entrar.
  const lugar = d.lugar && d.lugar !== e.liga ? d.lugar : "";
  return (
    <>
      <CabezaPanel titulo={queEs(e)} callado />
      <div className="n-sc n-junta">
        <div className="n-fi">
          <h3 className="n-titulo">{e.titulo}</h3>
          <p>{cuando}</p>
          <p className="n-junta-dura">{[dura, d.repite && "Se repite"].filter(Boolean).join(" · ")}</p>
          {e.liga && !yaPaso(e, hoy, ahora) ? (
            <div className="n-junta-entra">
              <a className="n-bt si" href={e.liga} aria-label={`Entrar a ${e.titulo}`} {...deFuera}>
                Entrar
              </a>
              <small>{sitioDe(e.liga)}</small>
            </div>
          ) : null}
        </div>
        <div className="n-da">
          {lugar ? (
            <Valor nombre="Lugar">
              {/* Una dirección lleva comas; «Sala 2», no. */}
              {lugar.includes(",") && !/https?:\/\//.test(lugar) ? (
                <a className="n-href" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lugar)}`} title="Ver en el mapa" {...deFuera}>
                  {lugar}
                </a>
              ) : (
                <ConLigas texto={lugar} />
              )}
            </Valor>
          ) : null}
          {d.organiza && !d.invitados?.some((x) => x.organiza) ? <Valor nombre="Organiza">{d.organiza}</Valor> : null}
          {d.telefono ? (
            <Valor nombre="Teléfono">
              <a className="n-href" href={d.telefono.marcar}>
                {d.telefono.dice}
              </a>
              {d.telefono.pin ? <small>PIN {d.telefono.pin}</small> : null}
            </Valor>
          ) : null}
          {d.clave ? <Valor nombre="Clave">{d.clave}</Valor> : null}
          {d.archivos?.map((a, i) => (
            <Valor key={a.url} nombre={i ? "" : d.archivos!.length > 1 ? "Archivos" : "Archivo"}>
              <a className="n-href" href={a.url} {...deFuera}>
                {a.nombre}
              </a>
            </Valor>
          ))}
          {d.avisos ? <Valor nombre="Aviso">{d.avisos.map(avisaAntes).join(", ")}</Valor> : null}
          {marcas ? <Valor nombre="Marcada">{marcas}</Valor> : null}
          {calendario ? (
            <Valor nombre="Calendario">
              <i style={{ "--c": e.color } as CSSProperties} />
              {calendario.nombre}
            </Valor>
          ) : null}
        </div>
        {d.invitados ? (
          <Acordeon nombre="Invitados" resumen={cuantos(d.invitados)} abierto={d.invitados.length <= 10}>
            <ul className="n-invitados">
              {d.invitados.map((x) => (
                <Uno key={x.correo ?? x.nombre} x={x} />
              ))}
              {d.faltan ? <li>Y {d.faltan} más</li> : null}
            </ul>
          </Acordeon>
        ) : null}
        {d.notas ? (
          <Acordeon nombre="Descripción" abierto>
            <p className="n-junta-notas">
              <ConLigas texto={d.notas} />
            </p>
          </Acordeon>
        ) : null}
        {e.url ? (
          <p className="n-junta-fuera">
            <a className="n-href" href={e.url} {...deFuera}>
              {queEs(e) === "Junta" ? "Cambiarla" : "Cambiarlo"} en Google
            </a>
          </p>
        ) : null}
      </div>
    </>
  );
}

function Valor({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <Dato nombre={nombre}>
      <span className="n-junta-v">{children}</span>
    </Dato>
  );
}

/** Quien es del equipo sale con su nombre y su foto, y lleva a su perfil. */
function Uno({ x }: { x: Invitado }) {
  const { yo, gente, nombre, ir } = useMundo();
  const correo = (x.correo ?? x.nombre).toLowerCase();
  const id = x.yo ? yo : Object.keys(gente).find((k) => gente[k].correo.toLowerCase() === correo);
  const quien = id ? nombre(id) : x.nombre;
  const abajo = [x.organiza && "Organiza", x.opcional && "Opcional", x.dice && `«${x.dice}»`].filter(Boolean).join(" · ");
  const dentro = (
    <>
      <Cara nombre={quien} />
      <span>
        <b>{x.yo ? "Tú" : quien}</b>
        {abajo ? <small>{abajo}</small> : null}
      </span>
      <em>{(x.yo ? VOY : VA)[x.va]}</em>
    </>
  );
  return (
    <li>
      {id && !x.yo ? (
        <button type="button" title={x.correo ?? x.nombre} onClick={() => ir({ k: "persona", id }, true)}>
          {dentro}
        </button>
      ) : (
        <div title={x.correo ?? x.nombre}>{dentro}</div>
      )}
    </li>
  );
}
