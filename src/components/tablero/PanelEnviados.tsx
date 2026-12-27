"use client";

// Enviados (docs/02, secciones 3 y 18; docs/03, «Flujo: Enviados»): todo lo que mandé, en una
// sola hoja. Entra desde la derecha (en teléfono, desde abajo) y abre en «Abiertos».
// Paquete 2, punto 6: arriba, «N de M resueltos» con su barra; «Te toca» (lo que espera mi visto
// bueno y lo que trae respuestas sin leer), plegable; y cada persona con sus tareas a la vista,
// cada tarea en su propia ficha suave con un punto que dice dónde va y una segunda línea con lo
// que importa. Una fila que cambió de columna desde la última vez que lo abrí dice «Cambió».
// Al abrir una fila (decisión 153): primero el detalle de la ficha (notas, entrega, mi
// etiqueta); la conversación en su caja, sola si ya hay mensajes; y abajo cuatro iconos que
// preguntan antes de actuar: escribir, dar un toque (uno por día, no en Hecho), retirar
// (mientras siga en Recibidos) y eliminar. «Regresarlo» pide decir qué le falta (decisión 151).

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  agruparEnviados,
  etiquetasDeEnviados,
  aplicarPendiente,
  avanceDeEnviados,
  esperaVistoBueno,
  lineaDeEnviado,
  MAX_MOTIVO,
  meToca,
  motivoDeRegreso,
  puedoDarToque,
  resumenDePersona,
  type Enviado,
  type FiltroEstadoEnviados,
  type PendienteEnviado,
} from "@/lib/tablero/delegar";
import { coincideEnviado } from "@/lib/tablero/configuracion";
import type { RepositorioDelegar } from "@/lib/tablero/repositorio-delegar";
import { partidaDeHoy, textosDeAvance } from "@/lib/tablero/reglas";
import { columna, type Ficha, type Persona } from "@/lib/tablero/tipos";
import { diaYMes, haceCuanto } from "@/lib/tiempo/tiempo";
import { HiloConversacion } from "./HiloConversacion";
import { IconoBasurero, IconoBurbuja, IconoCampana, IconoConversaciones, IconoEstatus, IconoEtiqueta, IconoLupa, IconoPalomita, IconoPersonas, IconoQuitar, IconoRegresar } from "./iconos";
import { movimientoReducido } from "./useFlip";

type TipoPregunta = "toque" | "retirar" | "eliminar";
/** Cada acción de la fila pregunta con palabras antes de hacerse (decisión 153). */
const PREGUNTAS: Record<TipoPregunta, { nombre: string; texto: (el: string) => string; si: string }> = {
  toque: { nombre: "Confirmar toque", texto: (el) => `¿Darle un toque a ${el}? Le avisa que urge.`, si: "Dar toque" },
  retirar: { nombre: "Confirmar retiro", texto: () => "¿Retirarlo y regresarlo a tu tablero?", si: "Retirar" },
  eliminar: { nombre: "Confirmar eliminación", texto: (el) => `¿Eliminarlo del tablero de ${el}?`, si: "Eliminar" },
};

/** Mientras el panel está abierto, se vuelve a leer cada tanto: lo que mueve el otro no llega por tiempo real. */
const CADA_CUANTO = 15_000;

