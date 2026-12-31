"use client";

// La columna de Chats: una persona o un grupo, un renglón. Se abre junto al menú y el tablero se recorre.

import { useRef, useState, type PointerEvent } from "react";
import { buscarMensajes, cuandoCorto, llano, preguntasSinContestar, ultimaLinea, type Movimiento } from "@/lib/tablero/chats";
import { enCalma, dichoHasta, lineaDeGrupo, meEtiqueta, renglones, type Renglon } from "@/lib/tablero/grupos";
import { enUnRenglon } from "@/lib/tablero/tu-chat";
import { esperaVistoBueno } from "@/lib/tablero/delegar";
import { CLAVES_NUEVO } from "@/lib/tablero/nuevo";
import { useGuardado } from "../tablero/useGuardado";
import { CarasDeGrupo } from "./Grupo";
import { Cara, Icono } from "./iconos";
import { Menu } from "./Menu";
import { useMundo } from "./mundo";
import { Tuyo } from "./TuChat";

const NINGUNA: ReadonlySet<string> = new Set();

export function ListaChats({ abierta, alCerrar }: { abierta: boolean; alCerrar: () => void }) {
  const { personas, chat, corto, yo, zona, hoy, ir, irAMensaje, miFoto, nombre, grupos } = useMundo();
  const [texto, setTexto] = useState("");
  const [recordar] = useGuardado(CLAVES_NUEVO.preguntas);
  // En un grupo, solo si me etiquetaron: las demás preguntas pueden no ser para mí.
  const paraMi = (m: Movimiento) => {
    const g = grupos.grupo(m.otro);
    return !g || m.autor === yo || meEtiqueta(m, g, yo, nombre);
  };
  const preguntas = recordar === "0" ? NINGUNA : preguntasSinContestar(chat.filter(paraMi), yo);
  const q = llano(texto);
  const filas = renglones(personas, grupos.grupos, chat, grupos.lado.fijos).filter((r) => llano(r.nombre).includes(q));
  const mensajes = buscarMensajes(chat, texto);
  const calma = grupos.lado.calmaHasta;
  return (
    <section className="n-chats" aria-label="Chats" inert={!abierta}>
      <div className="n-ch2">
        <button type="button" className="n-x" aria-label="Cerrar la lista de chats" title="Cerrar" onClick={alCerrar}>
          <Icono i="atras" />
        </button>
        <h2>Chats</h2>
        {calma && enCalma(grupos.lado, new Date().getTime()) ? (
          <button type="button" className="n-x n-calma" aria-label={`No molestar, ${dichoHasta(calma, zona, hoy).toLowerCase()}. Quitar`} title={`No molestar, ${dichoHasta(calma, zona, hoy).toLowerCase()}. Toca para quitarlo`} onClick={() => grupos.calmar(null)}>
            <Icono i="mudo" />
          </button>
        ) : null}
      </div>
      <label className="n-bus">
        <Icono i="lupa" />
        <input
          value={texto}
          placeholder="Buscar"
          aria-label="Buscar persona o mensaje"
          autoComplete="off"
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.closest("section")?.querySelector<HTMLElement>(".n-cv")?.click();
            if (e.key !== "Escape") return;
            e.stopPropagation();
            if (texto) setTexto("");
            else alCerrar();
          }}
        />
      </label>
      <div className="n-sc">
        {q ? null : <Tuyo />}
        {filas.map((r) => (
          <Fila key={r.id} r={r} pregunta={preguntas.has(r.id)} />
        ))}
        {mensajes.length ? <h3 className="n-gx">Mensajes</h3> : null}
        {mensajes.map((m) => {
          const g = grupos.grupo(m.otro);
          return (
            <button type="button" className="n-cv" key={m.id} onClick={() => irAMensaje(m)}>
              {g ? <CarasDeGrupo g={g} /> : <Cara nombre={nombre(m.otro)} foto={m.otro === yo ? miFoto : undefined} />}
              <span>
                <strong>
                  <span className="tx">{m.otro === yo ? "Tú" : corto(m.otro)}</span>
                  <small>{cuandoCorto(m.at, zona, hoy)}</small>
                </strong>
                <span className="n-lin">
                  <span className="tx">{m.otro === yo ? enUnRenglon(m) : g ? lineaDeGrupo(m, yo, nombre) : ultimaLinea(m, yo, nombre(m.otro))}</span>
                </span>
              </span>
            </button>
          );
        })}
        {q && !filas.length && !mensajes.length ? <p className="n-nada">Nada con ese nombre</p> : null}
      </div>
      {grupos.hay ? (
        <button type="button" className="n-pied" onClick={() => ir({ k: "nuevo-grupo", id: "" })}>
          <Icono i="equipo" />
          <span>Nuevo grupo</span>
        </button>
      ) : null}
    </section>
  );
}

