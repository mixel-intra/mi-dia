"use client";

// La hoja de la ficha (docs/03, «Abrir una ficha existente» y «Crear con detalle»).
//
// Abrir, de arriba a abajo: columna con su punto y «Listo»; título editable; «Estatus»: el último con
// su hora y, pegado abajo, el campo para actualizarlo (sin estatus: solo el campo); la barra de
// avance si ya tiene; «Más detalles» cerrado con «Agregar avance (%)», notas, historial, estado,
// prioridad, fecha, etiqueta y «Eliminar pendiente». Se guarda al tocar «Listo», al dar Enter en
// el título o en el estatus, o al cerrar: no hay botón Guardar.
// Crear: misma hoja con todo a la vista, «Cancelar» y «Agregar»; sin avance.
// Delegar (Fase 4): en una ficha propia, «Para» («Enviar a» al abrirla) elige a quién va; con alguien
// elegido el botón dice «Enviar» y se oculta «Estado». Una ficha recibida muestra «De Ana Ríos · ayer»
// bajo la columna, la franja roja si hay un toque activo y la conversación; no se puede reenviar.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { momento } from "@/lib/tablero/fechas";
import { hayAlgoEscrito, sePuedeGuardar } from "@/lib/tablero/hoja";
import { acomodarAvance } from "@/lib/tablero/reglas";
import {
  columna,
  ETAPAS,
  PRIORIDADES,
  type ColumnaId,
  type EntradaHistorial,
  type Etiqueta,
  type Ficha,
  type Persona,
  type Prioridad,
} from "@/lib/tablero/tipos";
import { IconoCampana } from "./iconos";

export interface ValoresHoja {
  title: string;
  notes: string;
  col: ColumnaId;
  priority: Prioridad;
  dueOn: string | null;
  tagId: string | null;
  /** A quién se envía; vacío = se queda conmigo. */
  para: string;
  /** Lo escrito en «Estatus» o «Actualizar estatus» (vacío: no cambia). */
  estatus: string;
  /** Avance acomodado a múltiplos de 5; nulo = sin avance. */
  avance: number | null;
}

export type CierreHoja = { tipo: "cancelar" } | { tipo: "eliminar" } | { tipo: "guardar"; valores: ValoresHoja };

interface Props {
  /** Ficha que se edita; nula al crear. */
  ficha: Ficha | null;
  /** Al crear: columna donde nacerá y valores iniciales. */
  inicial: ValoresHoja;
  etiquetas: Etiqueta[];
  /** Zona y «hoy» del usuario, para la hora del estatus y del historial. */
  zona: string;
  hoy: string;
  /** El historial de la ficha (se pide al abrirla). */
  cargarHistorial?: () => Promise<EntradaHistorial[]>;
  /** Las demás personas del equipo, para «Para» (sin quien está viendo). */
  destinatarios: Persona[];
  /** Ficha recibida: «De Ana Ríos · ayer». */
  deQuien?: string;
  /** Hay un toque activo: quién lo dio. */
  urgePor?: string;
  /** La conversación (solo en fichas recibidas). */
  conversacion?: ReactNode;
  alCerrar: (cierre: CierreHoja) => void;
}

const PASO_TECLADO = 5;

