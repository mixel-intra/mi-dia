"use client";

// La conversación de una ficha enviada (docs/02, sección 4; docs/03, «Enviados»): unos cuantos
// mensajes de alto, se desplaza por dentro y se abre completa con el botón de expandir. El
// remitente escribe desde Enviados; el destinatario, desde la ficha. Abrirla la marca como leída.
// La línea del toque («Diste un toque: esto urge · hoy 9:46 a.m.») no cuenta como mensaje.

import { useCallback, useEffect, useRef, useState } from "react";
import { soloMensajes, type Mensaje } from "@/lib/tablero/delegar";
import { momento } from "@/lib/tablero/fechas";
import type { RepositorioDelegar } from "@/lib/tablero/repositorio-delegar";
import { IconoCampana, IconoCerrar, IconoExpandir, IconoMandar } from "./iconos";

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
      <Hilo mensajes={mensajes} yo={yo} nombre={nombre} zona={zona} hoy={hoy} />
      <Responder otro={el} nombreCompleto={nombre(otro)} id={`re-${fichaId}`} alMandar={mandar} />
      {completa ? (
        <ConversacionCompleta
          titulo={titulo}
          con={nombre(otro)}
          alCerrar={() => setCompleta(false)}
          hilo={<Hilo mensajes={mensajes} yo={yo} nombre={nombre} zona={zona} hoy={hoy} completa />}
          responder={<Responder otro={el} nombreCompleto={nombre(otro)} id={`ch-${fichaId}`} alMandar={mandar} enfocar />}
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
  completa,
}: {
  mensajes: Mensaje[] | null;
  yo: string;
  nombre: (id: string) => string;
  zona: string;
  hoy: string;
  completa?: boolean;
}) {
  const caja = useRef<HTMLDivElement>(null);
  // Siempre se ve lo último.
  useEffect(() => {
    const c = caja.current;
    if (c) c.scrollTop = c.scrollHeight;
  }, [mensajes]);
  return (
    <div className={`thread${completa ? " chat-thread" : ""}`} ref={caja}>
      {mensajes && !mensajes.length ? <p className="thread-empty">Sin comentarios todavía. Escribe el primero.</p> : null}
      {(mensajes ?? []).map((m) =>
        m.tipo === "nudge" ? (
          <div className="msg-sys" key={m.id}>
            <IconoCampana />
            <span>
              {m.autor === yo ? "Diste un toque" : `${primerNombre(nombre(m.autor))} dio un toque`}: esto urge · {momento(m.at, zona, hoy)}
            </span>
          </div>
        ) : (
          <div className={`msg${m.autor === yo ? " mine" : ""}`} key={m.id}>
            {m.texto}
            <small>
              {m.autor === yo ? "Tú" : primerNombre(nombre(m.autor))} · {momento(m.at, zona, hoy)}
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
  enfocar,
}: {
  otro: string;
  nombreCompleto: string;
  id: string;
  alMandar: (texto: string) => Promise<boolean>;
  enfocar?: boolean;
}) {
  const [texto, setTexto] = useState("");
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
      <button type="button" aria-label="Enviar comentario" onClick={() => void mandar()}>
        <IconoMandar />
      </button>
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
