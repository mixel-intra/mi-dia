"use client";

// Buscar: una caja. Escribes y salen personas (a su chat) y pendientes (a su lugar).

import { useEffect, useRef, useState } from "react";
import { estadoParaMi, llano } from "@/lib/tablero/chats";
import { enEspera } from "@/lib/tablero/delegar";
import { columna } from "@/lib/tablero/tipos";
import { CarasDeGrupo } from "./Grupo";
import { Cara } from "./iconos";
import { primero, useMundo } from "./mundo";

export function Buscar({ alPersona, alFicha, alCerrar }: { alPersona: (id: string) => void; alFicha: (id: string, donde: "dia" | "equipo" | "archivo") => void; alCerrar: () => void }) {
  const { personas, grupos, fichas, enviados, archivo, porId, nombre } = useMundo();
  const [texto, setTexto] = useState("");
  const caja = useRef<HTMLDialogElement>(null);
  const resultados = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const d = caja.current;
    if (d && !d.open) d.showModal();
  }, []);

  const q = llano(texto);
  const tiene = (x: { title: string; tagId?: string | null }) => llano(`${x.title} ${porId.get(x.tagId ?? "")?.name ?? ""}`).includes(q);
  const gente = q ? personas.filter((p) => llano(p.name).includes(q)) : [];
  const deGrupo = q ? grupos.grupos.filter((g) => llano(g.nombre).includes(q)) : [];
  const tareas = q
    ? [
        ...fichas.filter(tiene).map((f) => ({ id: f.id, titulo: f.title, donde: "dia" as const, dice: `Mío · ${enEspera(f) && f.sentBy ? `${primero(nombre(f.sentBy))} lo está revisando` : columna(f.col).nombre}` })),
        ...enviados.filter(tiene).map((e) => ({ id: e.id, titulo: e.title, donde: "equipo" as const, dice: `${primero(nombre(e.para))} · ${estadoParaMi(e)}` })),
        ...archivo.filter(tiene).map((f) => ({ id: f.id, titulo: f.title, donde: "archivo" as const, dice: "Mío · Archivado" })),
      ].slice(0, 8)
    : [];
  return (
    <dialog ref={caja} className="n-crear n-buscar" aria-label="Buscar" onClose={(e) => e.target === caja.current && alCerrar()} onClick={(e) => e.target === caja.current && caja.current?.close()}>
      <input
        autoFocus
        value={texto}
        placeholder="Buscar pendiente o persona"
        aria-label="Buscar pendiente o persona"
        autoComplete="off"
        enterKeyHint="search"
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) resultados.current?.querySelector("button")?.click();
        }}
      />
      <div className="n-res" ref={resultados}>
        {gente.map((p) => (
          <button type="button" key={p.id} onClick={() => alPersona(p.id)}>
            <Cara nombre={p.name} />
            <b>{p.name}</b>
          </button>
        ))}
        {deGrupo.map((g) => (
          <button type="button" key={g.id} onClick={() => alPersona(g.id)}>
            <CarasDeGrupo g={g} />
            <b>{g.nombre}</b>
          </button>
        ))}
        {tareas.map((t) => (
          <button type="button" key={t.id} onClick={() => alFicha(t.id, t.donde)}>
            <span>
              <b>{t.titulo}</b>
              <small>{t.dice}</small>
            </span>
          </button>
        ))}
        {q && !gente.length && !deGrupo.length && !tareas.length ? <p className="n-nada">Nada con ese nombre</p> : null}
      </div>
    </dialog>
  );
}
