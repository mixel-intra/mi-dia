"use client";

// La columna de Chats: una persona, un renglón. Se abre junto al menú y el tablero se recorre.

import { useState } from "react";
import { buscarMensajes, cuandoCorto, llano, personasPorReciente, preguntasSinContestar, ultimaLinea } from "@/lib/tablero/chats";
import { enUnRenglon } from "@/lib/tablero/tu-chat";
import { esperaVistoBueno } from "@/lib/tablero/delegar";
import { CLAVES_NUEVO } from "@/lib/tablero/nuevo";
import { useGuardado } from "../tablero/useGuardado";
import { Cara, Icono } from "./iconos";
import { primero, useMundo } from "./mundo";
import { Tuyo } from "./TuChat";

const NINGUNA: ReadonlySet<string> = new Set();

export function ListaChats({ abierta, alCerrar }: { abierta: boolean; alCerrar: () => void }) {
  const { personas, chat, enviados, nombre, yo, zona, hoy, pila, ir, irAMensaje, recien, miFoto } = useMundo();
  const [texto, setTexto] = useState("");
  const [recordar] = useGuardado(CLAVES_NUEVO.preguntas);
  const preguntas = recordar === "0" ? NINGUNA : preguntasSinContestar(chat, yo);
  const q = llano(texto);
  const gente = personasPorReciente(personas, chat).filter((x) => llano(x.persona.name).includes(q));
  const mensajes = buscarMensajes(chat, texto);
  const destacados = chat.filter((m) => m.destacado).length;
  return (
    <section className="n-chats" aria-label="Chats" inert={!abierta}>
      <div className="n-ch2">
        <button type="button" className="n-x" aria-label="Cerrar la lista de chats" title="Cerrar" onClick={alCerrar}>
          <Icono i="atras" />
        </button>
        <h2>Chats</h2>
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
        {gente.map(({ persona: p, ultimo }) => {
          const sinLeer = chat.some((m) => m.otro === p.id && m.sinLeer);
          const revisar = enviados.some((e) => e.para === p.id && esperaVistoBueno(e) && e.id !== recien);
          return (
            <button type="button" className={`n-cv${pila.some((x) => x.id === p.id) ? " on" : ""}`} key={p.id} onClick={() => ir({ k: "chat", id: p.id })}>
              <Cara nombre={p.name} vivo />
              <span>
                <strong>
                  {p.name}
                  <small>{ultimo ? cuandoCorto(ultimo.at, zona, hoy) : ""}</small>
                </strong>
                <span className={`n-lin${sinLeer ? " v" : ""}`}>
                  <span className="tx">{ultimo ? ultimaLinea(ultimo, yo, p.name) : "Escribirle"}</span>
                  {revisar ? <i className="n-punto a" role="img" aria-label="Por revisar" /> : null}
                  {sinLeer ? <i className="n-punto" role="img" aria-label="Sin leer" /> : preguntas.has(p.id) ? <i className="n-punto hueco" role="img" aria-label="Te preguntó algo" title="Te preguntó algo" /> : null}
                </span>
              </span>
            </button>
          );
        })}
        {mensajes.length ? <h3 className="n-gx">Mensajes</h3> : null}
        {mensajes.map((m) => (
          <button type="button" className="n-cv" key={m.id} onClick={() => irAMensaje(m)}>
            <Cara nombre={nombre(m.otro)} foto={m.otro === yo ? miFoto : undefined} />
            <span>
              <strong>
                {m.otro === yo ? "Tú" : primero(nombre(m.otro))}
                <small>{cuandoCorto(m.at, zona, hoy)}</small>
              </strong>
              <span className="n-lin">
                <span className="tx">{m.otro === yo ? enUnRenglon(m) : ultimaLinea(m, yo, nombre(m.otro))}</span>
              </span>
            </span>
          </button>
        ))}
        {q && !gente.length && !mensajes.length ? <p className="n-nada">Nada con ese nombre</p> : null}
      </div>
      <button type="button" className="n-pied" onClick={() => ir({ k: "destacados", id: "" })}>
        <Icono i="estrella" />
        <span>Destacados</span>
        <small>{destacados || ""}</small>
        <Icono i="adelante" />
      </button>
    </section>
  );
}
