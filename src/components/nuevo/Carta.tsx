"use client";

// Una tarea entre dos, fuera de mi tablero: en Equipo y en «Pendientes con…». No se arrastra ni
// se palomea; si espera mi respuesta, trae sus botones.

import type { ReactNode } from "react";
import { atrasado, estadoParaMi } from "@/lib/tablero/chats";
import { enEspera, esperaVistoBueno, type Enviado } from "@/lib/tablero/delegar";
import { paraCuando } from "@/lib/tablero/nuevo";
import { columna, type Ficha } from "@/lib/tablero/tipos";
import { Icono, IconoEtiqueta } from "./iconos";
import { primero, useMundo } from "./mundo";
import { estiloDeBarra, QuedoBien } from "./Platica";

interface PropsCarta {
  id: string;
  titulo: string;
  clases?: string;
  abierta: boolean;
  meta: ReactNode;
  linea?: ReactNode;
  avance: number | null;
  alAbrir: (encima: boolean) => void;
  children?: ReactNode;
}

function Carta({ id, titulo, clases = "", abierta, meta, linea, avance, alAbrir, children }: PropsCarta) {
  return (
    <div className={`n-carta${clases}${abierta ? " abierta" : ""}`} role="listitem" data-id={id}>
      <button type="button" className="n-ir" onClick={(e) => alAbrir(Boolean(e.currentTarget.closest(".n-panel")))}>
        <b>{titulo}</b>
        <span className="n-meta">{meta}</span>
        {linea}
        {avance ? (
          <span className="n-barra">
            <i style={estiloDeBarra(avance)} />
          </span>
        ) : null}
      </button>
      {children}
    </div>
  );
}

function Etiq({ id }: { id: string | null | undefined }) {
  const e = useMundo().porId.get(id ?? "");
  return e ? (
    <span className="n-eti">
      <IconoEtiqueta etiqueta={e} />
      {e.name}
    </span>
  ) : null;
}

export function Fecha({ de, hecha, hoy }: { de: string | null | undefined; hecha: boolean; hoy: string }) {
  if (!de || hecha) return null;
  const f = paraCuando(de, hoy);
  return <span className={f.vencida ? "r" : f.esHoy ? "z" : undefined}>{f.texto}</span>;
}

export function CartaEnviada({ e }: { e: Enviado }) {
  const { hoy, recien, chat, yo, pila, ir } = useMundo();
  const revisar = esperaVistoBueno(e);
  const fin = recien === e.id;
  const hecha = e.col === "done";
  const ultimo = chat.filter((m) => m.fichaId === e.id && m.tipo === "mensaje").at(-1);
  const cima = pila.at(-1);
  return (
    <Carta
      id={e.id}
      titulo={e.title}
      clases={fin ? " fin" : hecha && !revisar ? " hecha" : ""}
      abierta={cima?.k === "enviada" && cima.id === e.id}
      meta={
        <>
          {fin ? null : revisar ? <span className="a">Ya lo terminó, revísalo</span> : e.col === "inbox" || e.col === "todo" ? null : <span>{estadoParaMi(e)}</span>}
          <Fecha de={e.dueOn} hecha={hecha && !atrasado(e, hoy)} hoy={hoy} />
          <Etiq id={e.tagId} />
        </>
      }
      linea={
        ultimo?.sinLeer && ultimo.autor !== yo ? (
          <span className="n-lin v">
            <Icono i="burbuja" />
            <span className="tx">{ultimo.texto}</span>
            <i className="n-punto" role="img" aria-label="Sin leer" />
          </span>
        ) : e.statusText && !hecha ? (
          <span className="n-est">{e.statusText}</span>
        ) : null
      }
      avance={hecha ? null : e.progress}
      alAbrir={(encima) => ir({ k: "enviada", id: e.id }, encima)}
    >
      {revisar || fin ? <QuedoBien id={e.id} /> : null}
    </Carta>
  );
}

export function CartaMia({ f }: { f: Ficha }) {
  const { hoy, nombre, irAFicha } = useMundo();
  const hecha = f.col === "done";
  return (
    <Carta
      id={f.id}
      titulo={f.title}
      abierta={false}
      meta={
        <>
          <span>{enEspera(f) && f.sentBy ? `${primero(nombre(f.sentBy))} lo está revisando` : columna(f.col).nombre}</span>
          <Fecha de={f.dueOn} hecha={hecha} hoy={hoy} />
          <Etiq id={f.tagId} />
        </>
      }
      linea={f.statusText && !hecha ? <span className="n-est">{f.statusText}</span> : null}
      avance={hecha ? null : f.progress}
      alAbrir={(encima) => irAFicha(f.id, encima)}
    />
  );
}
