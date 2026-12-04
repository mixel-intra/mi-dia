"use client";

// La campana (docs/04-notificaciones.md; docs/03, «Encabezado»): un globo con el número de avisos
// sin ver, rojo si hay un toque. Al abrirla, los avisos en orden (rojos, verdes, resto); cada uno
// es un atajo a su lugar. «Marcar todo como leído». Sin nuevos: «Estás al día. Nada nuevo.».
// Lo leído no desaparece (paquete 1, punto 11): queda abajo, en «Ya leídas», sin punto, más
// tenue y con su hora. (En modo concentración solo cuentan los toques y no hay historial.)

import { useEffect, useRef, useState } from "react";
import { hayToque, ordenarAvisos, segundaLinea, tituloAviso, type Aviso } from "@/lib/tablero/avisos";
import { textoEsperan } from "@/lib/tablero/dia";
import { IconoCampana, IconoPalomita } from "./iconos";
import { iniciales } from "./PanelEnviados";

interface Props {
  /** Los nuevos, ya en su orden. */
  avisos: Aviso[];
  /** Los ya leídos, de la más reciente a la más vieja. */
  leidos?: Aviso[];
  /** La hora de un aviso leído: «hoy 8:37 a.m.». */
  cuando?: (at: string) => string;
  nombre: (id: string) => string;
  alElegir: (aviso: Aviso) => void;
  alMarcarTodo: () => void;
  /** Modo concentración (Fase 6): solo pasan los toques; `esperan` son los demás. */
  concentrado?: boolean;
  esperan?: number;
}

export function Campana({ avisos, leidos = [], cuando, nombre, alElegir, alMarcarTodo, concentrado = false, esperan = 0 }: Props) {
  const [abierta, setAbierta] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const lista = ordenarAvisos(avisos);
  const viejos = concentrado ? [] : leidos;
  const n = lista.length;
  const rojo = hayToque(lista);

  useEffect(() => {
    if (!abierta) return;
    const alTocarFuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierta(false);
    };
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAbierta(false);
      boton.current?.focus();
    };
    document.addEventListener("pointerdown", alTocarFuera);
    document.addEventListener("keydown", alTeclear);
    return () => {
      document.removeEventListener("pointerdown", alTocarFuera);
      document.removeEventListener("keydown", alTeclear);
    };
  }, [abierta]);

  return (
    <div className="campana-wrap" ref={caja}>
      <button
        ref={boton}
        className="icon-btn glass btn-campana"
        type="button"
        aria-label={`Notificaciones${n ? `: ${n} sin ver` : ""}`}
        aria-haspopup="true"
        aria-expanded={abierta}
        onClick={() => setAbierta((a) => !a)}
      >
        <IconoCampana />
        {n ? <span className={`n${rojo ? " hot" : ""}`}>{n}</span> : null}
      </button>
      {abierta ? (
        <div className="menu glass notif">
          <div className="notif-head">
            <span>Notificaciones</span>
            {n && !concentrado ? (
              <button
                type="button"
                onClick={() => {
                  alMarcarTodo();
                }}
              >
                Marcar todo como leído
              </button>
            ) : null}
          </div>
          {!n ? <p className="notif-empty">{concentrado ? textoEsperan(esperan) : "Estás al día. Nada nuevo."}</p> : null}
          {lista.map((a) => (
            <button
              key={a.id}
              type="button"
              className={`notif-item${a.tipo === "nudge" ? " urgent" : a.tipo === "done" ? " good" : ""}`}
              onClick={() => {
                setAbierta(false);
                alElegir(a);
              }}
            >
              <i className="nd" aria-hidden="true" />
              {a.tipo === "nudge" ? (
                <span className="nb">
                  <IconoCampana />
                </span>
              ) : a.tipo === "done" ? (
                <span className="nb ok">
                  <IconoPalomita />
                </span>
              ) : (
                <span className="avatar" title={nombre(a.actor)}>
                  {iniciales(nombre(a.actor))}
                </span>
              )}
              <span className="nt">
                <b>{tituloAviso(a, nombre)}</b>
                <span className="nx">{segundaLinea(a)}</span>
              </span>
            </button>
          ))}
          {n && esperan ? (
            <p className="notif-empty">
              {esperan} {esperan === 1 ? "aviso más te espera" : "avisos más te esperan"} al salir de concentración.
            </p>
          ) : null}
          {viejos.length ? <p className="notif-sec">Ya leídas</p> : null}
          {viejos.map((a) => (
            <button
              key={a.id}
              type="button"
              className="notif-item is-read"
              onClick={() => {
                setAbierta(false);
                alElegir(a);
              }}
            >
              <span className="avatar" title={nombre(a.actor)}>
                {iniciales(nombre(a.actor))}
              </span>
              <span className="nt">
                <b>{tituloAviso(a, nombre)}</b>
                <span className="nx">{segundaLinea(a)}</span>
                {cuando ? <span className="nw">{cuando(a.at)}</span> : null}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