/** Un chat. Con el cursor salen los tres puntos; con el dedo se deja presionado. */
function Fila({ r, pregunta }: { r: Renglon; pregunta: boolean }) {
  const { chat, enviados, yo, zona, hoy, pila, ir, recien, nombre, grupos } = useMundo();
  const [ancla, setAncla] = useState<HTMLElement | null>(null);
  const largo = useRef(0);
  const presionado = useRef(false);
  const { ultimo, grupo } = r;
  const callado = grupos.lado.callados.includes(r.id);
  const sinLeer = chat.some((m) => m.otro === r.id && m.sinLeer);
  const meLlaman = grupo !== null && chat.some((m) => m.otro === r.id && m.sinLeer && meEtiqueta(m, grupo, yo, nombre));
  const revisar = enviados.some((e) => e.para === r.id && esperaVistoBueno(e) && e.id !== recien);
  const dejar = () => clearTimeout(largo.current);
  const presionar = (e: PointerEvent<HTMLElement>) => {
    presionado.current = false;
    if (!grupos.hay || e.pointerType === "mouse") return;
    const donde = e.currentTarget;
    largo.current = window.setTimeout(() => {
      presionado.current = true;
      navigator.vibrate?.(8);
      setAncla(donde);
    }, 430);
  };
  return (
    <div className={`n-fila${ancla ? " abierta" : ""}`}>
      <button
        type="button"
        className={`n-cv${pila.some((x) => x.id === r.id) ? " on" : ""}`}
        onPointerDown={presionar}
        onPointerUp={dejar}
        onPointerCancel={dejar}
        onPointerLeave={dejar}
        onContextMenu={(e) => {
          if (!grupos.hay) return;
          e.preventDefault();
          if (!presionado.current) setAncla(e.currentTarget);
        }}
        onClick={() => {
          if (presionado.current) presionado.current = false;
          else ir({ k: "chat", id: r.id });
        }}
      >
        {grupo ? <CarasDeGrupo g={grupo} /> : <Cara nombre={r.nombre} vivo />}
        <span>
          <strong>
            <span className="tx">{r.nombre}</span>
            {callado ? <Icono i="mudo" /> : null}
            {r.fijo ? <Icono i="fijo" /> : null}
            <small>{ultimo ? cuandoCorto(ultimo.at, zona, hoy) : ""}</small>
          </strong>
          <span className={`n-lin${sinLeer && (!callado || meLlaman) ? " v" : ""}`}>
            <span className="tx">{!ultimo ? "Escribirle" : grupo ? lineaDeGrupo(ultimo, yo, nombre) : ultimaLinea(ultimo, yo, r.nombre)}</span>
            {revisar ? <i className="n-punto a" role="img" aria-label="Por revisar" /> : null}
            {meLlaman ? <i className="n-meti" role="img" aria-label="Te etiquetaron" title="Te etiquetaron">@</i> : sinLeer ? <i className={`n-punto${callado ? " callado" : ""}`} role="img" aria-label="Sin leer" /> : pregunta ? <i className="n-punto hueco" role="img" aria-label="Te preguntó algo" title="Te preguntó algo" /> : null}
          </span>
        </span>
      </button>
      {grupos.hay ? (
        <button
          type="button"
          className="n-x n-mas"
          aria-label={`Fijar o silenciar a ${r.nombre}`}
          title="Más"
          aria-haspopup="menu"
          onClick={(e) => {
            const b = e.currentTarget;
            setAncla((x) => (x ? null : b));
          }}
        >
          <Icono i="puntos" />
        </button>
      ) : null}
      {ancla ? (
        <Menu
          ancla={ancla}
          nombre={r.nombre}
          alCerrar={() => setAncla(null)}
          opciones={[
            { texto: r.fijo ? "Quitar de arriba" : "Fijar arriba", icono: <Icono i="fijo" />, alElegir: () => grupos.fijar(r.id) },
            { texto: callado ? "Que vuelva a sonar" : "Silenciar", icono: <Icono i="mudo" />, alElegir: () => grupos.callar(r.id) },
          ]}
        />
      ) : null}
    </div>
  );
}
