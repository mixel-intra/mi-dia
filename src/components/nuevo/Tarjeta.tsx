"use client";

// La tarjeta del diseño nuevo: título, lo que hay que saber y nada más. Conserva las clases que
// usan el arrastre y las animaciones (.card, .check, data-id).

import { memo, type KeyboardEvent, type MouseEvent } from "react";
import { enEspera, type Conversacion } from "@/lib/tablero/delegar";
import { paraCuando } from "@/lib/tablero/nuevo";
import { seHace } from "@/lib/tablero/reglas";
import { columna, type Etiqueta, type Ficha } from "@/lib/tablero/tipos";
import { Icono, IconoEtiqueta } from "./iconos";

interface Props {
  ficha: Ficha;
  etiqueta: Etiqueta | undefined;
  remitente: string;
  /** Quien la aprueba, si está en espera. */
  aprueba: string;
  conversacion?: Conversacion;
  hoy: string;
  esOrigen: boolean;
  abierta: boolean;
  alAbrir: (id: string) => void;
  alPalomear: (id: string, origen: { x: number; y: number }) => void;
  /** Empezar o dejar de hacerla; solo en Hoy. */
  alHacer: (id: string) => void;
  alTecla: (e: KeyboardEvent<HTMLElement>, id: string) => void;
}

const primero = (n: string) => n.split(" ")[0] ?? n;

export const Tarjeta = memo(function Tarjeta({ ficha, etiqueta, remitente, aprueba, conversacion, hoy, esOrigen, abierta, alAbrir, alPalomear, alHacer, alTecla }: Props) {
  const hecha = ficha.col === "done";
  const espera = enEspera(ficha);
  const haciendo = seHace(ficha);
  const fecha = ficha.dueOn && !hecha ? paraCuando(ficha.dueOn, hoy) : null;
  const urge = Boolean(conversacion?.urgePor) && !hecha;
  const mensaje = Boolean(conversacion?.noLeidos || conversacion?.teToca);
  const palomear = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    alPalomear(ficha.id, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };
  const nombreDe = [
    ficha.title,
    columna(ficha.col).nombre,
    remitente ? `Enviado por ${remitente}` : "",
    haciendo ? "La estás haciendo" : "",
    urge ? "Urge" : "",
    espera ? "En espera de su visto bueno" : "",
    mensaje ? "Tiene un mensaje para ti" : "",
    "Enter para abrir, Mayús más flechas para mover",
  ];
  return (
    <article
      className={`card n-card${hecha ? " is-done" : ""}${esOrigen ? " is-source" : ""}${abierta ? " abierta" : ""}${haciendo ? " haciendo" : ""}`}
      role="listitem"
      tabIndex={0}
      data-id={ficha.id}
      aria-label={`${nombreDe.filter(Boolean).join(". ")}.`}
      onClick={() => alAbrir(ficha.id)}
      onKeyDown={(e) => alTecla(e, ficha.id)}
    >
      <button
        className="check n-check"
        type="button"
        aria-label={hecha ? "Regresar a pendiente" : "Marcar como hecho"}
        aria-pressed={hecha}
        onClick={palomear}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <i>
          <Icono i="ok" />
        </i>
      </button>
      <div className="title">{ficha.title}</div>
      <div className="n-meta">
        {espera ? <span>{aprueba ? `${primero(aprueba)} lo está revisando` : "En espera"}</span> : remitente ? <span className="z">De {primero(remitente)}</span> : null}
        {urge ? <span className="r">Urge</span> : null}
        {fecha ? <span className={fecha.vencida ? "r" : fecha.esHoy ? "z" : undefined}>{fecha.texto}</span> : null}
        {etiqueta ? (
          <span className="n-eti">
            <IconoEtiqueta etiqueta={etiqueta} />
            {etiqueta.name}
          </span>
        ) : null}
        {mensaje ? <span className="n-punto" title="Mensaje para ti" /> : null}
      </div>
      {ficha.statusText && !hecha ? <p className="n-estatus">{ficha.statusText}</p> : null}
      {ficha.progress !== null && !hecha ? (
        <div className="n-barra" role="img" aria-label={`Avance ${ficha.progress}%`}>
          <i style={{ transform: `scaleX(${ficha.progress / 100})` }} />
        </div>
      ) : null}
      {ficha.col === "doing" ? (
        <button
          className="n-play"
          type="button"
          aria-label={haciendo ? "Dejar de hacerla" : "Empezar"}
          title={haciendo ? "Pausar" : "Empezar"}
          onClick={(e) => {
            e.stopPropagation();
            alHacer(ficha.id);
          }}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <Icono i={haciendo ? "pausa" : "tocar"} />
        </button>
      ) : null}
    </article>
  );
});
