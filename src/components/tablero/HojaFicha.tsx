"use client";

// La hoja de la ficha (docs/03, «Abrir una ficha existente» y «Crear con detalle»; paquete 1,
// puntos 1 a 5: la ficha a dieta).
//
// Abrir, de arriba a abajo: el nombre de la columna (un botón: al tocarlo sale debajo el selector
// de columna) y «Listo»; «De Ana Ríos · ayer» si me la enviaron; título; último estatus con su
// hora y el campo «Actualizar estatus» (sin estatus: un solo campo «Estatus»); la barra de avance
// si ya tiene; la conversación si es recibida; y «Más detalles», cerrado: notas, «Entrega deseada»
// y «Mi etiqueta», «Repetir» (punto 6), «Enviar a», «Agregar avance (%)», historial y «Eliminar pendiente».
// Se guarda al tocar «Listo», al dar Enter en el título o en el estatus, o al cerrar.
// Crear: «Cancelar», «Nuevo en Por hacer» y «Agregar»; título, «Para» (por defecto «Mí») y
// «Más detalles» cerrado. Sin estatus ni avance. Entra a la columna que diga el encabezado.
// Delegar (Fase 4): con alguien elegido en «Para» o «Enviar a» el botón dice «Enviar» y la columna
// ya no se puede cambiar (entra a Recibidos de la otra persona). Una recibida no se puede reenviar.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { momento } from "@/lib/tablero/fechas";
import { hayAlgoEscrito, sePuedeGuardar } from "@/lib/tablero/hoja";
import { acomodarAvance, plegar } from "@/lib/tablero/reglas";
import { campoDeRegla, reglaDelCampo, type ReglaRepetir } from "@/lib/tablero/repetir";
import { columna, ETAPAS, type ColumnaId, type EntradaHistorial, type Etiqueta, type Ficha, type Persona } from "@/lib/tablero/tipos";
import { vencimiento } from "@/lib/tiempo/tiempo";
import { CampoEtiqueta } from "./CampoEtiqueta";
import { MarcaEtiqueta } from "./MarcaEtiqueta";
import { movimientoReducido } from "./useFlip";
import { IconoCampana, IconoCerrar, IconoExpandir, IconoPalomita } from "./iconos";
import { SelectorRepetir } from "./SelectorRepetir";
import { enEspera } from "@/lib/tablero/delegar";
import { useDespliegue } from "./useDespliegue";

export interface ValoresHoja {
  title: string;
  notes: string;
  col: ColumnaId;
  dueOn: string | null;
  /** Mi etiqueta para esta ficha (al guardar: la que diga el campo, creada si no existía). */
  tagId: string | null;
  /** A quién se envía; vacío = se queda conmigo. */
  para: string;
  /** A quién más se le cuenta: solo con alguien en `para` (docs/02, sección 67). */
  copia?: string[];
  /** «Pedir mi visto bueno» (paquete 1, punto 7): solo cuenta con alguien en `para`. */
  vistoBueno: boolean;
  /** Lo escrito en «Estatus» o «Actualizar estatus» (vacío: no cambia). */
  estatus: string;
  /** Avance acomodado a múltiplos de 5; nulo = sin avance. */
  avance: number | null;
  /** Cuándo se repite (al abrir: la regla guardada; al guardar: la que diga el campo); nulo = no se repite. */
  repetir: ReglaRepetir | null;
}

export type CierreHoja = { tipo: "cancelar" } | { tipo: "eliminar" } | { tipo: "guardar"; valores: ValoresHoja };

