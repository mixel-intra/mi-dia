"use client";

// La ficha, a un lado del tablero. No hay «Guardar»: cada cosa se guarda al cambiarla o al salir
// del campo. Arriba lo de todos los días (en qué va); los detalles se abren si hacen falta.

import { ApartarTiempo } from "./Apartar";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { enEspera } from "@/lib/tablero/delegar";
import { momento } from "@/lib/tablero/fechas";
import { haceRato, paraCuando } from "@/lib/tablero/nuevo";
import { seHace } from "@/lib/tablero/reglas";
import { textoRegla, type ReglaRepetir } from "@/lib/tablero/repetir";
import { columna, type ColumnaId, type EntradaHistorial, type Etiqueta, type Ficha, type Persona } from "@/lib/tablero/tipos";
import { diaLocal, diasEntre } from "@/lib/tiempo/tiempo";
import type { ValoresHoja } from "../tablero/HojaFicha";
import { Acordeon, CabezaPanel } from "./Panel";
import { ArchivosDeFicha } from "./Adjuntos";
import { AreaTexto } from "./AreaTexto";
import { BotonMenu, ConCopia, conOSin, MenuColumna, MenuEtiqueta, MenuFecha, MenuPersona, MenuRepetir } from "./campos";
import { Cara, Icono, IconoEtiqueta } from "./iconos";
import { Menu } from "./Menu";
import { primero, useMundo } from "./mundo";
import { ConPlatica } from "./Platica";

interface Props {
  ficha: Ficha;
  etiquetas: Etiqueta[];
  personas: Persona[];
  remitente: string;
  aprueba: string;
  repetir: ReglaRepetir | null;
  zona: string;
  hoy: string;
  /** Cambia cada minuto, para «Hace 5 min». */
  minutos: number | null;
  cargarHistorial: () => Promise<EntradaHistorial[]>;
  alCambiar: (cambios: Partial<ValoresHoja>) => void;
  alMover: (col: ColumnaId) => void;
  /** Empezar o dejar de hacerla; solo en Hoy. */
  alHacer: () => void;
  alCrearEtiqueta: (nombre: string) => Etiqueta;
  /** Solo si ya está hecha. */
  alArchivar?: () => void;
  alEliminar: () => void;
}


/** Un texto que se guarda al salir del campo, también si el panel se cierra a medio escribir. */
export function useTexto(valor: string, guardar: (v: string) => void) {
  const [texto, setTexto] = useState<string | null>(null);
  const vivo = useRef({ texto, guardar });
  useEffect(() => {
    vivo.current = { texto, guardar };
  });
  // Se abrió otra ficha a medio escribir: lo escrito se guarda en la suya.
  useEffect(
    () => () => {
      const { texto: t, guardar: g } = vivo.current;
      vivo.current.texto = null;
      if (t !== null) g(t);
    },
    [],
  );
  const soltar = () => {
    const t = vivo.current.texto;
    vivo.current.texto = null;
    setTexto(null);
    if (t !== null && t !== valor) guardar(t);
  };
  return { value: texto ?? valor, poner: setTexto, soltar };
}

