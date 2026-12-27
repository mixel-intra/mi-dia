"use client";

// Chat por persona (prototipo, solo /prueba; docs/10). La burbuja abre a las personas a la
// izquierda y la plática a la derecha, todo en vidrio. Es una plática normal; lo que se dice
// seguido sobre un pendiente va dentro de su tarjeta (el título lo abre) y lo suelto va fuera. Al
// contestar, el pendiente sale arriba del campo y se quita con la equis; el «+» elige cualquiera
// abierto entre los dos y enseña lo último que se dijo de él. El número es uno: lo que no he
// leído. En teléfono, primero la lista y luego la plática.

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chatsPorPersona, enTramos, fichaPorOmision, fichasConUltimo, lineaDeChat, sinLeer, type FichaDeChat, type Renglon } from "@/lib/tablero/chats";
import type { NotaDeVoz } from "@/lib/tablero/delegar";
import { momento } from "@/lib/tablero/fechas";
import type { RepositorioChats } from "@/lib/tablero/repositorio-delegar";
import type { Persona } from "@/lib/tablero/tipos";
import { Responder } from "./HiloConversacion";
import { IconoConversaciones, IconoMas, IconoQuitar, IconoRegresar, IconoVolver } from "./iconos";
import { ReproductorDeVoz } from "./NotaDeVoz";
import { iniciales } from "./PanelEnviados";

interface Props {
  personas: Persona[];
  yo: string;
  zona: string;
  hoy: string;
  repo: RepositorioChats;
  /** Cambia cuando cambia algo de lo enviado, lo recibido o sus mensajes: se vuelve a leer. */
  senal: unknown;
  alCambiar: () => void;
  alVerFicha: (ficha: FichaDeChat, persona: string) => void;
  alError: (texto: string) => void;
}

const primerNombre = (n: string) => n.split(" ")[0] ?? n;
const esTelefono = () => window.matchMedia("(max-width: 759px), (max-height: 500px)").matches;

