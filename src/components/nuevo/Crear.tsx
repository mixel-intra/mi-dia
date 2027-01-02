"use client";

// «+»: qué, para quién y para cuándo. Etiqueta y repetir están a un toque.

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { diaYMes } from "@/lib/tiempo/tiempo";
import type { ArchivoListo } from "@/lib/tablero/adjuntos";
import type { Etiqueta, Persona } from "@/lib/tablero/tipos";
import type { ValoresHoja } from "../tablero/HojaFicha";
import { textoRegla } from "@/lib/tablero/repetir";
import { Cara, Icono, IconoEtiqueta } from "./iconos";
import { AquiSueltas, Bandeja, useBandeja, useSoltar } from "./Adjuntos";
import { AreaTexto } from "./AreaTexto";
import { BotonMenu, ConCopia, conOSin, MenuEtiqueta, MenuFecha, MenuPersona, MenuRepetir } from "./campos";
import { paraCuando } from "@/lib/tablero/nuevo";

interface Props {
  inicial: ValoresHoja;
  etiquetas: Etiqueta[];
  personas: Persona[];
  hoy: string;
  alCrearEtiqueta: (nombre: string) => Etiqueta;
  /** Son varias, una por persona: cuál va y cuántas son. */
  fila?: { va: number; son: number };
  alGuardar: (v: ValoresHoja, archivos: ArchivoListo[]) => void;
  /** Pasa a la siguiente sin guardar esta. */
  alSaltar?: () => void;
  alCerrar: () => void;
}