interface Props {
  /** Persona con la que abre filtrado («Ver» después de enviar, o un aviso), o nula. */
  persona: string | null;
  /** Con qué filtro abre: «Abiertos» por defecto; un aviso de terminado abre en «Hechos». */
  estadoInicial?: FiltroEstadoEnviados;
  /** Fila que abre con la conversación a la vista (aviso de respuesta). */
  filaInicial?: string | null;
  /** «Te toca» abre desplegada (se llegó desde el home). Si no, plegada: el punto avisa. */
  teTocaAbierta?: boolean;
  /** Lo que yo cerré y espera el visto bueno de quien me lo envió (docs/02 §32). */
  enEspera?: Ficha[];
  alVerFicha?: (id: string) => void;
  /** Con chat por persona (prototipo), «Te toca» es solo lo que espera mi visto bueno. */
  soloVistoBueno?: boolean;
  personas: Persona[];
  yo: string;
  zona: string;
  hoy: string;
  repo: RepositorioDelegar;
  /** Cambia cuando llega algo en tiempo real. */
  version: number;
  /** Leer cada tanto mientras está abierto (solo con la base real). */
  refrescar: boolean;
  alRetirar: (id: string) => Promise<boolean>;
  /** Lo que se acaba de eliminar, aprobar o regresar y todavía se puede deshacer: ya se pinta así. */
  pendiente: PendienteEnviado | null;
  alEliminar: (e: Enviado) => void;
  alVistoBueno: (e: Enviado) => void;
  /** «Regresarlo» pide decir qué le falta: ese texto llega como comentario. */
  alRegresar: (e: Enviado, motivo: string) => void;
  /** El aviso inferior: va dentro del panel porque el diálogo queda encima de la página. */
  aviso?: ReactNode;
  /** El nombre de mi etiqueta, por id: el buscador también busca por ella (paquete 1, punto 13). */
  etiqueta?: (id: string) => string;
  alError: (texto: string) => void;
  /** Cambió lo leído o lo visto: el tablero actualiza el punto de novedades. */
  alCambiar: (lista: Enviado[]) => void;
  alCerrar: () => void;
}

