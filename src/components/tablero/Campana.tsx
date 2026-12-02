"use client";

// La campana (docs/04-notificaciones.md; docs/03, «Encabezado»): un globo con el número de avisos
// sin ver, rojo si hay un toque. Al abrirla, los avisos en orden (rojos, verdes, resto); cada uno
// es un atajo a su lugar. «Marcar todo como visto». Vacía: «Estás al día. Nada nuevo.».
// (En modo concentración solo cuentan los toques: Fase 6.)

import { useEffect, useRef, useState } from "react";
import { hayToque, ordenarAvisos, segundaLinea, tituloAviso, type Aviso } from "@/lib/tablero/avisos";
import { textoEsperan } from "@/lib/tablero/dia";
import { IconoCampana, IconoPalomita } from "./iconos";
import { iniciales } from "./PanelEnviados";

interface Props {
  avisos: Aviso[];
  nombre: (id: string) => string;
  alElegir: (aviso: Aviso) => void;
  alMarcarTodo: () => void;
  /** Modo concentración (Fase 6): solo pasan los toques; `esperan` son los demás. */
  concentrado?: boolean;
  esperan?: number;
}

export function Campana({ avisos, nombre, alElegir, alMarcarTodo, concentrado = false, esperan = 0 }: Props) {
  const [abierta, setAbierta] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const lista = ordenarAvisos(avisos);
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
                Marcar todo como visto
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
        </div>
      ) : null}
    </div>
  );
}