export function HojaFicha({
  ficha,
  inicial,
  etiquetas,
  zona,
  hoy,
  cargarHistorial,
  destinatarios,
  deQuien,
  urgePor,
  conversacion,
  alCerrar,
}: Props) {
  const crear = ficha === null;
  const dialogo = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLTextAreaElement>(null);
  const listo = useRef<HTMLButtonElement>(null);
  const detalles = useRef<HTMLDetailsElement>(null);
  const barra = useRef<HTMLInputElement>(null);
  const agregarAvance = useRef<HTMLButtonElement>(null);
  // Al crear, «salir» = cerrar sin decidir (clic fuera, Esc o un cierre que fuerza el navegador).
  const motivo = useRef<"guardar" | "cancelar" | "eliminar" | "salir">(ficha === null ? "salir" : "guardar");
  const [v, setV] = useState<ValoresHoja>(inicial);
  // Mientras arrastras, la barra sube de uno en uno; al soltar se acomoda al múltiplo de 5.
  const [crudo, setCrudo] = useState(inicial.avance ?? 0);
  const [acomodando, setAcomodando] = useState(false);
  const [historial, setHistorial] = useState<EntradaHistorial[] | null>(null);
  const cerrado = useRef(false);
  // Al crear: clic fuera o Esc con algo escrito pregunta qué hacer, en la misma hoja (decisión 112).
  const [preguntando, setPreguntando] = useState(false);
  const conAvance = v.avance !== null;

  const cambiar = <K extends keyof ValoresHoja>(campo: K, valor: ValoresHoja[K]) => setV((x) => ({ ...x, [campo]: valor }));

  const ajustarAlto = () => {
    const ta = titulo.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${ta.scrollHeight}px`;
  };

  useEffect(() => {
    const d = dialogo.current;
    if (!d || d.open) return;
    d.showModal();
    d.scrollTop = 0;
    if (crear) titulo.current?.focus();
    else listo.current?.focus();
    ajustarAlto();
  }, [crear]);

  useLayoutEffect(ajustarAlto, [v.title]);

  useEffect(() => {
    if (crear || !cargarHistorial) return;
    let vigente = true;
    cargarHistorial()
      .then((h) => {
        if (vigente) setHistorial(h);
      })
      .catch(() => {
        // Sin conexión: la hoja se abre igual, sin historial.
      });
    return () => {
      vigente = false;
    };
  }, [crear, cargarHistorial]);

  // El evento nativo «change» llega al soltar la barra (o con cada tecla): ahí se acomoda.
  useEffect(() => {
    const el = barra.current;
    if (!el) return;
    const alSoltar = () => {
      const valor = Number(el.value);
      const acomodado = acomodarAvance(valor);
      if (acomodado !== valor) {
        setAcomodando(true);
        setTimeout(() => setAcomodando(false), 220);
      }
      setCrudo(acomodado);
      setV((x) => ({ ...x, avance: acomodado }));
    };
    el.addEventListener("change", alSoltar);
    return () => el.removeEventListener("change", alSoltar);
  }, [conAvance]);

  const cerrar = (como: "guardar" | "cancelar" | "eliminar") => {
    motivo.current = como;
    dialogo.current?.close();
    // El evento «close» del diálogo llega después, en otra tarea; el foco ya regresó a la ficha.
    // Si en ese hueco llega Mayús + flecha, la ficha se movía y luego el guardado de la hoja (con la
    // columna de antes) la regresaba. Se cierra aquí mismo; el «close» de después ya no hace nada.
    alCerrarDialogo();
  };

  /** Clic fuera o Esc. Al editar se guarda como siempre; al crear, sin nada escrito solo se cierra. */
  const salir = () => {
    if (!crear) cerrar("guardar");
    else if (hayAlgoEscrito(v)) setPreguntando(true);
    else cerrar("cancelar");
  };

  // Al preguntar, el foco va a la primera opción (Enviar o Agregar; sin título, Descartar).
  useEffect(() => {
    if (preguntando) dialogo.current?.querySelector<HTMLButtonElement>(".pregunta button")?.focus();
  }, [preguntando]);

  const seguirEditando = () => {
    setPreguntando(false);
    requestAnimationFrame(() => titulo.current?.focus());
  };

  const alCerrarDialogo = () => {
    if (cerrado.current) return;
    const m = motivo.current;
    if (m === "salir") {
      // El navegador cerró la hoja sin que eligieras (p. ej. dos Esc seguidos): con algo escrito
      // se vuelve a abrir con la pregunta; sin nada, se descarta.
      if (hayAlgoEscrito(v)) {
        setPreguntando(true);
        // Fuera del evento: dentro, el mismo Esc la vuelve a cerrar.
        setTimeout(() => {
          const d = dialogo.current;
          if (d && !d.open && !cerrado.current) d.showModal();
        }, 0);
        return;
      }
      cerrado.current = true;
      alCerrar({ tipo: "cancelar" });
      return;
    }
    cerrado.current = true;
    if (m === "guardar") alCerrar({ tipo: "guardar", valores: { ...v, avance: v.avance === null ? null : acomodarAvance(crudo) } });
    else alCerrar({ tipo: m });
  };

  const ponerAvance = () => {
    setCrudo(0);
    cambiar("avance", 0);
    requestAnimationFrame(() => barra.current?.focus());
  };

  const quitarAvance = () => {
    cambiar("avance", null);
    if (detalles.current) detalles.current.open = true;
    requestAnimationFrame(() => agregarAvance.current?.focus());
  };

  const col = columna(crear ? inicial.col : ficha.col);
  const recibida = Boolean(ficha?.sentBy);
  const enviando = !recibida && v.para !== "";
  const conEstatus = Boolean(ficha?.statusText);
  const lineas = historial ? [...historial].reverse() : [];

  return (
    <dialog
      ref={dialogo}
      className="hoja"
      aria-labelledby="fTitle"
      onClose={(e) => {
        // React pasa hacia arriba el «close» de un diálogo de adentro (la conversación completa).
        if (e.target === dialogo.current) alCerrarDialogo();
      }}
      onCancel={(e) => {
        // Esc: al editar, cierra y guarda; al crear, pregunta si escribiste algo (decisión 112).
        if (e.target !== dialogo.current) return;
        e.preventDefault();
        if (preguntando) seguirEditando();
        else salir();
      }}
      onClick={(e) => {
        // Con la pregunta a la vista, clic fuera no hace nada: hay que elegir.
        if (e.target === dialogo.current && !preguntando) salir();
      }}
    >
      <form
        className="sheet"
        hidden={preguntando}
        onSubmit={(e) => {
          e.preventDefault();
          cerrar("guardar");
        }}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-head">
          {crear ? (
            <button className="text-btn" type="button" onClick={() => cerrar("cancelar")}>
              Cancelar
            </button>
          ) : null}
          <span className={`kicker tone-${col.tono}`}>{crear ? "Nuevo pendiente" : col.nombre}</span>
          <button className="text-btn" type="submit" ref={listo}>
            {enviando ? "Enviar" : crear ? "Agregar" : "Listo"}
          </button>
        </div>
        {deQuien ? <p className="from-note">{deQuien}</p> : null}

        <label className="sr-only" htmlFor="fTitle">
          Título
        </label>
        <textarea
          ref={titulo}
          className="f-title"
          id="fTitle"
          rows={1}
          placeholder="Título"
          enterKeyHint="done"
          value={v.title}
          onChange={(e) => cambiar("title", e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              cerrar("guardar");
            }
          }}
        />

        {urgePor ? (
          <p className="urge-note">
            <IconoCampana />
            <span>{urgePor} te dio un toque: esto urge.</span>
          </p>
        ) : null}

        <div className={`field estatus${conEstatus ? " con" : ""}`}>
          <label htmlFor="fNote">Estatus</label>
          {conEstatus && ficha ? (
            <div className="cur">
              <p>{ficha.statusText}</p>
              {ficha.statusAt ? <small>{momento(ficha.statusAt, zona, hoy)}</small> : null}
            </div>
          ) : null}
          <input
            type="text"
            id="fNote"
            aria-label={conEstatus ? "Actualizar estatus" : undefined}
            placeholder={conEstatus ? "Actualizar estatus" : "Ej. Ya se facturó; en espera del pago"}
            autoComplete="off"
            enterKeyHint="done"
            maxLength={1000}
            value={v.estatus}
            onChange={(e) => cambiar("estatus", e.target.value)}
          />
        </div>

        {conAvance ? (
          <div className="prog">
            <div className="prog-top">
              <label className="f-label" htmlFor="fProg">
                Avance
              </label>
              <output htmlFor="fProg">{crudo}%</output>
              <button className="link-sm" type="button" onClick={quitarAvance}>
                Quitar
              </button>
            </div>
            <div
              className={`slider${acomodando ? " snap" : ""}${crudo === 0 ? " zero" : ""}`}
              style={{ "--pn": (crudo / 100).toFixed(3) } as CSSProperties}
            >
              <div className="sl-track">
                <div className="sl-fill" />
              </div>
              <input
                ref={barra}
                type="range"
                id="fProg"
                min={0}
                max={100}
                step={1}
                value={crudo}
                onChange={(e) => setCrudo(Number(e.target.value))}
                onKeyDown={(e) => {
                  // Con teclado, de 5 en 5: cada tecla ya cae en un múltiplo de 5.
                  const paso =
                    e.key === "ArrowRight" || e.key === "ArrowUp" ? PASO_TECLADO : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -PASO_TECLADO : 0;
                  if (!paso) return;
                  e.preventDefault();
                  const nuevo = acomodarAvance(acomodarAvance(crudo) + paso);
                  setCrudo(nuevo);
                  cambiar("avance", nuevo);
                }}
              />
            </div>
          </div>
        ) : null}

        {conversacion ? <div className="field hilo-ficha">{conversacion}</div> : null}

        <details ref={detalles} className={`more${crear ? " flat" : ""}`} open={crear || undefined}>
          <summary>Más detalles</summary>
          <div className="more-body">
            {!crear && !conAvance ? (
              <button className="more-btn" type="button" ref={agregarAvance} onClick={ponerAvance}>
                Agregar avance (%)
              </button>
            ) : null}

            <label className="sr-only" htmlFor="fNotes">
              Notas
            </label>
            <textarea
              className="f-notes"
              id="fNotes"
              rows={3}
              placeholder="Notas"
              value={v.notes}
              onChange={(e) => cambiar("notes", e.target.value)}
            />

            {lineas.length ? (
              <details className="hist">
                <summary>Historial ({lineas.length})</summary>
                <div>
                  {lineas.map((h) => (
                    <div className="hist-row" key={h.id}>
                      <span>{h.text}</span>
                      <span>
                        {h.col ? `${columna(h.col).corto} · ` : ""}
                        {momento(h.at, zona, hoy)}
                      </span>
                    </div>
                  ))}
                </div>
              </details>
            ) : null}

            {recibida ? null : (
              <div className="field">
                <label htmlFor="fTo">{crear ? "Para" : "Enviar a"}</label>
                <select id="fTo" value={v.para} onChange={(e) => cambiar("para", e.target.value)}>
                  <option value="">{crear ? "Mí" : "Nadie, se queda conmigo"}</option>
                  {destinatarios.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <fieldset className="field" hidden={enviando}>
              <legend>Estado</legend>
              <div className="seg">
                {ETAPAS.map((c) => (
                  <label key={c.id}>
                    <input
                      type="radio"
                      name="fStatus"
                      value={c.id}
                      checked={v.col === c.id}
                      onChange={() => cambiar("col", c.id)}
                    />
                    <span>{c.corto}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="field">
              <legend>Prioridad</legend>
              <div className="seg">
                {PRIORIDADES.map((p) => (
                  <label key={p.id}>
                    <input
                      type="radio"
                      name="fPrio"
                      value={p.id}
                      checked={v.priority === p.id}
                      onChange={() => cambiar("priority", p.id)}
                    />
                    <span>{p.nombre}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="grid2">
              <div className="field">
                <label htmlFor="fDue">Fecha de entrega</label>
                <input
                  type="date"
                  id="fDue"
                  value={v.dueOn ?? ""}
                  onChange={(e) => cambiar("dueOn", e.target.value || null)}
                />
              </div>
              <div className="field">
                <label htmlFor="fTag">Etiqueta</label>
                <select id="fTag" value={v.tagId ?? ""} onChange={(e) => cambiar("tagId", e.target.value || null)}>
                  <option value="">Sin etiqueta</option>
                  {etiquetas.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {crear ? null : (
              <button className="danger-btn" type="button" onClick={() => cerrar("eliminar")}>
                Eliminar pendiente
              </button>
            )}
          </div>
        </details>
      </form>

      {preguntando ? (
        <div className="sheet pregunta" role="alertdialog" aria-labelledby="preguntaTitulo" aria-describedby="preguntaTexto">
          <h2 className="pregunta-titulo" id="preguntaTitulo">
            {!sePuedeGuardar(v)
              ? "¿Descartar lo que escribiste?"
              : enviando
                ? `¿Enviar a ${destinatarios.find((p) => p.id === v.para)?.name ?? "esa persona"}?`
                : "¿Agregar este pendiente?"}
          </h2>
          <p className="pregunta-texto" id="preguntaTexto">
            {sePuedeGuardar(v) ? "Si lo descartas, se pierde lo que escribiste." : "Sin título no se puede guardar."}
          </p>
          {sePuedeGuardar(v) ? (
            <button className="btn-wide" type="button" onClick={() => cerrar("guardar")}>
              {enviando ? "Enviar" : "Agregar"}
            </button>
          ) : null}
          <button className="danger-btn center" type="button" onClick={() => cerrar("cancelar")}>
            Descartar
          </button>
          <button className="text-btn center" type="button" onClick={seguirEditando}>
            Seguir editando
          </button>
        </div>
      ) : null}
    </dialog>
  );
}
