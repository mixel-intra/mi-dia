"use client";

// Algo que pedí: en qué va, si quedó bien y la plática sobre eso. Lo que cambio aquí lo ve
// también quien lo hace; la etiqueta es solo mía.

import { useState } from "react";
import { estadoParaMi, textoDeEvento } from "@/lib/tablero/chats";
import { esperaVistoBueno, puedoDarToque, type Enviado } from "@/lib/tablero/delegar";
import { momento } from "@/lib/tablero/fechas";
import { haceRato, paraCuando } from "@/lib/tablero/nuevo";
import { diaLocal, diasEntre } from "@/lib/tiempo/tiempo";
import { ArchivosDeFicha } from "./Adjuntos";
import { AreaTexto } from "./AreaTexto";
import { BotonMenu, ConCopia, MenuEtiqueta, MenuFecha } from "./campos";
import { Cara, Icono, IconoEtiqueta } from "./iconos";
import { Menu, type Opcion } from "./Menu";
import { primero, useMundo } from "./mundo";
import { Acordeon, CabezaPanel } from "./Panel";
import { BotonMas, Dato, resumenDe, useTexto } from "./PanelFicha";
import { ConPlatica, estiloDeBarra, QuedoBien } from "./Platica";

export function PanelEnviada({ e, falta }: { e: Enviado; falta: boolean }) {
  const { yo, hoy, zona, minutos, nombre, chat, etiquetas, porId, recien, editar, urge, retirar, eliminar, regresar, enEsta, crearEtiqueta, personas, copias, copiar } = useMundo();
  const [mas, setMas] = useState(false);
  const [archivos, setArchivos] = useState(0);
  const [masOpciones, setMasOpciones] = useState<HTMLElement | null>(null);
  const titulo = useTexto(e.title, (title) => title.trim() && editar(e, { title }));
  const notas = useTexto(e.notes ?? "", (notes) => editar(e, { notes }));
  const quien = primero(nombre(e.para));
  const hecha = e.col === "done";
  const revisar = esperaVistoBueno(e);
  const fin = recien === e.id;
  // Una tarea suya que solo me toca aprobar: se lee, no se cambia.
  const ajena = Boolean(e.pedida);
  const etiqueta = porId.get(e.tagId ?? "");
  const fecha = e.dueOn ? paraCuando(e.dueOn, hoy) : null;
  const dia = hecha && fecha ? { ...fecha, texto: fecha.texto.replace(/^Era para (el )?/, "").replace(/^ayer$/, "Ayer"), vencida: false } : fecha;
  const hace = e.statusAt && minutos !== null ? haceRato(new Date().getTime() - new Date(e.statusAt).getTime(), diasEntre(diaLocal(zona, new Date(e.statusAt)), hoy)) : "";
  const pasos = [
    ...chat.filter((m) => m.fichaId === e.id && m.tipo !== "mensaje").map((m) => ({ id: m.id, at: m.at, texto: textoDeEvento(m, yo, nombre(e.para)) })),
    ...(e.statusText && e.statusAt ? [{ id: "estatus", at: e.statusAt, texto: `Cambio de estatus: ${e.statusText}` }] : []),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const opciones: Opcion[] = [
    ...(hecha ? [] : [{ texto: puedoDarToque(e, hoy) ? "Avisar que urge" : "Hoy ya avisaste que urge", alElegir: () => urge(e) }]),
    ...(e.col === "inbox" ? [{ texto: "Pasarlo a mi día", alElegir: () => retirar(e) }] : []),
    { texto: "Eliminar", mal: true, alElegir: () => eliminar(e) },
  ];

  const datos = (
    <>
      <Acordeon nombre="Detalles" abierto={ajena} resumen={resumenDe(estadoParaMi(e), dia?.texto, archivos, e.notes, etiqueta?.name)}>
        <div className="n-da">
          <Dato nombre="Estado">
            <span className="n-val">{estadoParaMi(e)}</span>
          </Dato>
          <Dato nombre="Lo hace">
            <span className="n-val">
              <Cara nombre={nombre(e.para)} chica />
              {nombre(e.para)}
            </span>
          </Dato>
          {ajena || personas.length < 2 || (hecha && !copias[e.id]) ? null : (
            <Dato nombre="Con copia">
              <ConCopia personas={personas} para={e.para} valor={copias[e.id] ?? []} alCambiar={(quien, si) => copiar(e.id, quien, si)} />
            </Dato>
          )}
          <Dato nombre="Para">
            {ajena ? (
              <span className="n-val">{dia?.texto ?? "Sin fecha"}</span>
            ) : (
              <BotonMenu nombre="Para cuándo" menu={(m) => <MenuFecha {...m} hoy={hoy} valor={e.dueOn ?? null} alElegir={(dueOn) => editar(e, { dueOn })} />}>
                {dia ? <span className={dia.vencida ? "r" : undefined}>{dia.texto}</span> : "Sin fecha"}
              </BotonMenu>
            )}
          </Dato>
          {hecha || ajena ? null : (
            <Dato nombre="Al terminar">
              <span className="n-val n-largo">Lo reviso yo</span>
              <button type="button" className="n-sw" role="switch" aria-checked={Boolean(e.pideOk)} aria-label="Lo reviso yo al terminar" onClick={() => editar(e, { pideOk: !e.pideOk })} />
            </Dato>
          )}
          {!ajena && (etiqueta || mas) ? (
            <Dato nombre="Etiqueta">
              <BotonMenu nombre="Etiqueta" menu={(m) => <MenuEtiqueta {...m} etiquetas={etiquetas} valor={e.tagId ?? null} alElegir={(tagId) => editar(e, { tagId })} alCrear={crearEtiqueta} />}>
                {etiqueta ? <IconoEtiqueta etiqueta={etiqueta} /> : null}
                {etiqueta?.name ?? "Sin etiqueta"}
              </BotonMenu>
            </Dato>
          ) : null}
          {!hecha && e.progress ? (
            <Dato nombre="Avance">
              <div className="n-barra" role="img" aria-label={`Avance ${e.progress}%`}>
                <i style={estiloDeBarra(e.progress)} />
              </div>
              <output>{e.progress}%</output>
            </Dato>
          ) : null}
          {!mas ? null : ajena ? (
            <p className="n-leida">{e.notes}</p>
          ) : (
            <AreaTexto className="n-notas" rows={2} placeholder="Notas" aria-label="Notas" value={notas.value} onChange={(ev) => notas.poner(ev.target.value)} onBlur={notas.soltar} />
          )}
          <ArchivosDeFicha fichaId={e.id} alContar={setArchivos} />
          {ajena && !e.notes ? null : <BotonMas abierto={mas} notas={Boolean(notas.value.trim())} alCambiar={setMas} />}
        </div>
      </Acordeon>
      {pasos.length ? (
        <Acordeon nombre="Movimientos" resumen={String(pasos.length)}>
          <ul className="n-mov">
            {pasos.map((x) => (
              <li key={x.id}>
                {x.texto}
                <span>{momento(x.at, zona, hoy)}</span>
              </li>
            ))}
          </ul>
        </Acordeon>
      ) : null}
    </>
  );

  return (
    <>
      <CabezaPanel titulo={ajena ? `De ${quien}` : `Para ${quien}`} callado>
        {ajena ? null : (
          <button
            type="button"
            className="n-x"
            aria-label="Más opciones"
            aria-haspopup="menu"
            aria-expanded={masOpciones !== null}
            onClick={(ev) => {
              const b = ev.currentTarget;
              setMasOpciones((a) => (a ? null : b));
            }}
          >
            <Icono i="puntos" />
          </button>
        )}
        {masOpciones ? <Menu ancla={masOpciones} nombre="Más opciones" alCerrar={() => setMasOpciones(null)} opciones={opciones} /> : null}
      </CabezaPanel>
      <ConPlatica
        fichaId={e.id}
        otro={e.para}
        falta={falta && revisar}
        sinChat={ajena}
        datos={datos}
        alFaltar={(motivo) => {
          regresar(e, motivo);
          enEsta({ falta: false });
        }}
      >
        {revisar || fin ? (
          <div className={`n-rev${fin ? " fin" : ""}`}>
            {fin ? null : <p>{quien} ya lo terminó. ¿Quedó bien?</p>}
            <QuedoBien id={e.id} />
          </div>
        ) : null}
        <div className="n-fi">
          {ajena ? (
            <h3 className="n-titulo">{e.title}</h3>
          ) : (
            <AreaTexto
              className="n-titulo"
              rows={1}
              aria-label="Título"
              value={titulo.value}
              onChange={(ev) => titulo.poner(ev.target.value.replace(/\n/g, " "))}
              onBlur={titulo.soltar}
              onKeyDown={(ev) => {
                if (ev.key !== "Enter" || ev.nativeEvent.isComposing) return;
                ev.preventDefault();
                ev.currentTarget.blur();
              }}
            />
          )}
          {e.statusText && !hecha ? (
            <div className="n-ultimo">
              <small>
                Último estatus <time>{hace}</time>
              </small>
              <p>{e.statusText}</p>
            </div>
          ) : null}
        </div>
      </ConPlatica>
    </>
  );
}