interface Props {
  /** Ficha que se edita; nula al crear. */
  ficha: Ficha | null;
  /** Al crear: columna donde nacerá y valores iniciales. */
  inicial: ValoresHoja;
  /** Mis etiquetas. */
  etiquetas: Etiqueta[];
  /** Crea una etiqueta mía con ese nombre y la regresa ya lista para usarse. */
  alCrearEtiqueta: (nombre: string) => Etiqueta;
  /** Zona y «hoy» del usuario, para la hora del estatus y del historial. */
  zona: string;
  hoy: string;
  /** El historial de la ficha (se pide al abrirla). */
  cargarHistorial?: () => Promise<EntradaHistorial[]>;
  /** Las demás personas del equipo, para «Para» (sin quien está viendo). */
  destinatarios: Persona[];
  /** Quien me la envió (nombre completo): el tercer dato dice «De Ana» y no se puede cambiar. */
  remitente?: string;
  /** Hay un toque activo: quién lo dio. */
  urgePor?: string;
  /** La conversación (solo en fichas recibidas). */
  conversacion?: ReactNode;
  /** «Pedir visto bueno»: cerré algo que me enviaron y quiero que me lo aprueben (docs/02 §30). */
  alPedirOk?: (a?: string) => void;
  /** A quién le pedí el visto bueno de esta ficha mía (su nombre). */
  aprueba?: string;
  /** Clic fuera de una ficha abierta, ya guardada: dónde cayó, por si fue en otra tarjeta. */
  alTocarFuera?: (x: number, y: number) => void;
  alCerrar: (cierre: CierreHoja) => void;
}

const PASO_TECLADO = 5;

/** Un título es una línea, no un párrafo: hasta aquí deja escribir. */
const MAX_TITULO_HOJA = 250;

