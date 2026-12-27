"use client";

// La ficha en el tablero (docs/03, «La ficha en el tablero»): palomita, título, último estatus
// (solo en la vista expandida), la fila de datos y la barra de avance (fuera de Hecho).
// Fila de datos: «De Ana» en Recibidos, mi etiqueta, «Urge» (toque activo), fecha,
// globo de mensajes (resaltado si hay sin leer) e iniciales del remitente fuera de Recibidos.
// La marca «Hoy» del plan llega en la Fase 6.
// La barra de avance se arrastra sin abrir la ficha, en saltos de 5 (paquete 1, punto 9): al
// pasar el cursor sale una perilla; una marca fina dice dónde empezó hoy.
// La vista compacta la resuelve el CSS (.board.compact, fase3.css).

import { memo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { vencimiento } from "@/lib/tiempo/tiempo";
import { enEspera, type Conversacion } from "@/lib/tablero/delegar";
import { avanceEnBarra, partidaDeHoy, textosDeAvance } from "@/lib/tablero/reglas";
import { columna, type Etiqueta, type Ficha } from "@/lib/tablero/tipos";
import { MarcaEtiqueta } from "./MarcaEtiqueta";
import { IconoBurbuja, IconoCalendario, IconoCampana, IconoEstatus, IconoPalomita, IconoRepetir, IconoSol } from "./iconos";

function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .map((w) => w.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

interface Props {
  ficha: Ficha;
  etiqueta: Etiqueta | undefined;
  /** Nombre de quien la envió, si la envió alguien. */
  remitente: string;
  /** Mensajes y toque de una ficha recibida. */
  conversacion?: Conversacion;
  /** Nombre de quien dio el toque activo. */
  urgeNombre?: string;
  hoy: string;
  esOrigen: boolean;
  /** Está en el plan de hoy (Fase 6): fuera de la columna Hoy lleva la marca «Hoy». */
  enPlan?: boolean;
  /** Lo que dice cuando falta el visto bueno de la otra persona. */
  textoEspera?: string;
  alAbrir: (id: string) => void;
  alPalomear: (id: string, origen: { x: number; y: number }) => void;
  /** «Pedir visto bueno», sin abrir la ficha (docs/02 §31). */
  alPedirOk?: (id: string) => void;
  alTecla: (e: KeyboardEvent<HTMLElement>, id: string) => void;
  /** Soltó la barra de avance en `valor`, con el cursor o el dedo en `origen`. */
  alAvanzar: (id: string, valor: number, origen: { x: number; y: number }) => void;
}

function FichaTarjetaSinMemo({ textoEspera = "En espera", ficha, etiqueta, remitente, conversacion, urgeNombre, hoy, esOrigen, enPlan = false, alAbrir, alPalomear, alPedirOk, alTecla, alAvanzar }: Props) {
  const hecha = ficha.col === "done";
  // Ya la cerré, pero quien me la envió pidió su visto bueno y no lo ha dado (docs/02, sección 29).
  const espera = enEspera(ficha);
  const vence = ficha.dueOn ? vencimiento(ficha.dueOn, hoy, hecha) : null;
  const de = ficha.col === "inbox" && remitente ? remitente.split(" ")[0] : "";
  const urge = Boolean(conversacion?.urgePor) && !hecha;
  const mensajes = conversacion?.total ?? 0;
  const noLeidos = conversacion?.noLeidos ?? 0;
  // Su conversación espera mi respuesta (docs/02, sección 30).
  const teToca = conversacion?.teToca === true;
  // Recibida, ya cerrada, sin visto bueno pedido ni dado: se puede pedir desde aquí.
  const pedible = Boolean(alPedirOk && ficha.sentBy && hecha && !ficha.pideOk && !ficha.okAt);
  const avatar = ficha.sentBy && ficha.col !== "inbox" && remitente ? iniciales(remitente) : "";
  const marcaPlan = enPlan && !hecha && ficha.col !== "doing";
  const seRepite = Boolean(ficha.recId) && !hecha;
  const conDatos = Boolean(pedible || de || etiqueta || seRepite || vence || urge || marcaPlan || mensajes || avatar);
  const avance = ficha.progress !== null && !hecha ? ficha.progress : null;
  const partida = partidaDeHoy(ficha, hoy);

  // Arrastrar la barra: mientras se arrastra se ve el valor bajo el cursor; se guarda al soltar.
  const riel = useRef<HTMLElement>(null);
  const [arrastrado, setArrastrado] = useState<number | null>(null);
  const medir = (x: number) => {
    const r = riel.current?.getBoundingClientRect();
    return r ? avanceEnBarra(x, r.left, r.width) : 0;
  };
  const alPresionarBarra = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    // Ni arrastra la ficha ni la abre.
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setArrastrado(medir(e.clientX));
  };
  const alSoltarBarra = (e: PointerEvent<HTMLDivElement>) => {
    if (arrastrado === null) return;
    const valor = medir(e.clientX);
    setArrastrado(null);
    alAvanzar(ficha.id, valor, { x: e.clientX, y: e.clientY });
  };
  const aLaVista = arrastrado ?? avance ?? 0;
  const textos = textosDeAvance(aLaVista, arrastrado === null ? partida : null);

  const palomear = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    alPalomear(ficha.id, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };

  return (
    <article
      className={`card${hecha ? " is-done" : ""}${espera ? " is-waiting" : ""}${esOrigen ? " is-source" : ""}`}
      role="listitem"
      tabIndex={0}
      data-id={ficha.id}
      style={etiqueta ? ({ "--tag": etiqueta.color } as CSSProperties) : undefined}
      aria-label={`${ficha.title}. ${columna(ficha.col).nombre}${remitente ? `. Enviado por ${remitente}` : ""}${espera ? ". En espera de su visto bueno" : ""}${teToca ? ". Te toca responder" : ""}. Enter para abrir, Mayús más flechas para mover.`}
      onClick={() => alAbrir(ficha.id)}
      onKeyDown={(e) => alTecla(e, ficha.id)}
    >
      <button
        className="check"
        type="button"
        aria-label={hecha ? "Regresar a pendiente" : "Marcar como hecho"}
        aria-pressed={hecha}
        onClick={palomear}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <span className="ring">
          <IconoPalomita />
        </span>
      </button>
      <div className="card-body">
        <div className="title">{ficha.title}</div>
        {ficha.statusText ? (
          <div className="last">
            <IconoEstatus />
            <span>{ficha.statusText}</span>
          </div>
        ) : null}
        {conDatos ? (
          <div className="meta">
            {de ? <span className="from-txt">De {de}</span> : null}
            {etiqueta ? (
              <span className="tag">
                <MarcaEtiqueta color={etiqueta.color} icono={etiqueta.icon} />
                {etiqueta.name}
              </span>
            ) : null}
            {seRepite ? (
              <span className="rec-chip" role="img" title="Se repite" aria-label="Se repite">
                <IconoRepetir />
              </span>
            ) : null}
            {espera ? (
              <span className="wait" title={remitente ? `Falta el visto bueno de ${remitente.split(" ")[0]}` : undefined}>
                {textoEspera}
              </span>
            ) : null}
            {urge ? (
              <span className="urge" title={urgeNombre ? `${urgeNombre.split(" ")[0]} te dio un toque` : undefined}>
                <IconoCampana />
                Urge
              </span>
            ) : null}
            {vence ? (
              <span className={`due${vence.vencida ? " is-late" : ""}${vence.esHoy ? " is-today" : ""}`}>
                <IconoCalendario />
                {vence.texto}
              </span>
            ) : null}
            {marcaPlan ? (
              <span className="plan-chip">
                <IconoSol />
                Hoy
              </span>
            ) : null}
            {teToca ? <span className="toca">Te toca</span> : null}
            {pedible ? (
              <button
                type="button"
                className="pedir-ok"
                onClick={(e) => {
                  e.stopPropagation();
                  alPedirOk?.(ficha.id);
                }}
                onKeyDown={(e) => e.stopPropagation()}
              >
                Pedir visto bueno
              </button>
            ) : null}
            {mensajes ? (
              <span
                className={`cmt${noLeidos ? " unread" : ""}`}
                aria-label={noLeidos ? `${noLeidos} comentarios sin leer` : `${mensajes} comentarios`}
              >
                <IconoBurbuja />
                {noLeidos || mensajes}
              </span>
            ) : null}
            {avatar ? (
              <span className="avatar" title={remitente} aria-label={`Enviado por ${remitente}`}>
                {avatar}
              </span>
            ) : null}
          </div>
        ) : null}
        {avance !== null ? (
          <div
            className={`pbar${arrastrado !== null ? " dragging" : ""}`}
            role="img"
            aria-label={textos.nombre}
            title={textos.pista}
            style={{ "--p": `${aLaVista}%` } as CSSProperties}
            onPointerDown={alPresionarBarra}
            onPointerMove={(e) => {
              if (arrastrado !== null) setArrastrado(medir(e.clientX));
            }}
            onPointerUp={alSoltarBarra}
            onPointerCancel={() => setArrastrado(null)}
            onClick={(e) => e.stopPropagation()}
          >
            <i ref={riel}>
              <b />
              {partida !== null && arrastrado === null ? <u style={{ left: `${partida}%` }} /> : null}
            </i>
            <span>{aLaVista}%</span>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export const FichaTarjeta = memo(FichaTarjetaSinMemo);
