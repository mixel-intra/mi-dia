"use client";

// Enviados (docs/02, sección 3; docs/03, «Flujo: Enviados»): todo lo que mandé, agrupado por
// persona, con su estatus, avance y conversación. Entra desde la derecha (en teléfono, desde
// abajo). Por defecto abre en «Abiertos». Una fila que cambió de columna desde la última vez
// que lo abrí dice «Cambió». Al abrir una fila: la conversación, «Dar un toque: esto urge» (uno
// por día, no en Hecho) y, mientras siga en Recibidos, «Retirar y regresarlo a mi tablero».

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  agruparEnviados,
  buscarEnviados,
  estadoEnviado,
  puedoDarToque,
  resumenEnviados,
  textoEnviado,
  type Enviado,
  type FiltroEstadoEnviados,
} from "@/lib/tablero/delegar";
import type { RepositorioDelegar } from "@/lib/tablero/repositorio-delegar";
import { columna, type Persona } from "@/lib/tablero/tipos";
import { haceCuanto } from "@/lib/tiempo/tiempo";
import { HiloConversacion } from "./HiloConversacion";
import { IconoBasurero, IconoBurbuja, IconoBuscar, IconoCampana, IconoEstatus } from "./iconos";
import { movimientoReducido } from "./useFlip";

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
  /** Eliminar lo enviado (solo mientras siga en Recibidos del otro): se retira y se borra. */
  alEliminar: (id: string) => Promise<boolean>;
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

export function PanelEnviados({ persona, estadoInicial = "open", filaInicial = null, personas, yo, zona, hoy, repo, version, refrescar, alRetirar, alEliminar, alError, alCambiar, alCerrar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [lista, setLista] = useState<Enviado[] | null>(null);
  const [cambiaron, setCambiaron] = useState<Set<string>>(new Set());
  const [filtro, setFiltro] = useState<{ personas: string[]; estado: FiltroEstadoEnviados }>({
    personas: persona ? [persona] : [],
    estado: estadoInicial,
  });
  const [abierta, setAbierta] = useState<string | null>(filaInicial);
  const [texto, setTexto] = useState("");
  const [porEliminar, setPorEliminar] = useState<string | null>(null);
  const [eliminando, setEliminando] = useState(false);
  const [tocando, setTocando] = useState<string | null>(null);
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

  const eliminar = async (e: Enviado) => {
    if (eliminando) return;
    setEliminando(true);
    const ok = await alEliminar(e.id);
    setEliminando(false);
    setPorEliminar(null);
    if (ok) setAbierta(null);
    await leer().catch(() => undefined);
  };

  const todos = lista ?? [];
  const conEnvios = personas.filter((p) => todos.some((e) => e.para === p.id));
  const buscando = texto.trim() !== "";
  const grupos = agruparEnviados(
    buscarEnviados(todos, texto, nombre),
    personas.map((p) => p.id),
    filtro,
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
        {todos.length ? (
          <label className="f-search sent-search">
            <IconoBuscar />
            <input
              type="search"
              placeholder="Buscar en enviados"
              aria-label="Buscar en enviados"
              autoComplete="off"
              value={texto}
              onChange={(ev) => setTexto(ev.target.value)}
              onKeyDown={(ev) => {
                if (ev.key === "Escape" && texto) {
                  ev.preventDefault();
                  ev.stopPropagation();
                  setTexto("");
                }
              }}
            />
          </label>
        ) : null}
        {conEnvios.length ? (
          <div className="chips" role="group" aria-label="Filtrar por persona">
            {conEnvios.map((p) => (
              <label className="chip" key={p.id}>
                <input
                  type="checkbox"
                  checked={filtro.personas.includes(p.id)}
                  onChange={(ev) =>
                    setFiltro((f) => ({
                      ...f,
                      personas: ev.target.checked ? [...f.personas, p.id] : f.personas.filter((x) => x !== p.id),
                    }))
                  }
                />
                <span>{p.name}</span>
              </label>
            ))}
          </div>
        ) : null}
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
          {lista && !todos.length ? (
            <p className="sent-empty">Aún no envías nada. Crea un pendiente con el botón Nuevo y elige a quién va en &quot;Para&quot;.</p>
          ) : null}
          {lista && todos.length && !grupos.length ? (
            <p className="sent-empty">
              {buscando ? "Nada con esa búsqueda." : filtro.estado === "open" && !filtro.personas.length ? "Nada abierto: todo lo que enviaste ya está hecho." : "Nada con este filtro."}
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
                      onClick={() => setAbierta(abiertaEsta ? null : e.id)}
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
                          <span className="pbar" role="img" aria-label={`Avance ${e.progress}%`} style={{ "--p": `${e.progress}%` } as CSSProperties}>
                            <i>
                              <b />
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
                        {e.col !== "done" ? (
                          <button
                            className="nudge-btn"
                            type="button"
                            disabled={!puedoDarToque(e, hoy) || tocando === e.id}
                            onClick={() => void darToque(e)}
                          >
                            <IconoCampana />
                            <span>{puedoDarToque(e, hoy) ? "Dar un toque: esto urge" : "Toque enviado hoy"}</span>
                          </button>
                        ) : null}
                        {e.col === "inbox" && porEliminar !== e.id ? (
                          <div className="s-actions">
                            <button className="more-btn danger" type="button" onClick={() => void retirar(e)}>
                              Retirar y regresarlo a mi tablero
                            </button>
                            <button className="s-trash" type="button" aria-label="Eliminar" title="Eliminar" onClick={() => setPorEliminar(e.id)}>
                              <IconoBasurero />
                            </button>
                          </div>
                        ) : null}
                        {e.col === "inbox" && porEliminar === e.id ? (
                          <div className="s-confirm" role="alertdialog" aria-label="Eliminar lo enviado">
                            <p>
                              Se elimina para ti y para {nombre(e.para)}, con su conversación. No se puede deshacer.
                            </p>
                            <div className="s-actions">
                              <button className="more-btn danger" type="button" autoFocus disabled={eliminando} onClick={() => void eliminar(e)}>
                                Eliminar
                              </button>
                              <button className="more-btn" type="button" onClick={() => setPorEliminar(null)}>
                                Cancelar
                              </button>
                            </div>
                          </div>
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
    </dialog>
  );
}
