"use client";

// La conversación de una ficha enviada (docs/02, sección 4; docs/03, «Enviados»): unos cuantos
// mensajes de alto, se desplaza por dentro y se abre completa con el botón de expandir. El
// remitente escribe desde Enviados; el destinatario, desde la ficha. Abrirla la marca como leída.
// La línea del toque («Diste un toque: esto urge · hoy 9:46 a.m.») no cuenta como mensaje.

import { useCallback, useEffect, useRef, useState } from "react";
import { usePalabras } from "./palabras";
import { duracionDeVoz, MAX_SEGUNDOS_DE_VOZ, mensajeVisto, soloMensajes, TEXTO_DE_VOZ, type Mensaje, type NotaDeVoz } from "@/lib/tablero/delegar";
import { momento } from "@/lib/tablero/fechas";
import type { RepositorioDelegar } from "@/lib/tablero/repositorio-delegar";
import { IconoCampana, IconoCerrar, IconoExpandir, IconoMandar, IconoMicrofono } from "./iconos";
import { ReproductorDeVoz, useGrabadora, usePuedeGrabar } from "./NotaDeVoz";

interface Props {
  fichaId: string;
  /** Título de la ficha (para la conversación completa). */
  titulo: string;
  /** La otra persona de la conversación. */
  otro: string;
  yo: string;
  nombre: (id: string) => string;
  zona: string;
  hoy: string;
  repo: RepositorioDelegar;
  /** Cambia cuando llega algo en tiempo real: vuelve a leer la conversación. */
  version: number;
  /** Se leyó o se escribió: el que la muestra actualiza sus conteos. */
  alCambiar: () => void;
  alError: (texto: string) => void;
}

const primerNombre = (n: string) => n.split(" ")[0] ?? n;