export function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .map((w) => w.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/**
 * «¿Quedó bien?»: «Sí, quedó» lo aprueba. «Regresarlo» abre un renglón para decir qué le falta;
 * sin ese texto no se puede regresar.
 */
export function PreguntaVistoBueno({
  texto,
  alAprobar,
  alRegresar,
}: {
  /** Sin texto, van solo los dos botones bajo la fila (en «Te toca», sin tener que abrirla). */
  texto?: string;
  alAprobar: () => void;
  alRegresar: (motivo: string) => void;
}) {
  const [explicando, setExplicando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const limpio = motivoDeRegreso(motivo);
  if (!explicando && !texto) {
    return (
      <div className="sx-ok">
        <button className="ok-yes" type="button" onClick={alAprobar}>
          Sí, quedó
        </button>
        <button className="ask-no" type="button" onClick={() => setExplicando(true)}>
          Regresarlo
        </button>
      </div>
    );
  }
  if (!explicando) {
    return (
      <div className="s-ok">
        <span>{texto}</span>
        <button className="ask-no" type="button" onClick={() => setExplicando(true)}>
          Regresarlo
        </button>
        <button className="ok-yes" type="button" onClick={alAprobar}>
          Sí, quedó
        </button>
      </div>
    );
  }
  return (
    <form
      className={texto ? "s-ok s-why" : "sx-ok s-why"}
      onSubmit={(ev) => {
        ev.preventDefault();
        if (limpio) alRegresar(limpio);
      }}
    >
      <input
        type="text"
        value={motivo}
        maxLength={MAX_MOTIVO}
        placeholder="¿Qué le falta?"
        aria-label="Qué le falta"
        autoComplete="off"
        autoFocus
        onChange={(ev) => setMotivo(ev.target.value)}
        onKeyDown={(ev) => {
          if (ev.key === "Escape") {
            ev.stopPropagation();
            setExplicando(false);
          }
        }}
      />
      <button className="ask-no" type="button" onClick={() => setExplicando(false)}>
        Cancelar
      </button>
      <button className="ok-yes" type="submit" disabled={!limpio}>
        Regresar
      </button>
    </form>
  );
}

export function PanelEnviados({ persona, estadoInicial = "open", filaInicial = null, teTocaAbierta = false, enEspera = [], alVerFicha, soloVistoBueno = false, personas, yo, zona, hoy, repo, version, refrescar, alRetirar, pendiente, alEliminar, alVistoBueno, alRegresar, aviso, etiqueta, alError, alCambiar, alCerrar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [lista, setLista] = useState<Enviado[] | null>(null);
  const [cambiaron, setCambiaron] = useState<Set<string>>(new Set());
  const [filtro, setFiltro] = useState<{ personas: string[]; estado: FiltroEstadoEnviados }>({
    personas: persona ? [persona] : [],
    estado: estadoInicial,
  });
  const [texto, setTexto] = useState("");
  // Las personas se eligen en una lista que sale del icono; al elegir (o picar fuera) se recoge.
  const [eligiendoPersonas, setEligiendoPersonas] = useState(false);
  const cajaPersonas = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!eligiendoPersonas) return;
    const alPicar = (ev: PointerEvent) => {
      if (ev.target instanceof Node && cajaPersonas.current?.contains(ev.target)) return;
      setEligiendoPersonas(false);
    };
    document.addEventListener("pointerdown", alPicar, true);
    return () => document.removeEventListener("pointerdown", alPicar, true);
  }, [eligiendoPersonas]);
  // Mi etiqueta: otro filtro, con la misma mecánica (decisión 186). Solo sale si algo enviado la lleva.
  const [filtroEtiqueta, setFiltroEtiqueta] = useState<string | null>(null);
  const [eligiendoEtiqueta, setEligiendoEtiqueta] = useState(false);
  const cajaEtiqueta = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!eligiendoEtiqueta) return;
    const alPicar = (ev: PointerEvent) => {
      if (ev.target instanceof Node && cajaEtiqueta.current?.contains(ev.target)) return;
      setEligiendoEtiqueta(false);
    };
    document.addEventListener("pointerdown", alPicar, true);
    return () => document.removeEventListener("pointerdown", alPicar, true);
  }, [eligiendoEtiqueta]);
  // «Te toca» va plegada: el punto verde avisa que hay algo. Abre desplegada si se llegó por
  // algo suyo: desde el home, un aviso de terminado o una respuesta.
  // Se abre desplegada cuando se llega buscando algo: desde la bienvenida, un aviso o una persona.
  // «En espera» se pliega igual que «Te toca»; abre desplegada porque es corta.
  const [verEspera, setVerEspera] = useState(true);
  const [verTeToca, setVerTeToca] = useState(soloVistoBueno || teTocaAbierta || filaInicial !== null || estadoInicial === "done" || persona !== null);
  // La fila que se abrió estando en «Te toca» se queda ahí mientras siga abierta, aunque al
  // leerla o responderla ya no me toque: no brinca a media lectura.
  const [fijaEnTurno, setFijaEnTurno] = useState<string | null>(null);
  /** Las personas plegadas: todas salen desplegadas. */
  const [plegadas, setPlegadas] = useState<ReadonlySet<string>>(new Set());
  const [abierta, setAbierta] = useState<string | null>(filaInicial);
  const [tocando, setTocando] = useState<string | null>(null);
  /** La fila que está preguntando «¿Eliminarlo del tablero de Ana?». */
  const [preguntando, setPreguntando] = useState<{ id: string; tipo: TipoPregunta } | null>(null);
  /** La fila sin mensajes donde toqué el icono de escribir. */
  const [escribiendo, setEscribiendo] = useState<string | null>(null);
  const botonSi = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (preguntando) botonSi.current?.focus();
  }, [preguntando]);
  const [versionHilo, setVersionHilo] = useState(0);
  const alCambiarRef = useRef(alCambiar);
  useEffect(() => {
    alCambiarRef.current = alCambiar;
  });

  const nombres = useMemo(() => new Map(personas.map((p) => [p.id, p.name])), [personas]);
  const nombre = useCallback((id: string) => nombres.get(id) ?? "", [nombres]);

  const leer = useCallback(async () => {
    const nueva = await repo.enviados();
    setLista(nueva);
    alCambiarRef.current(nueva);
    return nueva;
  }, [repo]);

  // Al abrir: lo que cambió desde la última vez se marca «Cambió», y desde ahora queda visto.
  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
    let vigente = true;
    repo
      .enviados()
      .then(async (primera) => {
        if (!vigente) return;
        setCambiaron(new Set(primera.filter((e) => e.vistoCol !== null && e.vistoCol !== e.col).map((e) => e.id)));
        const vistos = primera.map((e) => ({ id: e.id, col: e.col }));
        const ya = primera.map((e) => ({ ...e, vistoCol: e.col }));
        setLista(ya);
        alCambiarRef.current(ya);
        await repo.marcarVistos(vistos);
        if (vigente) alCambiarRef.current(ya);
      })
      .catch(() => vigente && alError("No se pudo cargar lo que enviaste. Revisa tu conexión."));
    return () => {
      vigente = false;
    };
  }, [repo, alError]);

  // Lo que llega en tiempo real (mensajes, toques) y, con la base real, cada tanto.
  useEffect(() => {
    if (version === 0) return;
    let vigente = true;
    repo
      .enviados()
      .then((nueva) => {
        if (!vigente) return;
        setLista(nueva);
        alCambiarRef.current(nueva);
      })
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [version, repo]);
  useEffect(() => {
    if (!refrescar) return;
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") leer().catch(() => undefined);
    }, CADA_CUANTO);
    return () => clearInterval(t);
  }, [refrescar, leer]);

  const cerrar = () => {
    const d = dialogo.current;
    if (!d) return;
    if (movimientoReducido() || window.innerWidth < 760) {
      d.close();
      return;
    }
    d.classList.add("closing");
    setTimeout(() => {
      d.classList.remove("closing");
      if (d.open) d.close();
    }, 190);
  };

  const darToque = async (e: Enviado) => {
    if (!puedoDarToque(e, hoy) || tocando) return;
    setTocando(e.id);
    try {
      await repo.toque(e.id);
      await leer();
      setVersionHilo((v) => v + 1);
    } catch {
      alError("No se pudo dar el toque. Revisa tu conexión.");
    } finally {
      setTocando(null);
    }
  };

  const retirar = async (e: Enviado) => {
    const ok = await alRetirar(e.id);
    if (ok) {
      setAbierta(null);
      await leer().catch(() => undefined);
    }
  };

  const todos = useMemo(() => aplicarPendiente(lista ?? [], pendiente, hoy, new Date().toISOString()), [lista, pendiente, hoy]);
  const primerNombre = (id: string) => nombre(id).split(" ")[0] ?? "";
  const conEnvios = personas.filter((p) => todos.some((e) => e.para === p.id));
  const misEtiquetas = etiquetasDeEnviados(todos, etiqueta);
  const etiquetaActiva = misEtiquetas.find((t) => t.id === filtroEtiqueta) ?? null;
  const pasa = (e: Enviado) =>
    (!etiquetaActiva || e.tagId === etiquetaActiva.id) && coincideEnviado(e, texto, nombre(e.para), e.tagId && etiqueta ? etiqueta(e.tagId) : "");
  // «Te toca» va arriba con cualquier filtro de avance (para mí sigue abierto) y no se repite abajo.
  const laAbierta = abierta ? todos.find((e) => e.id === abierta) : undefined;
  const toca = soloVistoBueno ? esperaVistoBueno : meToca;
  const fija = laAbierta && (fijaEnTurno === laAbierta.id || toca(laAbierta)) ? laAbierta.id : null;
  if (fija !== fijaEnTurno && (lista || !abierta)) setFijaEnTurno(fija);
  const teToca = todos.filter((e) => (toca(e) || e.id === fija) && (!filtro.personas.length || filtro.personas.includes(e.para)) && pasa(e));
  const enTeToca = new Set(teToca.map((e) => e.id));
  const grupos = agruparEnviados(
    todos,
    personas.map((p) => p.id),
    filtro,
    (e) => !enTeToca.has(e.id) && pasa(e),
  );
  const avance = avanceDeEnviados(todos);

  /** Una tarea: su ficha suave. En «Te toca» lleva el nombre de la persona antes del dato. */
  const fila = (e: Enviado, turno: boolean) => {
    const linea = lineaDeEnviado(e, hoy, zona);
    const abiertaEsta = abierta === e.id;
    const cambio = cambiaron.has(e.id);
    const conChat = Boolean(e.mensajes || e.toqueDia || escribiendo === e.id);
    const porAprobar = esperaVistoBueno(e);
    return (
      <div
        className={`sent-row sx-row${e.col === "done" ? " is-done" : ""}${cambio ? " is-new" : ""}${abiertaEsta ? " is-open" : ""}`}
        key={e.id}
        // Cuántos iconos lleva arriba a la derecha, para que el título les deje su lugar.
        style={{ "--iconos": e.pedida ? 0 : 1 + (e.mensajes || e.toqueDia ? 0 : 1) + (e.col !== "done" ? 1 : 0) + (e.col === "inbox" ? 1 : 0) } as CSSProperties}
      >
        <button
          className="s-top"
          type="button"
          aria-expanded={abiertaEsta}
          onClick={() => {
            setPreguntando(null);
            setAbierta(abiertaEsta ? null : e.id);
          }}
        >
          <i className={`sx-dot tone-${columna(e.col).tono}${e.col === "inbox" ? " hollow" : ""}`} aria-hidden="true" />
          <span className="s-main">
            <span className="s-title">{e.title}</span>
            <span className="s-meta">
              {turno ? <b className="who">{primerNombre(e.para)} · </b> : null}
              {turno && !porAprobar && e.noLeidos ? "Te escribió · " : null}
              {cambio && !turno ? <b>Cambió · </b> : null}
              {linea.texto}
              {e.toqueActivo && e.col !== "done" && e.toqueDia ? <span className="nudged"> · Toque {haceCuanto(e.toqueDia, hoy)}</span> : null}
            </span>
            {e.statusText ? (
              <span className="s-note">
                <IconoEstatus />
                <span>{e.statusText}</span>
              </span>
            ) : null}
            {e.progress !== null && e.col !== "done" ? (
              <span
                className="pbar"
                role="img"
                aria-label={textosDeAvance(e.progress, partidaDeHoy(e, hoy)).nombre}
                title={textosDeAvance(e.progress, partidaDeHoy(e, hoy)).pista}
                style={{ "--p": `${e.progress}%` } as CSSProperties}
              >
                <i>
                  <b />
                  {partidaDeHoy(e, hoy) !== null ? <u style={{ left: `${partidaDeHoy(e, hoy)}%` }} /> : null}
                </i>
                <span>{e.progress}%</span>
              </span>
            ) : null}
          </span>
          {e.mensajes ? (
            <span className={`cmt${e.noLeidos ? " unread" : ""}`} aria-label={e.noLeidos ? `${e.noLeidos} sin leer` : `${e.mensajes} comentarios`}>
              <IconoBurbuja />
              {e.noLeidos || e.mensajes}
            </span>
          ) : null}
        </button>
        {abiertaEsta && preguntando?.id !== e.id && !e.pedida ? (
          <div className="s-acts sx-acts">
            {/* Con mensajes o un toque la conversación ya está a la vista; sin ellos, este icono la abre y la cierra. */}
            {e.mensajes || e.toqueDia ? null : (
              <button
                className={`s-act${conChat ? " is-on" : ""}`}
                type="button"
                aria-pressed={conChat}
                aria-label={`Escribirle a ${primerNombre(e.para)}`}
                title="Escribirle"
                onClick={() => setEscribiendo(escribiendo === e.id ? null : e.id)}
              >
                <IconoConversaciones />
              </button>
            )}
            {e.col !== "done" ? (
              <button
                className="s-act s-urge"
                type="button"
                disabled={!puedoDarToque(e, hoy) || tocando === e.id}
                aria-label={puedoDarToque(e, hoy) ? "Dar un toque: esto urge" : "Toque enviado hoy"}
                title={puedoDarToque(e, hoy) ? "Dar un toque: esto urge" : "Toque enviado hoy"}
                onClick={() => setPreguntando({ id: e.id, tipo: "toque" })}
              >
                <IconoCampana />
              </button>
            ) : null}
            {e.col === "inbox" ? (
              <button
                className="s-act"
                type="button"
                aria-label="Retirar y regresarlo a mi tablero"
                title="Retirar y regresarlo a mi tablero"
                onClick={() => setPreguntando({ id: e.id, tipo: "retirar" })}
              >
                <IconoRegresar />
              </button>
            ) : null}
            <button
              className="s-act s-trash"
              type="button"
              aria-label="Eliminar este pendiente"
              title="Eliminar"
              onClick={() => setPreguntando({ id: e.id, tipo: "eliminar" })}
            >
              <IconoBasurero />
            </button>
          </div>
        ) : null}
        {porAprobar && !abiertaEsta ? <PreguntaVistoBueno alAprobar={() => alVistoBueno(e)} alRegresar={(motivo) => alRegresar(e, motivo)} /> : null}
        {abiertaEsta ? (
          <div className="s-thread sx-thread">
            {e.notes || e.dueOn || (e.tagId && etiqueta?.(e.tagId)) ? (
              <div className="s-info">
                {e.notes ? <p>{e.notes}</p> : null}
                {e.dueOn || (e.tagId && etiqueta?.(e.tagId)) ? (
                  <span className="s-facts">
                    {e.dueOn ? <span>Entrega {diaYMes(e.dueOn)}</span> : null}
                    {e.tagId && etiqueta?.(e.tagId) ? <span>{etiqueta(e.tagId)}</span> : null}
                  </span>
                ) : null}
              </div>
            ) : null}
            {conChat && !e.pedida ? (
              <div className="s-chat">
                <HiloConversacion
                  fichaId={e.id}
                  titulo={e.title}
                  otro={e.para}
                  yo={yo}
                  nombre={nombre}
                  zona={zona}
                  hoy={hoy}
                  repo={repo}
                  version={version + versionHilo}
                  alCambiar={() => leer().catch(() => undefined)}
                  alError={alError}
                />
              </div>
            ) : null}
            {preguntando?.id === e.id ? (
              <div className="s-ask" role="alertdialog" aria-label={PREGUNTAS[preguntando.tipo].nombre}>
                <span>{PREGUNTAS[preguntando.tipo].texto(primerNombre(e.para))}</span>
                <button className="ask-no" type="button" onClick={() => setPreguntando(null)}>
                  Cancelar
                </button>
                <button
                  ref={botonSi}
                  className={preguntando.tipo === "retirar" ? "ask-go" : "ask-yes"}
                  type="button"
                  onClick={() => {
                    const tipo = preguntando.tipo;
                    setPreguntando(null);
                    if (tipo === "toque") void darToque(e);
                    else if (tipo === "retirar") void retirar(e);
                    else {
                      setAbierta(null);
                      alEliminar(e);
                    }
                  }}
                >
                  {PREGUNTAS[preguntando.tipo].si}
                </button>
              </div>
            ) : null}
            {porAprobar ? (
              <PreguntaVistoBueno
                texto={`${primerNombre(e.para)} ya lo cerró. ¿Quedó bien?`}
                alAprobar={() => alVistoBueno(e)}
                alRegresar={(motivo) => alRegresar(e, motivo)}
              />
            ) : null}
          </div>
        ) : null}
      </div>
    );
  };

  const flecha = (
    <span className="sx-chev" aria-hidden="true">
      <svg width="12" height="12" viewBox="0 0 12 12">
        <path d="M4.4 2.6L7.8 6 4.4 9.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );

  return (
    <dialog
      ref={dialogo}
      className={`drawer${soloVistoBueno ? " claro" : ""}`}
      aria-labelledby="sentTitle"
      onCancel={(ev) => {
        // React pasa hacia arriba el Esc y el «close» de la conversación completa: solo los míos.
        if (ev.target !== dialogo.current) return;
        ev.preventDefault();
        cerrar();
      }}
      onClose={(ev) => {
        if (ev.target === dialogo.current) alCerrar();
      }}
      onClick={(ev) => {
        if (ev.target === dialogo.current) cerrar();
      }}
    >
      <div className="sheet">
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-head">
          <h2 className="fs-title" id="sentTitle">
            Enviados
          </h2>
          <button className="text-btn ok-btn" type="button" aria-label="Listo" title="Listo" onClick={cerrar}>
            <IconoPalomita />
          </button>
        </div>
        {todos.length ? (
          <p className="sent-sum">
            <span>{avance.texto}</span>
            <span className="sx-bar" aria-hidden="true">
              <i style={{ width: `${Math.round(avance.fraccion * 100)}%` }} />
            </span>
          </p>
        ) : null}
        <div className="sent-tools">
          <label className="f-search glass sent-search">
            <IconoLupa />
            <input
              type="search"
              value={texto}
              placeholder="Buscar en enviados"
              aria-label="Buscar en lo que enviaste"
              autoComplete="off"
              onChange={(ev) => setTexto(ev.target.value)}
            />
          </label>
          {conEnvios.length ? (
            <div
              className="sent-who-wrap"
              ref={cajaPersonas}
              onKeyDown={(ev) => {
                if (ev.key !== "Escape" || !eligiendoPersonas) return;
                ev.preventDefault();
                ev.stopPropagation();
                setEligiendoPersonas(false);
              }}
            >
              {filtro.personas.length ? (
                <span className="glass sent-who-on">
                  <button type="button" className="who-name" aria-haspopup="menu" aria-expanded={eligiendoPersonas} title="Cambiar de persona" onClick={() => setEligiendoPersonas(!eligiendoPersonas)}>
                    {filtro.personas.length === 1 ? primerNombre(filtro.personas[0]) : `${filtro.personas.length} personas`}
                  </button>
                  <button
                    type="button"
                    className="who-x"
                    aria-label="Quitar el filtro de persona"
                    title="Ver a todos"
                    onClick={() => {
                      setFiltro((f) => ({ ...f, personas: [] }));
                      setEligiendoPersonas(false);
                    }}
                  >
                    <IconoQuitar />
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="glass sent-who"
                  aria-haspopup="menu"
                  aria-expanded={eligiendoPersonas}
                  aria-label="Elegir de quién ver"
                  title="De quién ver"
                  onClick={() => setEligiendoPersonas(!eligiendoPersonas)}
                >
                  <IconoPersonas />
                </button>
              )}
              {eligiendoPersonas ? (
                <div className="glass who-menu" role="menu" aria-label="De quién ver">
                  {conEnvios.map((p) => (
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={filtro.personas.includes(p.id)}
                      key={p.id}
                      onClick={() => {
                        setFiltro((f) => ({ ...f, personas: [p.id] }));
                        setEligiendoPersonas(false);
                      }}
                    >
                      <span className="avatar" aria-hidden="true">
                        {iniciales(p.name)}
                      </span>
                      <span>{p.name}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
          {misEtiquetas.length ? (
            <div
              className="sent-who-wrap"
              ref={cajaEtiqueta}
              onKeyDown={(ev) => {
                if (ev.key !== "Escape" || !eligiendoEtiqueta) return;
                ev.preventDefault();
                ev.stopPropagation();
                setEligiendoEtiqueta(false);
              }}
            >
              {etiquetaActiva ? (
                <span className="glass sent-who-on">
                  <button type="button" className="who-name" aria-haspopup="menu" aria-expanded={eligiendoEtiqueta} title="Cambiar de etiqueta" onClick={() => setEligiendoEtiqueta(!eligiendoEtiqueta)}>
                    {etiquetaActiva.nombre}
                  </button>
                  <button
                    type="button"
                    className="who-x"
                    aria-label="Quitar el filtro de etiqueta"
                    title="Ver todas"
                    onClick={() => {
                      setFiltroEtiqueta(null);
                      setEligiendoEtiqueta(false);
                    }}
                  >
                    <IconoQuitar />
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="glass sent-who"
                  aria-haspopup="menu"
                  aria-expanded={eligiendoEtiqueta}
                  aria-label="Filtrar por mi etiqueta"
                  title="Mi etiqueta"
                  onClick={() => setEligiendoEtiqueta(!eligiendoEtiqueta)}
                >
                  <IconoEtiqueta />
                </button>
              )}
              {eligiendoEtiqueta ? (
                <div className="glass who-menu" role="menu" aria-label="Mi etiqueta">
                  {misEtiquetas.map((t) => (
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={t.id === etiquetaActiva?.id}
                      key={t.id}
                      onClick={() => {
                        setFiltroEtiqueta(t.id);
                        setEligiendoEtiqueta(false);
                      }}
                    >
                      <span>{t.nombre}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
        {todos.length ? (
          <div className="seg" role="group" aria-label="Filtrar por avance">
            {(
              [
                ["open", "Abiertos"],
                ["done", "Hechos"],
                ["all", "Todos"],
              ] as const
            ).map(([valor, texto]) => (
              <label key={valor}>
                <input
                  type="radio"
                  name="sentStatus"
                  value={valor}
                  checked={filtro.estado === valor}
                  onChange={() => setFiltro((f) => ({ ...f, estado: valor }))}
                />
                <span>{texto}</span>
              </label>
            ))}
          </div>
        ) : null}

        <div className="sent-body">
          {teToca.length ? (
            <section className={`sx-sec sx-turn${verTeToca ? " is-open" : ""}`} aria-label={soloVistoBueno ? "Falta tu visto bueno" : "Te toca"}>
              <button type="button" className="sx-turn-h" aria-expanded={verTeToca} onClick={() => setVerTeToca(!verTeToca)}>
                <i className="live" aria-hidden="true" />
                <span>{soloVistoBueno ? "Falta tu visto bueno" : "Te toca"}</span>
                <span className="n">{teToca.length}</span>
                {flecha}
              </button>
              {verTeToca ? teToca.map((e) => fila(e, true)) : null}
            </section>
          ) : null}
          {enEspera.length ? (
            <section className={`sx-sec sx-turn sx-wait${verEspera ? " is-open" : ""}`} aria-label={soloVistoBueno ? "Esperas su visto bueno" : "En espera"}>
              <button type="button" className="sx-turn-h" aria-expanded={verEspera} onClick={() => setVerEspera(!verEspera)}>
                <i className="dot-wait" aria-hidden="true" />
                <span>{soloVistoBueno ? "Esperas su visto bueno" : "En espera"}</span>
                <span className="n">{enEspera.length}</span>
                {flecha}
              </button>
              {(verEspera ? enEspera : []).map((f) => (
                <div className="sent-row sx-row" key={f.id}>
                  <button className="s-top" type="button" onClick={() => alVerFicha?.(f.id)}>
                    <span className="s-main">
                      <span className="s-title">{f.title}</span>
                      <span className="s-meta">
                        <b className="who">{primerNombre(f.sentBy ?? "") || "Alguien"} · </b>
                        Ya lo cerraste: falta su visto bueno
                      </span>
                    </span>
                  </button>
                </div>
              ))}
            </section>
          ) : null}
          {grupos.length && (teToca.length || enEspera.length) ? (
            <p className="sx-h sx-h-solo">
              <span>Por persona</span>
            </p>
          ) : null}
          {lista && !todos.length ? (
            <p className="sent-empty">Aún no envías nada. Crea un pendiente con el botón Nuevo y elige a quién va en &quot;Para&quot;.</p>
          ) : null}
          {lista && todos.length && !grupos.length && !teToca.length ? (
            <p className="sent-empty">
              {filtro.estado === "open" && !filtro.personas.length && !texto.trim() ? "Nada abierto: todo lo que enviaste ya está hecho." : "Nada con este filtro."}
            </p>
          ) : null}
          {grupos.map((g) => {
            const desplegada = !plegadas.has(g.persona);
            const resumen = resumenDePersona(g.filas, hoy, zona);
            return (
              <section className={`sx-sec sx-grp${desplegada ? " is-open" : ""}`} key={g.persona} aria-label={nombre(g.persona)}>
                <button
                  type="button"
                  className="sx-person"
                  aria-expanded={desplegada}
                  onClick={() =>
                    setPlegadas((antes) => {
                      const nuevas = new Set(antes);
                      if (!nuevas.delete(g.persona)) nuevas.add(g.persona);
                      return nuevas;
                    })
                  }
                >
                  <span className="avatar" aria-hidden="true">
                    {iniciales(nombre(g.persona))}
                  </span>
                  <span className="sx-who">
                    <b>{nombre(g.persona)}</b>
                    <small>{resumen.texto}</small>
                  </span>
                  <span className="sx-of">
                    {g.hechos} de {g.total}
                  </span>
                  {flecha}
                </button>
                {desplegada ? g.filas.map((e) => fila(e, false)) : null}
              </section>
            );
          })}
        </div>
      </div>
      {aviso}
    </dialog>
  );
}
