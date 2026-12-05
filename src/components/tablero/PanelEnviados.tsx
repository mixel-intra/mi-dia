"use client";

// Enviados (docs/02, sección 3; docs/03, «Flujo: Enviados»): todo lo que mandé, agrupado por
// persona, con su estatus, avance y conversación. Entra desde la derecha (en teléfono, desde
// abajo). Por defecto abre en «Abiertos». Una fila que cambió de columna desde la última vez
// que lo abrí dice «Cambió». Al abrir una fila (decisión 153): primero el detalle de la ficha
// (notas, entrega, mi etiqueta); la conversación en su caja, solo si hay mensajes o si toco el
// icono de escribir; y abajo iconos que preguntan antes de actuar: dar un toque (uno por día,
// no en Hecho), retirar (mientras siga en Recibidos) y eliminar (punto 8). Además, si pedí mi visto bueno y ya la cerraron, «Ana ya lo cerró. ¿Quedó bien?» (punto 7).

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  agruparEnviados,
  aplicarPendiente,
  esperaVistoBueno,
  MAX_MOTIVO,
  motivoDeRegreso,
  estadoEnviado,
  puedoDarToque,
  resumenEnviados,
  textoEnviado,
  type Enviado,
  type FiltroEstadoEnviados,
  type PendienteEnviado,
} from "@/lib/tablero/delegar";
import { coincideEnviado } from "@/lib/tablero/configuracion";
import type { RepositorioDelegar } from "@/lib/tablero/repositorio-delegar";
import { partidaDeHoy, textosDeAvance } from "@/lib/tablero/reglas";
import { columna, type Persona } from "@/lib/tablero/tipos";
import { diaYMes, haceCuanto } from "@/lib/tiempo/tiempo";
import { HiloConversacion } from "./HiloConversacion";
import { IconoBasurero, IconoBurbuja, IconoCampana, IconoEstatus, IconoLupa, IconoPersonas, IconoQuitar, IconoRegresar } from "./iconos";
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
function PreguntaVistoBueno({ texto, alAprobar, alRegresar }: { texto: string; alAprobar: () => void; alRegresar: (motivo: string) => void }) {
  const [explicando, setExplicando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const limpio = motivoDeRegreso(motivo);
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
      className="s-ok s-why"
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

export function PanelEnviados({ persona, estadoInicial = "open", filaInicial = null, personas, yo, zona, hoy, repo, version, refrescar, alRetirar, pendiente, alEliminar, alVistoBueno, alRegresar, aviso, etiqueta, alError, alCambiar, alCerrar }: Props) {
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
  // «Esperan tu visto bueno» va plegado: un punto verde avisa que hay algo.
  const [verEsperan, setVerEsperan] = useState(false);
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
  // Lo que ya cerraron y espera mi respuesta va arriba de «Abiertos»: para mí sigue abierto.
  const porConfirmar = todos.filter((e) => esperaVistoBueno(e) && (!filtro.personas.length || filtro.personas.includes(e.para)));
  const primerNombre = (id: string) => nombre(id).split(" ")[0] ?? "";
  const conEnvios = personas.filter((p) => todos.some((e) => e.para === p.id));
  const grupos = agruparEnviados(
    todos,
    personas.map((p) => p.id),
    filtro,
    (e) => coincideEnviado(e, texto, nombre(e.para), e.tagId && etiqueta ? etiqueta(e.tagId) : ""),
  );

  return (
    <dialog
      ref={dialogo}
      className="drawer"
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
          <button className="text-btn" type="button" onClick={cerrar}>
            Listo
          </button>
        </div>
        {todos.length ? <p className="sent-sum">{resumenEnviados(todos)}</p> : null}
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
          {filtro.estado === "open" && porConfirmar.length ? (
            <section className="sent-wait" aria-label="Esperan tu visto bueno">
              <button type="button" className="sw-head" aria-expanded={verEsperan} onClick={() => setVerEsperan(!verEsperan)}>
                <i aria-hidden="true" />
                <span>
                  {porConfirmar.length === 1 ? "1 espera tu visto bueno" : `${porConfirmar.length} esperan tu visto bueno`}
                </span>
                <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 4.500l3 3 3-3" />
                </svg>
              </button>
              {(verEsperan ? porConfirmar : []).map((e) => (
                <div className="sw-row" key={e.id}>
                  <span className="s-title">{e.title}</span>
                  <PreguntaVistoBueno
                    texto={`${primerNombre(e.para)} ya lo cerró. ¿Quedó bien?`}
                    alAprobar={() => alVistoBueno(e)}
                    alRegresar={(motivo) => alRegresar(e, motivo)}
                  />
                </div>
              ))}
            </section>
          ) : null}
          {lista && !todos.length ? (
            <p className="sent-empty">Aún no envías nada. Crea un pendiente con el botón Nuevo y elige a quién va en &quot;Para&quot;.</p>
          ) : null}
          {lista && todos.length && !grupos.length ? (
            <p className="sent-empty">
              {filtro.estado === "open" && !filtro.personas.length ? "Nada abierto: todo lo que enviaste ya está hecho." : "Nada con este filtro."}
            </p>
          ) : null}
          {grupos.map((g) => (
            <div className="sent-group" key={g.persona}>
              <div className="sent-head">
                <span className="avatar" title={nombre(g.persona)}>
                  {iniciales(nombre(g.persona))}
                </span>
                <span>{nombre(g.persona)}</span>
                <span className="of">
                  {g.hechos} de {g.total} {g.total === 1 ? "hecho" : "hechos"}
                </span>
              </div>
              {g.filas.map((e) => {
                const estado = estadoEnviado(e, hoy, zona);
                const abiertaEsta = abierta === e.id;
                const cambio = cambiaron.has(e.id);
                return (
                  <div className={`sent-row${e.col === "done" ? " is-done" : ""}${cambio ? " is-new" : ""}`} key={e.id}>
                    <button
                      className="s-top"
                      type="button"
                      aria-expanded={abiertaEsta}
                      onClick={() => {
                        setPreguntando(null);
                        setAbierta(abiertaEsta ? null : e.id);
                      }}
                    >
                      <span className="s-main">
                        <span className="s-title">{e.title}</span>
                        <span className="s-meta">
                          {cambio ? <b>Cambió · </b> : null}
                          {textoEnviado(e, hoy, zona)} · {estado.nota}
                          {e.toqueActivo && e.col !== "done" && e.toqueDia ? (
                            <span className="nudged"> · Toque {haceCuanto(e.toqueDia, hoy)}</span>
                          ) : null}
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
                        <span
                          className={`cmt${e.noLeidos ? " unread" : ""}`}
                          aria-label={e.noLeidos ? `${e.noLeidos} sin leer` : `${e.mensajes} comentarios`}
                        >
                          <IconoBurbuja />
                          {e.noLeidos || e.mensajes}
                        </span>
                      ) : null}
                      <span className={`status tone-${columna(e.col).tono}${estado.rezagado ? " stale" : ""}`}>
                        <i />
                        {estado.texto}
                      </span>
                    </button>
                    {abiertaEsta ? (
                      <div className="s-thread">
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
                        {e.mensajes || e.toqueDia || escribiendo === e.id ? (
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
                        ) : (
                          <div className="s-acts">
                            {!(e.mensajes || e.toqueDia || escribiendo === e.id) ? (
                              <button
                                className="s-act"
                                type="button"
                                aria-label={`Escribirle a ${primerNombre(e.para)}`}
                                title="Escribirle"
                                onClick={() => setEscribiendo(e.id)}
                              >
                                <IconoBurbuja />
                              </button>
                            ) : null}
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
                        )}
                        {esperaVistoBueno(e) ? (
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
              })}
            </div>
          ))}
        </div>
      </div>
      {aviso}
    </dialog>
  );
}