export function PanelFicha(p: Props) {
  const { ir, copias, nombre, yo } = useMundo();
  const { ficha, hoy, zona, remitente } = p;
  const hecha = ficha.col === "done";
  const espera = enEspera(ficha);
  const etiqueta = p.etiquetas.find((e) => e.id === ficha.tagId);
  const [mas, setMas] = useState(false);
  const [archivos, setArchivos] = useState(0);
  const [para, setPara] = useState("");
  const [reviso, setReviso] = useState(false);
  const [copia, setCopia] = useState<string[]>([]);
  const alTanto = (copias[ficha.id] ?? []).filter((x) => x !== yo).map(nombre);
  const [historial, setHistorial] = useState<EntradaHistorial[]>([]);
  const [masOpciones, setMasOpciones] = useState<HTMLElement | null>(null);
  const [avance, setAvance] = useState<number | null>(null);
  const titulo = useTexto(ficha.title, (title) => title.trim() && p.alCambiar({ title }));
  const notas = useTexto(ficha.notes, (notes) => p.alCambiar({ notes }));
  const estatus = useTexto("", (t) => t.trim() && p.alCambiar({ estatus: t }));

  const { cargarHistorial } = p;
  useEffect(() => {
    let vigente = true;
    // Lo recién guardado va en camino: se le da un momento para aparecer.
    const t = window.setTimeout(() => cargarHistorial().then((h) => vigente && setHistorial(h), () => undefined), 150);
    return () => {
      vigente = false;
      clearTimeout(t);
    };
  }, [cargarHistorial, ficha.statusText, ficha.progress]);

  const fecha = ficha.dueOn ? (hecha ? { texto: momentoDeFecha(ficha.dueOn, hoy), vencida: false } : paraCuando(ficha.dueOn, hoy)) : null;
  const pct = avance ?? ficha.progress ?? 0;
  const elegida = p.personas.find((x) => x.id === para);
  const soltarAvance = () => {
    if (avance !== null && avance !== ficha.progress) p.alCambiar({ avance });
    setAvance(null);
  };
  // `minutos` hace que esto se vuelva a contar cada minuto.
  const hace = ficha.statusAt && p.minutos !== null ? haceRato(new Date().getTime() - new Date(ficha.statusAt).getTime(), diasEntre(diaLocal(zona, new Date(ficha.statusAt)), hoy)) : "";

  const arriba = (
    <>
      <div className="n-fi">
        <AreaTexto
          className="n-titulo"
          rows={1}
          aria-label="Título"
          value={titulo.value}
          onChange={(e) => titulo.poner(e.target.value.replace(/\n/g, " "))}
          onBlur={titulo.soltar}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault();
            e.currentTarget.blur();
          }}
        />
        {ficha.statusText && !hecha ? (
          <div className="n-ultimo">
            <small>
              Último estatus <time>{hace}</time>
            </small>
            <p>{ficha.statusText}</p>
          </div>
        ) : null}
        {hecha ? null : (
          <input
            className="n-en-que-va"
            placeholder={ficha.statusText ? "Actualizar estatus" : "¿En qué va?"}
            aria-label={ficha.statusText ? "Actualizar estatus" : "En qué va"}
            autoComplete="off"
            enterKeyHint="done"
            value={estatus.value}
            onChange={(e) => estatus.poner(e.target.value)}
            onBlur={estatus.soltar}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) estatus.soltar();
            }}
          />
        )}
        {espera ? <p className="n-nota-espera">{p.aprueba ? `${primero(p.aprueba)} lo está revisando` : "En espera de su visto bueno"}</p> : null}
      </div>
    </>
  );
  const datos = (
    <>
      <Acordeon nombre="Detalles" abierto={!ficha.sentBy} resumen={resumenDe(columna(ficha.col).nombre, fecha?.texto, archivos, ficha.notes, etiqueta?.name)}>
        <div className="n-da">
          <Dato nombre="Estado">
            <BotonMenu nombre="Estado" menu={(m) => <MenuColumna {...m} valor={ficha.col} alElegir={p.alMover} />}>
              {columna(ficha.col).nombre}
            </BotonMenu>
          </Dato>
          {remitente ? (
            <Dato nombre="Lo pidió">
              <button type="button" className="n-val" title={`Chat con ${primero(remitente)}`} onClick={() => ir({ k: "chat", id: ficha.sentBy! }, true)}>
                <Cara nombre={remitente} chica />
                {remitente}
              </button>
            </Dato>
          ) : hecha ? null : (
            <Dato nombre="Lo hace">
              <BotonMenu nombre="Lo hace" menu={(m) => <MenuPersona {...m} personas={p.personas} valor={para} conmigo alElegir={(x) => (setPara(x), setCopia(copia.filter((c) => c !== x)))} />}>
                {elegida ? <Cara nombre={elegida.name} chica /> : null}
                {elegida ? primero(elegida.name) : "Yo"}
              </BotonMenu>
            </Dato>
          )}
          {elegida && p.personas.length > 1 ? (
            <Dato nombre="Con copia">
              <ConCopia personas={p.personas} para={para} valor={copia} alCambiar={(quien, si) => setCopia(conOSin(copia, quien, si))} />
            </Dato>
          ) : null}
          {elegida ? (
            <div className="n-enviar">
              <label>
                <button type="button" className="n-sw" role="switch" aria-checked={reviso} aria-label="Lo reviso yo al terminar" onClick={() => setReviso(!reviso)} />
                Lo reviso yo al terminar
              </label>
              <button type="button" className="n-bt si" onClick={() => p.alCambiar({ para, vistoBueno: reviso, copia })}>
                Pedírselo a {primero(elegida.name)}
              </button>
            </div>
          ) : null}
          <Dato nombre="Para">
            <BotonMenu nombre="Para cuándo" menu={(m) => <MenuFecha {...m} hoy={hoy} valor={ficha.dueOn} alElegir={(dueOn) => p.alCambiar({ dueOn })} />}>
              {fecha ? <span className={fecha.vencida ? "r" : undefined}>{fecha.texto}</span> : "Sin fecha"}
            </BotonMenu>
          </Dato>
          {hecha ? null : <ApartarTiempo key={ficha.id} fichaId={ficha.id} />}
          {remitente && alTanto.length ? (
            <Dato nombre="Al tanto">
              <span className="n-val">
                {alTanto.length === 1 ? <Cara nombre={alTanto[0]} chica /> : null}
                {alTanto.length === 1 ? alTanto[0] : alTanto.map(primero).join(", ")}
              </span>
            </Dato>
          ) : null}
          {remitente && ficha.pideOk && !hecha ? (
            <Dato nombre="Al terminar">
              <span className="n-val">{primero(remitente)} lo revisa</span>
            </Dato>
          ) : null}
          {etiqueta || mas ? (
            <Dato nombre="Etiqueta">
              <BotonMenu nombre="Etiqueta" menu={(m) => <MenuEtiqueta {...m} etiquetas={p.etiquetas} valor={ficha.tagId} alElegir={(tagId) => p.alCambiar({ tagId })} alCrear={p.alCrearEtiqueta} />}>
                {etiqueta ? <IconoEtiqueta etiqueta={etiqueta} /> : null}
                {etiqueta?.name ?? "Sin etiqueta"}
              </BotonMenu>
            </Dato>
          ) : null}
          {!hecha && (ficha.progress !== null || mas) ? (
            <Dato nombre="Avance">
              <input
                type="range"
                className="n-rango"
                min={0}
                max={100}
                step={5}
                value={pct}
                aria-label="Avance"
                aria-valuetext={`${pct}%`}
                style={{ "--p": `${pct}%` } as CSSProperties}
                onChange={(e) => setAvance(Number(e.target.value))}
                onPointerUp={soltarAvance}
                onKeyUp={soltarAvance}
                onBlur={soltarAvance}
              />
              <output>{pct}%</output>
            </Dato>
          ) : null}
          {!remitente && (p.repetir || mas) ? (
            <Dato nombre="Repetir">
              <BotonMenu nombre="Repetir" menu={(m) => <MenuRepetir {...m} hoy={ficha.dueOn ?? hoy} valor={p.repetir} alElegir={(repetir) => p.alCambiar({ repetir })} />}>
                {p.repetir ? textoRegla(p.repetir) : "No se repite"}
              </BotonMenu>
            </Dato>
          ) : null}
          {mas ? <AreaTexto className="n-notas" rows={2} placeholder="Notas" aria-label="Notas" value={notas.value} onChange={(e) => notas.poner(e.target.value)} onBlur={notas.soltar} /> : null}
          <ArchivosDeFicha fichaId={ficha.id} mas={mas && !ficha.sentBy} suelta={!ficha.sentBy} duena alContar={setArchivos} />
          <BotonMas abierto={mas} notas={Boolean(notas.value.trim())} alCambiar={setMas} />
        </div>
      </Acordeon>
      {historial.length ? (
        <Acordeon nombre="Movimientos" resumen={String(historial.length)}>
          <ul className="n-mov">
            {[...historial]
              .sort((a, b) => b.at.localeCompare(a.at))
              .map((h) => (
                <li key={h.id}>
                  {h.kind === "status" ? "Cambio de estatus: " : ""}
                  {h.text}
                  <span>{momento(h.at, zona, hoy)}</span>
                </li>
              ))}
          </ul>
        </Acordeon>
      ) : null}
    </>
  );

  return (
    <>
      <CabezaPanel titulo={remitente ? `De ${primero(remitente)}` : "Mío"} callado>
        {ficha.col === "doing" ? (
          <button type="button" className={`n-x${seHace(ficha) ? " n-va" : ""}`} aria-label={seHace(ficha) ? "Dejar de hacerla" : "Empezar"} title={seHace(ficha) ? "Pausar" : "Empezar"} onClick={p.alHacer}>
            <Icono i={seHace(ficha) ? "pausa" : "tocar"} />
          </button>
        ) : null}
        <button
          type="button"
          className="n-x"
          aria-label="Más opciones"
          aria-haspopup="menu"
          aria-expanded={masOpciones !== null}
          onClick={(e) => {
            const b = e.currentTarget;
            setMasOpciones((a) => (a ? null : b));
          }}
        >
          <Icono i="puntos" />
        </button>
        {masOpciones ? (
          <Menu ancla={masOpciones} nombre="Más opciones" alCerrar={() => setMasOpciones(null)} opciones={[...(p.alArchivar ? [{ texto: "Archivar", alElegir: p.alArchivar }] : []), { texto: "Eliminar", mal: true, alElegir: p.alEliminar }]} />
        ) : null}
      </CabezaPanel>
      {ficha.sentBy ? (
        <ConPlatica fichaId={ficha.id} otro={ficha.sentBy} datos={datos}>
          {arriba}
        </ConPlatica>
      ) : (
        <div className="n-sc">
          {arriba}
          {datos}
        </div>
      )}
    </>
  );
}