export function HojaFicha({
  ficha,
  inicial,
  etiquetas,
  alCrearEtiqueta,
  zona,
  hoy,
  cargarHistorial,
  destinatarios,
  remitente,
  urgePor,
  conversacion,
  alPedirOk,
  aprueba,
  alTocarFuera,
  alCerrar,
}: Props) {
  const crear = ficha === null;
  // Teléfono, al crear (decisiones 174 y 179): una tarjeta arriba de la pantalla, lejos del teclado.
  // Empieza corta; «Más detalles» la abre completa ahí mismo, sin brincar abajo.
  const [arriba] = useState(() => crear && typeof window !== "undefined" && window.matchMedia("(max-width: 759px), (max-height: 500px)").matches);
  const [corta, setCorta] = useState(arriba);
  const dialogo = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLTextAreaElement>(null);
  const notas = useRef<HTMLTextAreaElement>(null);
  const [notasGrandes, setNotasGrandes] = useState(false);
  const listo = useRef<HTMLButtonElement>(null);
  const detalles = useRef<HTMLDetailsElement>(null);
  const cuerpoDetalles = useRef<HTMLDivElement>(null);
  const historialPlegado = useRef<HTMLDetailsElement>(null);
  const cuerpoHistorial = useRef<HTMLDivElement>(null);
  // El selector de columna vive detrás del nombre de la columna (punto 2).
  const [eligiendoCol, setEligiendoCol] = useState(false);
  const cierreSelector = useRef<number | undefined>(undefined);
  // Lo escrito en «Mi etiqueta»: manda el texto, aunque no se haya confirmado con Enter (punto 5).
  const [textoEtiqueta, setTextoEtiqueta] = useState(() => etiquetas.find((t) => t.id === inicial.tagId)?.name ?? "");
  // «Repetir» (punto 6): la opción elegida y los controles de Personalizado. El día ancla es la
  // Entrega deseada si hay; si no, hoy.
  const [repetir, setRepetir] = useState(() => campoDeRegla(inicial.repetir, inicial.dueOn ?? hoy));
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
  // «Marcar como hecho» (paquete 2, punto 7): guarda como si hubieras elegido Hecho y dado «Listo».
  const marcadaHecha = useRef(false);

  // «Más detalles» y el historial se abren creciendo y se cierran encogiéndose (punto 1).
  useDespliegue(detalles, cuerpoDetalles);
  useDespliegue(historialPlegado, cuerpoHistorial, historial !== null);
  useEffect(() => () => window.clearTimeout(cierreSelector.current), []);

  /** La etiqueta que quedó escrita: la que ya existe con ese nombre o una nueva; vacío = ninguna. */
  const etiquetaEscrita = (): string | null => {
    const q = textoEtiqueta.replace(/\s+/g, " ").trim();
    if (!q) return null;
    const igual = etiquetas.find((t) => plegar(t.name) === plegar(q));
    return (igual ?? alCrearEtiqueta(q)).id;
  };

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

  // Las notas crecen con lo escrito (hasta el tope de su CSS; de ahí, se recorren por dentro).
  const ajustarNotas = () => {
    const ta = notas.current;
    if (!ta || !ta.offsetParent) return;
    ta.style.height = "auto";
    ta.style.height = `${ta.scrollHeight + 2}px`;
  };
  useLayoutEffect(ajustarNotas, [v.notes]);
  useEffect(() => {
    const det = detalles.current;
    if (!det) return;
    det.addEventListener("toggle", ajustarNotas);
    det.addEventListener("despliegue", ajustarNotas);
    return () => {
      det.removeEventListener("toggle", ajustarNotas);
      det.removeEventListener("despliegue", ajustarNotas);
    };
  }, []);

  // La tarjeta de arriba, ya completa, no pasa de lo que el teclado deja ver: se desplaza por dentro.
  useEffect(() => {
    const d = dialogo.current;
    const vista = window.visualViewport;
    if (!arriba || !d || !vista) return;
    const medir = () => d.style.setProperty("--a-la-vista", `${Math.round(vista.height)}px`);
    medir();
    vista.addEventListener("resize", medir);
    return () => {
      vista.removeEventListener("resize", medir);
      d.style.removeProperty("--a-la-vista");
    };
  }, [arriba]);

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

  // En escritorio la ficha que ya existe es un panel lateral: se recoge antes de cerrar, igual
  // que Enviados (decisión 185). Mientras se recoge sigue siendo modal: el tablero no recibe teclas.
  const recogiendo = useRef(false);
  const cerrar = (como: "guardar" | "cancelar" | "eliminar", luego?: () => void) => {
    const d = dialogo.current;
    if (recogiendo.current) return;
    if (d?.open && !crear && !movimientoReducido() && window.innerWidth >= 760) {
      recogiendo.current = true;
      d.classList.add("closing");
      window.setTimeout(() => {
        d.classList.remove("closing");
        recogiendo.current = false;
        cerrarYa(como);
        luego?.();
      }, 190);
      return;
    }
    cerrarYa(como);
    luego?.();
  };
  const cerrarYa = (como: "guardar" | "cancelar" | "eliminar") => {
    motivo.current = como;
    dialogo.current?.close();
    // El evento «close» del diálogo llega después, en otra tarea; el foco ya regresó a la ficha.
    // Si en ese hueco llega Mayús + flecha, la ficha se movía y luego el guardado de la hoja (con la
    // columna de antes) la regresaba. Se cierra aquí mismo; el «close» de después ya no hace nada.
    alCerrarDialogo();
  };

  /** Clic fuera o Esc. Al editar se guarda como siempre; al crear, sin nada escrito solo se cierra. */
  const salir = (luego?: () => void) => {
    if (!crear) cerrar("guardar", luego);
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
    if (m === "guardar") {
      alCerrar({ tipo: "guardar", valores: { ...v, col: marcadaHecha.current ? "done" : v.col, tagId: etiquetaEscrita(), repetir: reglaDelCampo(repetir, v.dueOn ?? hoy), avance: v.avance === null ? null : acomodarAvance(crudo) } });
    }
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

  // El encabezado dice la columna elegida; se aplica al dar «Listo».
  const col = columna(v.col);
  const recibida = Boolean(ficha?.sentBy);
  const enviando = !recibida && v.para !== "";
  const selectorAbierto = eligiendoCol && !enviando;

  const elegirColumna = (id: ColumnaId) => {
    cambiar("col", id);
    window.clearTimeout(cierreSelector.current);
    cierreSelector.current = window.setTimeout(() => setEligiendoCol(false), 160);
  };

  const campoPara = recibida ? null : (
    <div className="to-wrap">
      <div className="field">
        <label htmlFor="fTo">{crear ? "Para" : "Enviar a"}</label>
        <select
          id="fTo"
          value={v.para}
          // Al regresar a «Mí» o «Nadie», el visto bueno desaparece y se apaga.
          onChange={(e) => setV((x) => ({ ...x, para: e.target.value, vistoBueno: e.target.value ? x.vistoBueno : false }))}
        >
          <option value="">{crear ? "Mí" : "Nadie"}</option>
          {destinatarios.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      {v.para ? (
        <label className="switch-row slim" id="fOkRow" htmlFor="fOk">
          <span className="sw-txt">
            <b>Pedir mi visto bueno</b>
            <small>Cuando lo cierren, tú confirmas que quedó.</small>
          </span>
          <input type="checkbox" id="fOk" className="sw" checked={v.vistoBueno} onChange={(e) => cambiar("vistoBueno", e.target.checked)} />
        </label>
      ) : null}
    </div>
  );
  const conEstatus = Boolean(ficha?.statusText);

  // Los tres datos que se buscan primero, en fila (paquete 2, punto 7). Solo en una ficha que ya
  // existe. Tocar uno abre «Más detalles», lleva a su campo y le da foco.
  const entrega = v.dueOn ? vencimiento(v.dueOn, hoy, v.col === "done") : null;
  const nombreEtiqueta = textoEtiqueta.replace(/\s+/g, " ").trim();
  const etiquetaDelDato = nombreEtiqueta ? etiquetas.find((t) => plegar(t.name) === plegar(nombreEtiqueta)) : undefined;
  const primerNombre = (nombre: string | undefined) => (nombre ?? "").split(" ")[0] ?? "";
  const quien: [etiqueta: string, valor: string] = recibida
    ? ["De", primerNombre(remitente)]
    : ["Para", v.para ? primerNombre(destinatarios.find((p) => p.id === v.para)?.name) || "Mí" : "Mí"];
  const irAlCampo = (id: string) => {
    if (detalles.current) detalles.current.open = true;
    window.setTimeout(() => {
      const el = document.getElementById(id) as HTMLInputElement | null;
      if (!el) return;
      el.scrollIntoView({ block: "center", behavior: movimientoReducido() ? "auto" : "smooth" });
      el.focus({ preventScroll: true });
      if (el.type === "date" && el.showPicker) {
        try {
          el.showPicker();
        } catch {
          // Algunos navegadores solo lo permiten justo en el toque: el campo ya tiene el foco.
        }
      }
    }, 60);
  };
  const marcarHecho = () => {
    marcadaHecha.current = true;
    cerrar("guardar");
  };
  const lineas = historial ? [...historial].reverse() : [];

  return (
    <dialog
      ref={dialogo}
      className={`hoja ficha${crear ? "" : " con-datos"}${arriba ? " arriba" : ""}${corta ? " corta" : ""}`}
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
        if (e.target !== dialogo.current || preguntando) return;
        const { clientX: x, clientY: y } = e;
        salir(crear ? undefined : () => alTocarFuera?.(x, y));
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
          <button
            type="button"
            className={`kicker tone-${col.tono}`}
            aria-expanded={selectorAbierto}
            aria-controls="fStatusField"
            title="Cambiar de columna"
            disabled={enviando}
            onClick={() => setEligiendoCol((x) => !x)}
          >
            {crear ? `Nuevo en ${col.corto}` : col.nombre}
          </button>
          {enviando || crear ? (
            <button className="text-btn" type="submit" ref={listo}>
              {enviando ? "Enviar" : "Agregar"}
            </button>
          ) : (
            <button className="text-btn ok-btn" type="submit" aria-label="Listo" title="Listo" ref={listo}>
              <IconoPalomita />
            </button>
          )}
        </div>
        <fieldset className="field col-pick" id="fStatusField" hidden={!selectorAbierto}>
          <legend className="sr-only">Columna</legend>
          <div className="seg">
            {ETAPAS.map((c) => (
              <label key={c.id}>
                <input type="radio" name="fStatus" value={c.id} checked={v.col === c.id} onChange={() => elegirColumna(c.id)} />
                <span>{c.corto}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="sr-only" htmlFor="fTitle">
          Título
        </label>
        <textarea
          ref={titulo}
          className="f-title"
          id="fTitle"
          rows={1}
          placeholder={corta ? "¿Qué hay que hacer?" : "Título"}
          maxLength={MAX_TITULO_HOJA}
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

        {corta ? (
          <div className="quick">
            <div className="quick-cols" role="group" aria-label="Dónde va">
              {(["doing", "todo"] as const).map((id) => (
                <button key={id} type="button" aria-pressed={v.col === id} onClick={() => cambiar("col", id)}>
                  {columna(id).corto}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="quick-more"
              onClick={() => {
                setCorta(false);
                // Ya pidió los detalles: se abren de una vez, sin un segundo «Más detalles».
                if (detalles.current) detalles.current.open = true;
                requestAnimationFrame(() => titulo.current?.focus());
              }}
            >
              Más detalles
            </button>
          </div>
        ) : null}

        {crear ? null : (
          <div className="facts">
            <button type="button" className={`fact${entrega ? (entrega.vencida ? " is-late" : "") : " empty"}`} onClick={() => irAlCampo("fDue")}>
              <small>Entrega</small>
              <b>{entrega ? entrega.texto : "Sin fecha"}</b>
            </button>
            <button type="button" className={`fact${nombreEtiqueta ? "" : " empty"}`} onClick={() => irAlCampo("fTagIn")}>
              <small>Etiqueta</small>
              <b>
                {etiquetaDelDato?.icon ? <MarcaEtiqueta color={etiquetaDelDato.color} icono={etiquetaDelDato.icon} /> : null}
                {nombreEtiqueta || "Ninguna"}
              </b>
            </button>
            <button type="button" className="fact" disabled={recibida} onClick={() => irAlCampo("fTo")}>
              <small>{quien[0]}</small>
              <b>{quien[1]}</b>
            </button>
          </div>
        )}

        {urgePor ? (
          <p className="urge-note">
            <IconoCampana />
            <span>{urgePor} te dio un toque: esto urge.</span>
          </p>
        ) : null}

        {conEstatus && ficha ? (
          <div className="cur">
            <span className="f-label">Estatus</span>
            <p>{ficha.statusText}</p>
            {ficha.statusAt ? <small>{momento(ficha.statusAt, zona, hoy)}</small> : null}
          </div>
        ) : null}
        <div className="field" hidden={crear}>
          <label htmlFor="fNote">{conEstatus ? "Actualizar estatus" : "Estatus"}</label>
          <input
            type="text"
            id="fNote"
            placeholder={conEstatus ? "Escribe qué cambió" : "Ej. Ya se facturó; en espera del pago"}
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

        {crear ? campoPara : null}

        <details ref={detalles} className="more">
          <summary>Más detalles</summary>
          <div className="more-body" ref={cuerpoDetalles}>
            <label className="sr-only" htmlFor="fNotes">
              Notas
            </label>
            <div className="f-notes-wrap">
              <textarea
                ref={notas}
                className="f-notes"
                id="fNotes"
                rows={3}
                placeholder="Notas"
                value={v.notes}
                onChange={(e) => cambiar("notes", e.target.value)}
              />
              {notasLargas(v.notes) ? (
                <button type="button" className="icon-sm f-notes-exp" aria-label="Ver las notas completas" title="Ver las notas completas" onClick={() => setNotasGrandes(true)}>
                  <IconoExpandir />
                </button>
              ) : null}
            </div>
            {notasGrandes ? (
              <NotasCompletas titulo={v.title} valor={v.notes} alCambiar={(t) => cambiar("notes", t)} alCerrar={() => setNotasGrandes(false)} />
            ) : null}

            <div className="grid2">
              <div className="field">
                <label htmlFor="fDue">Entrega deseada</label>
                <input
                  type="date"
                  id="fDue"
                  value={v.dueOn ?? ""}
                  onChange={(e) => cambiar("dueOn", e.target.value || null)}
                />
              </div>
              <CampoEtiqueta etiquetas={etiquetas} texto={textoEtiqueta} alEscribir={setTextoEtiqueta} alCrear={alCrearEtiqueta} />
            </div>

            <SelectorRepetir campo={repetir} alCambiar={setRepetir} ancla={v.dueOn ?? hoy} hoy={hoy} />

            {crear ? null : campoPara}

            {!crear && !conAvance ? (
              <button className="more-btn" type="button" ref={agregarAvance} onClick={ponerAvance}>
                Agregar avance (%)
              </button>
            ) : null}

            {lineas.length ? (
              <details className="hist" ref={historialPlegado}>
                <summary>Historial ({lineas.length})</summary>
                <div ref={cuerpoHistorial}>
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

            {crear ? null : (
              <button className="danger-btn" type="button" onClick={() => cerrar("eliminar")}>
                Eliminar pendiente
              </button>
            )}
          </div>
        </details>

        {!crear && v.col !== "done" && !enviando ? (
          <button className="big-btn" type="button" onClick={marcarHecho}>
            Marcar como hecho
          </button>
        ) : null}
        {ficha && ficha.col === "done" && v.col === "done" ? (
          enEspera(ficha) ? (
            <p className="ok-nota">En espera del visto bueno de {(remitente ?? aprueba ?? "").split(" ")[0] || "quien la envió"}</p>
          ) : ficha.okAt || !alPedirOk ? null : ficha.sentBy ? (
            <button className="big-btn quiet" type="button" onClick={() => alPedirOk()}>
              Pedir visto bueno
            </button>
          ) : destinatarios.length ? (
            // Lo mío no tiene remitente: elijo a quién se lo pido (docs/02 §33).
            <select className="pedir-a" aria-label="Pedir visto bueno a" value="" onChange={(e) => e.target.value && alPedirOk(e.target.value)}>
              <option value="">Pedir visto bueno a…</option>
              {destinatarios.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          ) : null
        ) : null}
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

/** Notas que ya no caben en la ficha: ahí se recorren y se ofrece verlas completas (docs/02 §31). */
export function notasLargas(notas: string): boolean {
  return notas.length > 320 || notas.split("\n").length > 7;
}

/** Las notas completas, a casi toda la pantalla; se escribe ahí mismo. */
function NotasCompletas({ titulo, valor, alCambiar, alCerrar }: { titulo: string; valor: string; alCambiar: (texto: string) => void; alCerrar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={dialogo}
      className="notas-dlg"
      aria-labelledby="notasTitulo"
      onClose={(e) => {
        e.stopPropagation();
        if (e.target === dialogo.current) alCerrar();
      }}
      onClick={(e) => {
        // Que el clic no llegue a la hoja de abajo (cerraría por «clic fuera»).
        e.stopPropagation();
        if (e.target === dialogo.current) dialogo.current?.close();
      }}
      onKeyDown={(e) => {
        // Enter es salto de línea aquí; no guarda ni cierra la ficha.
        if (e.key !== "Escape") e.stopPropagation();
      }}
    >
      <div className="notas-caja">
        <div className="notas-head">
          <div>
            <p className="chat-kicker">Notas</p>
            <h2 className="chat-title" id="notasTitulo">
              {titulo || "Sin título"}
            </h2>
          </div>
          <button className="icon-btn" type="button" aria-label="Cerrar las notas" onClick={() => dialogo.current?.close()}>
            <IconoCerrar />
          </button>
        </div>
        <label className="sr-only" htmlFor="fNotesGrande">
          Notas
        </label>
        <textarea id="fNotesGrande" autoFocus placeholder="Notas" value={valor} onChange={(e) => alCambiar(e.target.value)} />
      </div>
    </dialog>
  );
}