export function HiloConversacion({ fichaId, titulo, otro, yo, nombre, zona, hoy, repo, version, alCambiar, alError }: Props) {
  const [mensajes, setMensajes] = useState<Mensaje[] | null>(null);
  const [completa, setCompleta] = useState(false);
  const alCambiarRef = useRef(alCambiar);
  useEffect(() => {
    alCambiarRef.current = alCambiar;
  });

  // Al abrirla (y cuando llega algo nuevo) se lee y se marca como leída.
  useEffect(() => {
    let vigente = true;
    repo
      .conversacion(fichaId)
      .then(async (lista) => {
        if (!vigente) return;
        setMensajes(lista);
        await repo.leer(fichaId);
        if (vigente) alCambiarRef.current();
      })
      .catch(() => vigente && setMensajes([]));
    return () => {
      vigente = false;
    };
  }, [fichaId, repo, version]);

  const mandar = useCallback(
    async (texto: string) => {
      const limpio = texto.replace(/\s+/g, " ").trim();
      if (!limpio) return false;
      const provisional: Mensaje = { id: `provisional-${Date.now()}`, autor: yo, tipo: "message", texto: limpio, at: new Date().toISOString() };
      setMensajes((m) => [...(m ?? []), provisional]);
      try {
        const guardado = await repo.comentar(fichaId, limpio);
        setMensajes((m) => (m ?? []).map((x) => (x.id === provisional.id ? guardado : x)));
        alCambiarRef.current();
        return true;
      } catch {
        setMensajes((m) => (m ?? []).filter((x) => x.id !== provisional.id));
        alError("No se pudo mandar el mensaje. Revisa tu conexión.");
        return false;
      }
    },
    [fichaId, repo, yo, alError],
  );

  // Notas de voz (docs/02, sección 25). El audio de cada nota se pide una vez y se guarda aquí
  // como dirección local; la que acabo de grabar ya la tengo.
  const audios = useRef(new Map<string, string>());
  useEffect(() => {
    const mapa = audios.current;
    return () => {
      new Set(mapa.values()).forEach((url) => URL.revokeObjectURL(url));
      mapa.clear();
    };
  }, []);

  const mandarVoz = useCallback(
    async (nota: NotaDeVoz, blob: Blob) => {
      const provisional: Mensaje = { id: `provisional-${Date.now()}`, autor: yo, tipo: "message", texto: TEXTO_DE_VOZ, at: new Date().toISOString(), voz: nota.segundos };
      const url = URL.createObjectURL(blob);
      audios.current.set(provisional.id, url);
      setMensajes((m) => [...(m ?? []), provisional]);
      try {
        const guardado = await repo.mandarVoz(fichaId, nota);
        audios.current.set(guardado.id, url);
        setMensajes((m) => (m ?? []).map((x) => (x.id === provisional.id ? guardado : x)));
        alCambiarRef.current();
      } catch {
        setMensajes((m) => (m ?? []).filter((x) => x.id !== provisional.id));
        alError("No se pudo mandar la nota de voz. Revisa tu conexión.");
      }
    },
    [fichaId, repo, yo, alError],
  );

  const audioDe = useCallback(
    async (idMensaje: string) => {
      const ya = audios.current.get(idMensaje);
      if (ya) return ya;
      const { mime, audio } = await repo.audioDeVoz(idMensaje);
      const bytes = Uint8Array.from(atob(audio), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
      audios.current.set(idMensaje, url);
      return url;
    },
    [repo],
  );

  const total = soloMensajes(mensajes ?? []).length;
  const el = primerNombre(nombre(otro));

  return (
    <div className="chatbox">
      <div className="chat-bar">
        <span>
          Conversación con {el}
          {total ? ` · ${total}` : ""}
        </span>
        <button
          className="icon-sm"
          type="button"
          aria-label="Abrir la conversación completa"
          title="Abrir la conversación completa"
          onClick={() => setCompleta(true)}
        >
          <IconoExpandir />
        </button>
      </div>
      <Hilo mensajes={mensajes} yo={yo} nombre={nombre} zona={zona} hoy={hoy} audioDe={audioDe} alError={alError} />
      <Responder otro={el} nombreCompleto={nombre(otro)} id={`re-${fichaId}`} alMandar={mandar} alMandarVoz={mandarVoz} alError={alError} />
      {completa ? (
        <ConversacionCompleta
          titulo={titulo}
          con={nombre(otro)}
          alCerrar={() => setCompleta(false)}
          hilo={<Hilo mensajes={mensajes} yo={yo} nombre={nombre} zona={zona} hoy={hoy} audioDe={audioDe} alError={alError} completa />}
          responder={<Responder otro={el} nombreCompleto={nombre(otro)} id={`ch-${fichaId}`} alMandar={mandar} alMandarVoz={mandarVoz} alError={alError} enfocar />}
        />
      ) : null}
    </div>
  );
}

function Hilo({
  mensajes,
  yo,
  nombre,
  zona,
  hoy,
  audioDe,
  alError,
  completa,
}: {
  mensajes: Mensaje[] | null;
  yo: string;
  nombre: (id: string) => string;
  zona: string;
  hoy: string;
  audioDe: (idMensaje: string) => Promise<string>;
  alError: (texto: string) => void;
  completa?: boolean;
}) {
  const palabras = usePalabras();
  const caja = useRef<HTMLDivElement>(null);
  // Siempre se ve lo último.
  useEffect(() => {
    const c = caja.current;
    if (c) c.scrollTop = c.scrollHeight;
  }, [mensajes]);
  const visto = mensajeVisto(mensajes ?? [], yo);
  return (
    <div className={`thread${completa ? " chat-thread" : ""}`} ref={caja}>
      {mensajes && !mensajes.length ? <p className="thread-empty">Sin comentarios todavía. Escribe el primero.</p> : null}
      {(mensajes ?? []).map((m) =>
        m.tipo === "nudge" ? (
          <div className="msg-sys" key={m.id}>
            <IconoCampana />
            <span>
              {m.autor === yo ? palabras.mio : palabras.suyo(primerNombre(nombre(m.autor)))} · {momento(m.at, zona, hoy)}
            </span>
          </div>
        ) : (
          <div className={`msg${m.autor === yo ? " mine" : ""}${m.voz ? " msg-voz" : ""}`} key={m.id}>
            {m.voz ? (
              <>
                <span className="sr-only">Nota de voz de {duracionDeVoz(m.voz)}.</span>
                <ReproductorDeVoz segundos={m.voz} cargar={() => audioDe(m.id)} alError={alError} />
              </>
            ) : (
              m.texto
            )}
            <small>
              {m.autor === yo ? "Tú" : primerNombre(nombre(m.autor))} · {momento(m.at, zona, hoy)}
              {m.id === visto ? " · Visto" : ""}
            </small>
          </div>
        ),
      )}
    </div>
  );
}

function Responder({
  otro,
  nombreCompleto,
  id,
  alMandar,
  alMandarVoz,
  alError,
  enfocar,
}: {
  otro: string;
  nombreCompleto: string;
  id: string;
  alMandar: (texto: string) => Promise<boolean>;
  alMandarVoz: (nota: NotaDeVoz, blob: Blob) => void;
  alError: (texto: string) => void;
  enfocar?: boolean;
}) {
  const [texto, setTexto] = useState("");
  const puedeGrabar = usePuedeGrabar();
  const grabadora = useGrabadora(alMandarVoz, alError);
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (enfocar && window.innerWidth >= 760) campo.current?.focus();
  }, [enfocar]);
  const mandar = async () => {
    const t = texto;
    if (!t.trim()) return;
    setTexto("");
    const ok = await alMandar(t);
    if (!ok) setTexto(t);
    campo.current?.focus();
  };
  // Grabando: la fila es el tiempo, con cancelar a un lado y mandar al otro.
  if (grabadora.ms !== null) {
    const segundos = Math.floor(grabadora.ms / 1000);
    return (
      <div className="reply rec">
        <button type="button" className="rec-x" aria-label="Cancelar la nota de voz" title="Cancelar" onClick={grabadora.cancelar}>
          <IconoCerrar />
        </button>
        <span className="rec-t" role="timer" aria-label={`Grabando nota de voz para ${nombreCompleto}`}>
          <i aria-hidden="true" />
          {duracionDeVoz(segundos)}
          <small>de {duracionDeVoz(MAX_SEGUNDOS_DE_VOZ)}</small>
        </span>
        <button type="button" aria-label="Mandar nota de voz" title="Mandar" onClick={grabadora.mandar}>
          <IconoMandar />
        </button>
      </div>
    );
  }
  return (
    <div className="reply">
      <input
        ref={campo}
        type="text"
        id={id}
        placeholder={`Escríbele a ${otro}…`}
        aria-label={`Comentario para ${nombreCompleto}`}
        autoComplete="off"
        enterKeyHint="send"
        maxLength={2000}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            // Dentro de la hoja de la ficha, Enter no debe cerrar la hoja.
            e.preventDefault();
            e.stopPropagation();
            void mandar();
          }
        }}
      />
      {puedeGrabar && !texto.trim() ? (
        <button type="button" className="rec-go" aria-label="Grabar nota de voz" title="Grabar nota de voz" onClick={() => void grabadora.empezar()}>
          <IconoMicrofono />
        </button>
      ) : (
        <button type="button" aria-label="Enviar comentario" onClick={() => void mandar()}>
          <IconoMandar />
        </button>
      )}
    </div>
  );
}

/** La conversación completa, en un panel que entra desde la derecha (en teléfono, desde abajo). */
function ConversacionCompleta({
  titulo,
  con,
  hilo,
  responder,
  alCerrar,
}: {
  titulo: string;
  con: string;
  hilo: React.ReactNode;
  responder: React.ReactNode;
  alCerrar: () => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={dialogo}
      className="drawer chat-dlg"
      aria-labelledby="chatTitle"
      onClose={(e) => {
        if (e.target === dialogo.current) alCerrar();
      }}
      onClick={(e) => {
        // Que el clic no llegue a la hoja o al panel de abajo (cerrarían por «clic fuera»).
        e.stopPropagation();
        if (e.target === dialogo.current) dialogo.current?.close();
      }}
    >
      <div className="chat">
        <div className="chat-head">
          <div>
            <p className="chat-kicker">Conversación con {con}</p>
            <h2 className="chat-title" id="chatTitle">
              {titulo}
            </h2>
          </div>
          <button className="icon-btn" type="button" aria-label="Cerrar la conversación" onClick={() => dialogo.current?.close()}>
            <IconoCerrar />
          </button>
        </div>
        {hilo}
        {responder}
      </div>
    </dialog>
  );
}