/** Lo que se sabe de la ficha sin abrir «Detalles». */
export const resumenDe = (estado: string, fecha: string | undefined, archivos: number, notas: string | undefined, etiqueta: string | undefined) =>
  [estado, fecha, archivos ? `${archivos} ${archivos === 1 ? "archivo" : "archivos"}` : "", notas?.trim() ? "Con notas" : "", etiqueta].filter(Boolean).join(" · ");

/** Ya hecha: la fecha a secas, sin reclamo. */
function momentoDeFecha(fecha: string, hoy: string): string {
  return paraCuando(fecha, hoy).texto.replace(/^Era para (el )?/, "").replace(/^ayer$/, "Ayer");
}

export function Dato({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <div className="n-dato">
      <span>{nombre}</span>
      {children}
    </div>
  );
}

/** Lo que casi no se usa espera aquí. Si hay notas guardadas, lo dice: nadie debe perdérselas. */
export function BotonMas({ abierto, notas, alCambiar }: { abierto: boolean; notas: boolean; alCambiar: (v: boolean) => void }) {
  return (
    <button type="button" className="n-masd" aria-expanded={abierto} onClick={() => alCambiar(!abierto)}>
      {abierto ? "Menos detalles" : notas ? "Más detalles y notas" : "Más detalles"}
      <Icono i="abajo" />
    </button>
  );
}