export function ChatPorPersona({ personas, yo, zona, hoy, repo, senal, alCambiar, alVerFicha, alError }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [con, setCon] = useState<string | null>(null);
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

  const abrirCon = (persona: string) => {
    const chat = chats.find((c) => c.persona === persona);
    setCon(persona);
    setNuevoDesde(chat?.renglones.find((r) => sinLeer(r, yo))?.id ?? null);
    if (!chat?.sinLeer) return;
    repo
      .leerPersona(persona)
      .then(() => {
        void leer();
        alCambiar();
      })
      .catch(() => undefined);
  };
  const cerrar = () => {
    setAbierto(false);
    setCon(null);
  };
  const alternar = () => {
    if (abierto) return cerrar();
    setAbierto(true);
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
      // Con la lista de pendientes abierta, Esc cierra primero la lista.
      if (e.key !== "Escape" || document.querySelector("dialog[open], .cp-lista")) return;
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
                  {c.ultimo ? <span>{lineaDeChat(c.ultimo, yo)}</span> : null}
                </span>
                {c.sinLeer ? (
                  <span className="cp-n" aria-label={`${c.sinLeer} sin leer`}>
                    {c.sinLeer}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>
          {actual ? (
            <Platica
              key={actual.persona}
              persona={actual.persona}
              nombre={nombre(actual.persona)}
              renglones={actual.renglones}
              porOmision={fichaPorOmision(actual)}
              nuevoDesde={nuevoDesde}
              yo={yo}
              zona={zona}
              hoy={hoy}
              repo={repo}
              alVolver={() => setCon(null)}
              alEscribir={() => {
                void leer();
                alCambiar();
              }}
              alVerFicha={(f) => {
                cerrar();
                alVerFicha(f, actual.persona);
              }}
              alError={alError}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Platica({
  persona,
  nombre,
  renglones,
  porOmision,
  nuevoDesde,
  yo,
  zona,
  hoy,
  repo,
  alVolver,
  alEscribir,
  alVerFicha,
  alError,
}: {
  persona: string;
  nombre: string;
  renglones: Renglon[];
  porOmision: string | null;
  nuevoDesde: string | null;
  yo: string;
  zona: string;
  hoy: string;
  repo: RepositorioChats;
  alVolver: () => void;
  alEscribir: () => void;
  alVerFicha: (f: FichaDeChat) => void;
  alError: (texto: string) => void;
}) {
  // De qué va lo que escriba: lo que elegí o, si no, lo último que se dijo. «» es suelto.
  const [elegida, setElegida] = useState<string | null>(null);
  const sobre = elegida ?? porOmision ?? "";
  const [fichas, setFichas] = useState<FichaDeChat[]>([]);
  const [eligiendo, setEligiendo] = useState(false);
  useEffect(() => {
    let vigente = true;
    repo
      .fichasCon(persona)
      .then((l) => vigente && setFichas(l))
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [repo, persona]);
  const citada = fichas.find((f) => f.id === sobre) ?? renglones.find((r) => r.ficha?.id === sobre)?.ficha ?? null;
  const pie = useRef<HTMLElement>(null);
  const citar = (id: string) => {
    setElegida(id);
    setEligiendo(false);
    pie.current?.querySelector("input")?.focus();
  };
  const hilo = useRef<HTMLDivElement>(null);
  const cuantos = renglones.length;
  useEffect(() => {
    const c = hilo.current;
    if (c) c.scrollTop = c.scrollHeight;
    // Con la cita o la lista abiertas queda menos alto: lo último sigue a la vista.
  }, [cuantos, sobre, eligiendo]);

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
      await repo.escribir(persona, que, sobre || null);
      setElegida(null);
      alEscribir();
      return true;
    } catch {
      alError("No se pudo mandar el mensaje. Revisa tu conexión.");
      return false;
    }
  };

  const ultimo = renglones.filter((r) => r.tipo === "mensaje").at(-1);
  const tramos = enTramos(renglones, nuevoDesde);
  return (
    <section className="cp-platica" aria-label={`Chat con ${nombre}`}>
      <header>
        <button type="button" className="cp-volver" aria-label="Volver a las personas" onClick={alVolver}>
          <IconoVolver />
        </button>
        <h2>{nombre}</h2>
      </header>
      <div className="cp-hilo" ref={hilo} tabIndex={0} role="log" aria-label={`Mensajes con ${nombre}`}>
        {tramos.map((t) => {
          const mensajes = t.renglones.map((r, i) => {
            const mio = r.autor === yo;
            // La hora va al final de lo que alguien dijo seguido.
            const cierra = t.renglones[i + 1]?.autor !== r.autor || r.tipo !== "mensaje";
            return (
              <div key={r.id} className={`msg${mio ? " mine" : ""}${r.voz ? " msg-voz" : ""}`}>
                <span className="sr-only">{mio ? "Tú: " : `${primerNombre(nombre)}: `}</span>
                {r.voz ? (
                  <ReproductorDeVoz segundos={r.voz} cargar={() => audioDe(r.id)} alError={alError} />
                ) : r.tipo === "toque" ? (
                  <b className="cp-urge">Esto urge</b>
                ) : (
                  r.texto
                )}
                {cierra ? (
                  <small>
                    {r.tipo === "estatus" ? "Estatus · " : r.tipo === "toque" ? "Toque · " : ""}
                    {momento(r.at, zona, hoy)}
                    {r === ultimo && mio && r.visto ? " · Visto" : ""}
                  </small>
                ) : null}
              </div>
            );
          });
          const f = t.ficha;
          return (
            <Fragment key={t.renglones[0].id}>
              {t.renglones[0].id === nuevoDesde ? <p className="cp-nuevos">Nuevos</p> : null}
              {f ? (
                <div className="cp-tema" role="group" aria-label={`Sobre ${f.titulo}`}>
                  <p className="cp-tema-h">
                    <button type="button" className="cp-cita" title="Ver pendiente" onClick={() => alVerFicha(f)}>
                      <i aria-hidden="true" />
                      <span>{f.titulo}</span>
                    </button>
                    {f.id !== sobre ? (
                      <button type="button" className="cp-citar" aria-label={`Responder sobre ${f.titulo}`} title="Responder" onClick={() => citar(f.id)}>
                        <IconoRegresar />
                      </button>
                    ) : null}
                  </p>
                  {mensajes}
                </div>
              ) : (
                mensajes
              )}
            </Fragment>
          );
        })}
      </div>
      <footer
        ref={pie}
        onKeyDown={(e) => {
          if (e.key !== "Escape" || !eligiendo) return;
          e.stopPropagation();
          setEligiendo(false);
          pie.current?.querySelector<HTMLButtonElement>(".cp-mas")?.focus();
        }}
      >
        {eligiendo ? (
          <div className="cp-lista" role="group" aria-label={`Pendientes con ${primerNombre(nombre)}`}>
            {fichasConUltimo(fichas, renglones).map(({ ficha: f, ultimo: u }) => (
              <button key={f.id} type="button" aria-pressed={f.id === sobre} onClick={() => citar(f.id)}>
                <b>{f.titulo}</b>
                {u ? <span>{lineaDeChat(u, yo)}</span> : null}
              </button>
            ))}
          </div>
        ) : null}
        {citada ? (
          <p className="cp-sobre">
            <i aria-hidden="true" />
            <span>{citada.titulo}</span>
            <button type="button" aria-label="Quitar la cita del pendiente" title="Quitar" onClick={() => citar("")}>
              <IconoQuitar />
            </button>
          </p>
        ) : null}
        <div className="cp-escribir">
          {fichas.length ? (
            <button type="button" className="cp-mas" aria-label="Hablar de un pendiente" title="Hablar de un pendiente" aria-expanded={eligiendo} onClick={() => setEligiendo((x) => !x)}>
              <IconoMas tam={16} />
            </button>
          ) : null}
          <Responder
            otro={primerNombre(nombre)}
            nombreCompleto={nombre}
            id={`cp-${persona}`}
            alMandar={(texto) => mandar({ texto })}
            alMandarVoz={(nota) => void mandar({ nota })}
            alError={alError}
            enfocar
          />
        </div>
      </footer>
    </section>
  );
}