export function Crear({ inicial, etiquetas, personas, hoy, fila, alCrearEtiqueta, alGuardar, alSaltar, alCerrar }: Props) {
  const [v, setV] = useState(inicial);
  const caja = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLTextAreaElement>(null);
  const pon = (c: Partial<ValoresHoja>) => setV((a) => ({ ...a, ...c }));
  const persona = personas.find((p) => p.id === v.para);
  const etiqueta = etiquetas.find((e) => e.id === v.tagId);
  // El aviso de siempre quedaría detrás de esta ventana.
  const [noCupo, setNoCupo] = useState("");
  const { bandeja, agregar: alaBandeja, quitar } = useBandeja(setNoCupo);
  const agregar = (lista: File[]) => {
    setNoCupo("");
    alaBandeja(lista);
  };
  const archivos = useRef<HTMLInputElement>(null);
  const forma = useRef<HTMLFormElement>(null);
  const encima = useSoltar(forma, true, agregar);
  const listo = Boolean(v.title.trim()) && bandeja.every((x) => x.listo);
  const quedan = fila ? fila.son - fila.va : 0;
  // Lo escrito, lo adjunto o las que faltan no se tiran sin preguntar.
  const algo = v.title.trim() !== inicial.title.trim() || v.notes.trim() !== inicial.notes.trim() || bandeja.length > 0 || quedan > 0;
  const [pregunta, setPregunta] = useState(false);
  const seguir = () => {
    setPregunta(false);
    titulo.current?.focus();
  };
  const salir = () => (pregunta ? seguir() : algo ? setPregunta(true) : caja.current?.close());

  useEffect(() => {
    const d = caja.current;
    if (d && !d.open) d.showModal();
    titulo.current?.focus();
  }, []);

  const guardar = () => {
    if (listo) alGuardar(v, bandeja.flatMap((x) => x.listo ?? []));
  };
  return (
    <dialog
      ref={caja}
      className={`n-crear${quedan ? " varias" : ""}`}
      aria-label="Nuevo pendiente"
      onClose={(e) => e.target === caja.current && alCerrar()}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        e.stopPropagation();
        salir();
      }}
      onCancel={(e) => {
        if (e.target !== caja.current) return;
        e.preventDefault();
        salir();
      }}
      onClick={(e) => e.target === caja.current && salir()}
    >
      {Array.from({ length: Math.min(2, quedan) }, (_, i) => (
        <span className="n-atras" key={i} aria-hidden="true" style={{ "--i": i + 1 } as CSSProperties} />
      ))}
      <form
        ref={forma}
        onPaste={(e) => {
          const pegados = [...e.clipboardData.files];
          // De Excel o Word llega el texto y además una imagen: gana el texto.
          if (!pegados.length || e.clipboardData.getData("text/plain")) return;
          e.preventDefault();
          agregar(pegados);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          guardar();
        }}
      >
        {fila && fila.son > 1 ? (
          <p className="n-cuantas">
            {fila.va} de {fila.son}
          </p>
        ) : null}
        <AreaTexto
          ref={titulo}
          className="n-titulo"
          rows={1}
          placeholder="¿Qué hay que hacer?"
          aria-label="Título"
          value={v.title}
          onChange={(e) => pon({ title: e.target.value.replace(/\n/g, " ") })}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault();
            guardar();
          }}
        />
        <AreaTexto className="n-notas-crear" rows={1} placeholder="Notas" aria-label="Notas" value={v.notes} onChange={(e) => pon({ notes: e.target.value })} />
        {bandeja.length ? <Bandeja lista={bandeja} alQuitar={quitar} /> : null}
        {noCupo ? (
          <p className="n-no-cupo" role="alert">
            {noCupo}
          </p>
        ) : null}
        {encima ? <AquiSueltas /> : null}
        <div className="n-ops">
          <BotonMenu nombre="Para quién" menu={(m) => <MenuPersona {...m} personas={personas} valor={v.para} conmigo alElegir={(para) => pon({ para, vistoBueno: para ? v.vistoBueno : false, copia: para ? v.copia?.filter((x) => x !== para) : undefined })} />}>
            {persona ? <Cara nombre={persona.name} chica /> : null}
            {persona ? persona.name.split(" ")[0] : "Para mí"}
          </BotonMenu>
          {persona && personas.length > 1 ? <ConCopia personas={personas} para={v.para} valor={v.copia ?? []} vacio="Con copia" antes="Copia a " alCambiar={(quien, si) => pon({ copia: conOSin(v.copia ?? [], quien, si) })} /> : null}
          <BotonMenu nombre="Para cuándo" menu={(m) => <MenuFecha {...m} hoy={hoy} valor={v.dueOn} alElegir={(dueOn) => pon({ dueOn })} />}>
            {v.dueOn ? paraCuando(v.dueOn, hoy).texto || diaYMes(v.dueOn) : "Sin fecha"}
          </BotonMenu>
          <BotonMenu nombre="Etiqueta" menu={(m) => <MenuEtiqueta {...m} etiquetas={etiquetas} valor={v.tagId} alElegir={(tagId) => pon({ tagId })} alCrear={alCrearEtiqueta} />}>
            {etiqueta ? <IconoEtiqueta etiqueta={etiqueta} /> : null}
            {etiqueta?.name ?? "Etiqueta"}
          </BotonMenu>
          {v.para ? null : (
            <BotonMenu nombre="Repetir" menu={(m) => <MenuRepetir {...m} hoy={v.dueOn ?? hoy} valor={v.repetir} alElegir={(repetir) => pon({ repetir })} />}>
              {v.repetir ? null : <Icono i="repetir" className="n-suelto" />}
              {v.repetir ? textoRegla(v.repetir) : "Repetir"}
            </BotonMenu>
          )}
          <button type="button" className="n-val n-solo" aria-label="Adjuntar archivo" title="Adjuntar" onClick={() => archivos.current?.click()}>
            <Icono i="clip" className="n-suelto" />
          </button>
          <input
            ref={archivos}
            type="file"
            multiple
            hidden
            aria-label="Archivos para el pendiente"
            onChange={(e) => {
              agregar([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
        </div>
        {pregunta ? (
          <div className="n-fin" role="group" aria-label="¿Descartar?">
            <strong>¿Descartar?</strong>
            <span>
              <button type="button" className="n-bt" autoFocus onClick={seguir}>
                Seguir
              </button>
              <button type="button" className="n-bt mal" onClick={() => (quedan ? alSaltar?.() : caja.current?.close())}>
                {quedan ? "Solo esta" : "Descartar"}
              </button>
              {quedan ? (
                <button type="button" className="n-bt mal" onClick={() => caja.current?.close()}>
                  Todas
                </button>
              ) : null}
            </span>
          </div>
        ) : (
          <div className="n-fin">
            {persona ? (
              <label>
                <button
                  type="button"
                  className="n-sw"
                  role="switch"
                  aria-checked={v.vistoBueno}
                  aria-label="Lo reviso yo al terminar"
                  onClick={() => pon({ vistoBueno: !v.vistoBueno })}
                />
                Lo reviso yo al terminar
              </label>
            ) : null}
            <button type="submit" className="n-bt si" disabled={!listo}>
              {persona ? `Pedírselo a ${persona.name.split(" ")[0]}` : "Agregar"}
            </button>
          </div>
        )}
      </form>
    </dialog>
  );
}
