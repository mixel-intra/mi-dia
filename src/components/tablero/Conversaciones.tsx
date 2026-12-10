"use client";

// Conversaciones (docs/02, sección 30): a quién le debo respuesta y quién me la debe. Una burbuja
// junto a la campana con el número de las que me tocan. Adentro, «Te toca» arriba y «Esperando
// respuesta» abajo; tocar una fila abre la conversación ahí mismo para contestar. La palomita la
// despacha sin responder («no necesita respuesta»). El número solo baja al responder o despachar.

import { useEffect, useRef, useState } from "react";
import type { Enviado } from "@/lib/tablero/delegar";
import { momento } from "@/lib/tablero/fechas";
import { lineaDeHilo, partirHilos, type Hilo } from "@/lib/tablero/hilos";
import type { RepositorioDelegar } from "@/lib/tablero/repositorio-delegar";
import type { Ficha } from "@/lib/tablero/tipos";
import { HiloConversacion } from "./HiloConversacion";
import { IconoConversaciones, IconoPalomita } from "./iconos";
import { iniciales } from "./PanelEnviados";

interface Props {
  hilos: Hilo[];
  /** Lo que envié, ya cerraron y espera mi visto bueno: también me toca. */
  porAprobar: Enviado[];
  /** Lo que cerré y espera el visto bueno de quien me lo envió. */
  enEspera: Ficha[];
  alVerEnviado: (e: Enviado) => void;
  alVerFicha: (id: string) => void;
  yo: string;
  nombre: (id: string) => string;
  zona: string;
  hoy: string;
  repo: RepositorioDelegar;
  /** Cambia cuando llega algo en tiempo real. */
  version: number;
  /** Se leyó, se escribió o se despachó: quien lo muestra vuelve a leer. */
  alCambiar: () => void;
  alDespachar: (hilo: Hilo) => void;
  alError: (texto: string) => void;
}

export function Conversaciones({ hilos, porAprobar, enEspera, alVerEnviado, alVerFicha, yo, nombre, zona, hoy, repo, version, alCambiar, alDespachar, alError }: Props) {
  const [abierta, setAbierta] = useState(false);
  // La conversación abierta, y si se abrió estando en «Te toca»: al responder baja a «Esperando
  // respuesta» y se recoge sola.
  const [hilo, setHilo] = useState<{ id: string; toca: boolean } | null>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const { tocan, esperan } = partirHilos(hilos);
  const n = tocan.length + porAprobar.length;
  const quien = (h: Hilo) => nombre(h.otro) || h.otroNombre || "Alguien";

  useEffect(() => {
    if (!abierta) return;
    const alTocarFuera = (e: PointerEvent) => {
      const en = e.target as Element;
      // La conversación completa y el aviso viven fuera de la caja: no cuentan como «fuera».
      if (caja.current?.contains(en) || en.closest?.("dialog, .toast")) return;
      setAbierta(false);
    };
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      e.stopPropagation();
      setAbierta(false);
      boton.current?.focus();
    };
    document.addEventListener("pointerdown", alTocarFuera);
    document.addEventListener("keydown", alTeclear, true);
    return () => {
      document.removeEventListener("pointerdown", alTocarFuera);
      document.removeEventListener("keydown", alTeclear, true);
    };
  }, [abierta]);

  const fila = (h: Hilo) => {
    const nombreDe = quien(h);
    const abiertoAqui = hilo?.id === h.fichaId && (!hilo.toca || h.teToca);
    return (
      <div key={h.fichaId} className={`chat-row${h.teToca ? " toca" : ""}${abiertoAqui ? " open" : ""}`}>
        <div className="chat-top">
          <button type="button" className="chat-main" aria-expanded={abiertoAqui} onClick={() => setHilo(abiertoAqui ? null : { id: h.fichaId, toca: h.teToca })}>
            <span className="avatar" aria-hidden="true">
              {iniciales(nombreDe)}
            </span>
            <span className="ct">
              <span className="cw">
                <b>{nombreDe.split(" ")[0]}</b>
                <span className="cq">{momento(h.at, zona, hoy)}</span>
              </span>
              <span className="cf">{h.titulo}</span>
              {abiertoAqui ? null : <span className="cm">{lineaDeHilo(h, yo)}</span>}
            </span>
          </button>
          {h.teToca ? (
            <button
              type="button"
              className="chat-ok"
              aria-label={`No necesita respuesta: ${h.titulo}`}
              title="No necesita respuesta"
              onClick={() => {
                if (abiertoAqui) setHilo(null);
                alDespachar(h);
              }}
            >
              <IconoPalomita />
            </button>
          ) : null}
        </div>
        {abiertoAqui ? (
          <div className="chat-hilo">
            <HiloConversacion
              fichaId={h.fichaId}
              titulo={h.titulo}
              otro={h.otro}
              yo={yo}
              nombre={(id) => nombre(id) || (id === h.otro ? nombreDe : "")}
              zona={zona}
              hoy={hoy}
              repo={repo}
              version={version}
              alCambiar={alCambiar}
              alError={alError}
            />
          </div>
        ) : null}
      </div>
    );
  };

  /** Una fila que no es conversación: un visto bueno que debo o que espero. */
  const filaOk = (id: string, persona: string, titulo: string, texto: string, alTocar: () => void) => (
    <div key={`ok-${id}`} className="chat-row">
      <div className="chat-top">
        <button
          type="button"
          className="chat-main"
          onClick={() => {
            setAbierta(false);
            alTocar();
          }}
        >
          <span className="avatar" aria-hidden="true">
            {iniciales(persona)}
          </span>
          <span className="ct">
            <span className="cw">
              <b>{persona.split(" ")[0]}</b>
            </span>
            <span className="cf">{titulo}</span>
            <span className="cm">{texto}</span>
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="campana-wrap chats-wrap" ref={caja}>
      <button
        ref={boton}
        className="icon-btn glass btn-chats"
        type="button"
        aria-label={`Conversaciones${n ? `: ${n === 1 ? "te toca 1" : `te tocan ${n}`}` : ""}`}
        aria-haspopup="true"
        aria-expanded={abierta}
        onClick={() => setAbierta((a) => !a)}
      >
        <IconoConversaciones />
        {n ? <span className="n">{n}</span> : null}
      </button>
      {abierta ? (
        <div className="chats-panel" role="region" aria-label="Conversaciones">
          <p className="chat-sec toca">Te toca{n ? ` · ${n}` : ""}</p>
          {n ? null : <p className="notif-empty">Estás al día. Nadie espera respuesta tuya.</p>}
          {porAprobar.map((e) => filaOk(e.id, nombre(e.para) || "Alguien", e.title, "Ya lo cerró: falta tu visto bueno", () => alVerEnviado(e)))}
          {tocan.map(fila)}
          {enEspera.length ? (
            <>
              <p className="chat-sec espera">En espera · {enEspera.length}</p>
              {enEspera.map((f) => filaOk(f.id, nombre(f.sentBy ?? "") || "Alguien", f.title, "Ya lo cerraste: falta su visto bueno", () => alVerFicha(f.id)))}
            </>
          ) : null}
          {esperan.length ? (
            <>
              <p className="chat-sec">Esperando respuesta · {esperan.length}</p>
              {esperan.map(fila)}
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
