"use client";

// Chat por persona (prototipo, solo /prueba; docs/10). El botón abre a las personas y, con cada
// una, dos cosas: arriba sus tareas, como carpetas, y abajo la plática suelta. Abrir una carpeta
// entra a la plática de esa tarea; la flecha regresa. Así nunca se mezclan dos temas y no hay que
// decir de qué se habla: es de lo que está abierto. Lo que espera mi visto bueno se responde ahí.
// En teléfono: personas, luego persona, luego tarea.

import { Fragment, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import { carpetasDe, chatsPorPersona, comoVa, lineaDeCarpeta, lineaDeChat, sinLeer, type Carpeta, type Renglon, type Tarea } from "@/lib/tablero/chats";
import type { NotaDeVoz } from "@/lib/tablero/delegar";
import { momento } from "@/lib/tablero/fechas";
import type { RepositorioDelegarEnMemoria } from "@/lib/tablero/repositorio-delegar";
import type { Persona } from "@/lib/tablero/tipos";
import { Responder } from "./HiloConversacion";
import { IconoConversaciones, IconoVolver } from "./iconos";
import { ReproductorDeVoz } from "./NotaDeVoz";
import { iniciales, PreguntaVistoBueno } from "./PanelEnviados";

export interface ControlChat {
  /** Abre el chat en una persona o, con `tarea`, en su carpeta (desde un aviso). */
  abrir: (persona: string, tarea?: string) => void;
}

interface Props {
  control?: Ref<ControlChat>;
  /** Lo que hay entre cada quien y yo: sus carpetas. */
  tareas: Tarea[];
  personas: Persona[];
  yo: string;
  zona: string;
  hoy: string;
  repo: RepositorioDelegarEnMemoria;
  /** Cambia cuando cambia algo de lo enviado, lo recibido o sus mensajes: se vuelve a leer. */
  senal: unknown;
  alCambiar: () => void;
  alVerTarea: (tarea: Tarea) => void;
  alAprobar: (tarea: Tarea) => void;
  alRegresar: (tarea: Tarea, motivo: string) => void;
  /** «Todo lo que envié»: el panel completo, con búsqueda y lo terminado. */
  alVerEnviados: () => void;
  alError: (texto: string) => void;
}

const primerNombre = (n: string) => n.split(" ")[0] ?? n;
const esTelefono = () => window.matchMedia("(max-width: 759px), (max-height: 500px)").matches;

export function ChatPorPersona({ control, tareas, personas, yo, zona, hoy, repo, senal, alCambiar, alVerTarea, alAprobar, alRegresar, alVerEnviados, alError }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [con, setCon] = useState<string | null>(null);
  const [dentro, setDentro] = useState<string | null>(null);
  /** Desde qué mensaje era nuevo al abrir la plática: ahí va la línea «Nuevos». */
  const [nuevoDesde, setNuevoDesde] = useState<string | null>(null);
  const [datos, setDatos] = useState<Renglon[]>([]);
  const boton = useRef<HTMLButtonElement>(null);
  const caja = useRef<HTMLDivElement>(null);

  const leer = useCallback(async () => {
    try {
      setDatos(await repo.chats());
    } catch {
      // sin conexión: se queda lo que había
    }
  }, [repo]);
  useEffect(() => {
    let vigente = true;
    repo
      .chats()
      .then((d) => vigente && setDatos(d))
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [repo, senal]);

  const chats = useMemo(() => chatsPorPersona(datos, personas.map((p) => p.id), yo), [datos, personas, yo]);
  const total = chats.reduce((n, c) => n + c.sinLeer, 0);
  const actual = chats.find((c) => c.persona === con) ?? null;
  const nombre = (id: string) => personas.find((p) => p.id === id)?.name ?? "Alguien";

  /** Abre la plática suelta con alguien o, con `tarea`, la de esa carpeta. Lo que se abre queda leído. */
  const abrirCon = (persona: string, tarea: string | null = null) => {
    setAbierto(true);
    setCon(persona);
    setDentro(tarea);
    const nuevo = chats.find((c) => c.persona === persona)?.renglones.find((r) => (r.ficha?.id ?? null) === tarea && sinLeer(r, yo));
    setNuevoDesde(nuevo?.id ?? null);
    if (!nuevo) return;
    (tarea ? repo.leer(tarea) : repo.leerSueltos(persona))
      .then(() => {
        void leer();
        alCambiar();
      })
      .catch(() => undefined);
  };
  useImperativeHandle(control, () => ({ abrir: abrirCon }));
  const cerrar = () => {
    setAbierto(false);
    setCon(null);
  };
  const alternar = () => {
    if (abierto) return cerrar();
    setAbierto(true);
    setDentro(null);
    // En escritorio caben las dos partes: abre con la plática más reciente.
    if (!esTelefono() && chats[0]) abrirCon(chats[0].persona);
  };

  useEffect(() => {
    if (!abierto) return;
    const alTocarFuera = (e: PointerEvent) => {
      const en = e.target as Element;
      if (caja.current?.contains(en) || en.closest?.("dialog, .toast")) return;
      setAbierto(false);
      setCon(null);
    };
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      e.stopPropagation();
      setAbierto(false);
      setCon(null);
      boton.current?.focus();
    };
    document.addEventListener("pointerdown", alTocarFuera);
    document.addEventListener("keydown", alTeclear, true);
    return () => {
      document.removeEventListener("pointerdown", alTocarFuera);
      document.removeEventListener("keydown", alTeclear, true);
    };
  }, [abierto]);

  return (
    <div className="campana-wrap chats-wrap" ref={caja}>
      <button
        ref={boton}
        className="icon-btn glass btn-chats"
        type="button"
        aria-label={`Chat${total ? `: ${total} sin leer` : ""}`}
        aria-haspopup="true"
        aria-expanded={abierto}
        onClick={alternar}
      >
        <IconoConversaciones />
        {total ? <span className="n">{total}</span> : null}
      </button>
      {abierto ? (
        <div className={`cp${actual ? " con" : ""}`} role="region" aria-label="Chat">
          <nav className="cp-gente" aria-label="Personas">
            {chats.map((c) => (
              <button key={c.persona} type="button" className="cp-p" aria-current={c.persona === con ? "true" : undefined} onClick={() => abrirCon(c.persona)}>
                <span className="avatar" aria-hidden="true">
                  {iniciales(nombre(c.persona))}
                </span>
                <span className="cp-t">
                  <b>{primerNombre(nombre(c.persona))}</b>
                  {tareas.some((t) => t.persona === c.persona && t.falta === "mio") ? (
                    <span className="pide">Falta tu visto bueno</span>
                  ) : c.ultimo ? (
                    <span>{lineaDeChat(c.ultimo, yo)}</span>
                  ) : null}
                </span>
                {c.sinLeer ? (
                  <span className="cp-n" aria-label={`${c.sinLeer} sin leer`}>
                    {c.sinLeer}
                  </span>
                ) : null}
              </button>
            ))}
            <button
              type="button"
              className="cp-todo"
              onClick={() => {
                cerrar();
                alVerEnviados();
              }}
            >
              Todo lo que envié
            </button>
          </nav>
          {actual ? (
            <Platica
              key={`${actual.persona}-${dentro ?? ""}`}
              persona={actual.persona}
              nombre={nombre(actual.persona)}
              renglones={actual.renglones.filter((r) => (r.ficha?.id ?? null) === dentro)}
              tarea={tareas.find((t) => t.id === dentro) ?? null}
              carpetas={dentro ? null : carpetasDe(tareas, actual.renglones, actual.persona, yo)}
              nuevoDesde={nuevoDesde}
              yo={yo}
              zona={zona}
              hoy={hoy}
              repo={repo}
              alAbrirCarpeta={(id) => abrirCon(actual.persona, id)}
              alVolver={() => (dentro ? abrirCon(actual.persona) : setCon(null))}
              alEscribir={() => {
                void leer();
                alCambiar();
              }}
              alVerTarea={(t) => {
                cerrar();
                alVerTarea(t);
              }}
              alAprobar={alAprobar}
              alRegresar={alRegresar}
              alError={alError}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Cuántas carpetas se ven de entrada: con más, la plática quedaría sin lugar. */
const CARPETAS_A_LA_VISTA = 3;

function Platica({
  persona,
  nombre,
  renglones,
  tarea,
  carpetas,
  nuevoDesde,
  yo,
  zona,
  hoy,
  repo,
  alAbrirCarpeta,
  alVolver,
  alEscribir,
  alVerTarea,
  alAprobar,
  alRegresar,
  alError,
}: {
  persona: string;
  nombre: string;
  renglones: Renglon[];
  /** La carpeta abierta; nula en la plática suelta. */
  tarea: Tarea | null;
  /** Las carpetas de esta persona; nulo si ya estoy dentro de una. */
  carpetas: { vivas: Carpeta[]; otras: Carpeta[] } | null;
  nuevoDesde: string | null;
  yo: string;
  zona: string;
  hoy: string;
  repo: RepositorioDelegarEnMemoria;
  alAbrirCarpeta: (id: string) => void;
  alVolver: () => void;
  alEscribir: () => void;
  alVerTarea: (t: Tarea) => void;
  alAprobar: (t: Tarea) => void;
  alRegresar: (t: Tarea, motivo: string) => void;
  alError: (texto: string) => void;
}) {
  const [todas, setTodas] = useState(false);
  const corto = primerNombre(nombre);
  const hilo = useRef<HTMLDivElement>(null);
  const cuantos = renglones.length;
  useEffect(() => {
    const c = hilo.current;
    if (c) c.scrollTop = c.scrollHeight;
  }, [cuantos, todas]);

  const audios = useRef(new Map<string, string>());
  useEffect(() => {
    const mapa = audios.current;
    return () => mapa.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  const audioDe = async (id: string) => {
    const ya = audios.current.get(id);
    if (ya) return ya;
    const { mime, audio } = await repo.audioDeVoz(id);
    const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(audio), (c) => c.charCodeAt(0))], { type: mime }));
    audios.current.set(id, url);
    return url;
  };

  const mandar = async (que: { texto: string } | { nota: NotaDeVoz }) => {
    try {
      await repo.escribir(persona, que, tarea?.id ?? null);
      alEscribir();
      return true;
    } catch {
      alError("No se pudo mandar el mensaje. Revisa tu conexión.");
      return false;
    }
  };

  const ultimo = renglones.filter((r) => r.tipo === "mensaje").at(-1);
  const lista = carpetas ? [...carpetas.vivas, ...carpetas.otras] : [];
  const aLaVista = todas || lista.length <= CARPETAS_A_LA_VISTA + 1 ? lista : lista.slice(0, CARPETAS_A_LA_VISTA);
  return (
    <section className={`cp-platica${tarea ? " en-tarea" : ""}`} aria-label={tarea ? `Chat con ${nombre} sobre ${tarea.titulo}` : `Chat con ${nombre}`}>
      <header>
        <button type="button" className="cp-volver" aria-label={tarea ? `Volver al chat con ${corto}` : "Volver a las personas"} onClick={alVolver}>
          <IconoVolver />
        </button>
        {tarea ? (
          <>
            <div className="cp-de">
              <h2>{tarea.titulo}</h2>
              <p>{comoVa(tarea, corto)}</p>
            </div>
            <button type="button" className="cp-ver" onClick={() => alVerTarea(tarea)}>
              Ver tarea
            </button>
          </>
        ) : (
          <h2>{nombre}</h2>
        )}
      </header>
      {lista.length ? (
        <div className={`cp-carpetas${todas ? " todas" : ""}`} role="group" aria-label={`Tareas con ${corto}`}>
          {aLaVista.map((c) => (
            <button key={c.tarea.id} type="button" className="cp-carpeta" onClick={() => alAbrirCarpeta(c.tarea.id)}>
              <span className="cp-t">
                <b>{c.tarea.titulo}</b>
                <span className={c.tarea.falta === "mio" ? "pide" : undefined}>{lineaDeCarpeta(c, yo, corto)}</span>
              </span>
              {c.sinLeer ? (
                <span className="cp-n" aria-label={`${c.sinLeer} sin leer`}>
                  {c.sinLeer}
                </span>
              ) : null}
              <svg className="cp-flecha" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M6 3.5L10.5 8 6 12.5" />
              </svg>
            </button>
          ))}
          {lista.length > CARPETAS_A_LA_VISTA + 1 ? (
            <button type="button" className="cp-mas-tareas" aria-expanded={todas} onClick={() => setTodas((x) => !x)}>
              {todas ? "Ver menos" : `Ver las ${lista.length} tareas`}
            </button>
          ) : null}
        </div>
      ) : null}
      <div className="cp-hilo" ref={hilo} tabIndex={0} role="log" aria-label={`Mensajes con ${nombre}`}>
        {renglones.map((r, i) => {
          const mio = r.autor === yo;
          // La hora va al final de lo que alguien dijo seguido.
          const cierra = renglones[i + 1]?.autor !== r.autor || r.tipo !== "mensaje";
          return (
            <Fragment key={r.id}>
              {r.id === nuevoDesde ? <p className="cp-nuevos">Nuevos</p> : null}
              <div className={`msg${mio ? " mine" : ""}${r.voz ? " msg-voz" : ""}`}>
                <span className="sr-only">{mio ? "Tú: " : `${corto}: `}</span>
                {r.voz ? (
                  <ReproductorDeVoz segundos={r.voz} cargar={() => audioDe(r.id)} alError={alError} />
                ) : r.tipo === "toque" ? (
                  <b className="cp-urge">Esto urge</b>
                ) : (
                  r.texto
                )}
                {cierra ? (
                  <small>
                    {momento(r.at, zona, hoy)}
                    {r === ultimo && mio && r.visto ? " · Visto" : ""}
                  </small>
                ) : null}
              </div>
            </Fragment>
          );
        })}
      </div>
      {tarea?.falta === "mio" ? (
        <PreguntaVistoBueno alAprobar={() => alAprobar(tarea)} alRegresar={(motivo) => alRegresar(tarea, motivo)} />
      ) : null}
      {tarea?.soloAprobar ? null : (
        <footer>
          <Responder
            otro={corto}
            nombreCompleto={nombre}
            id={`cp-${persona}`}
            alMandar={(texto) => mandar({ texto })}
            alMandarVoz={(nota) => void mandar({ nota })}
            alError={alError}
            enfocar
          />
        </footer>
      )}
    </section>
  );
}
