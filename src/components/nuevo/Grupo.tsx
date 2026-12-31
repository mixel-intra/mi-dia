"use client";

// Los grupos (docs/02, sección 57): crear uno, su página y sus caras. Un grupo no lleva foto: se
// reconoce por su gente.

import { useState } from "react";
import { archivosDelChat } from "@/lib/tablero/chats";
import { enLista, LARGO_DE_GRUPO, nombreDelGrupo, type Grupo } from "@/lib/tablero/grupos";
import { leerMonito } from "@/lib/tablero/monito";
import { Cara, Icono } from "./iconos";
import { useMundo } from "./mundo";
import { Monito } from "./Monito";
import { CabezaPanel } from "./Panel";

/** Dos caras encimadas, sin la mía; en grande o en chico ocupan lo que una foto. */
export function CarasDeGrupo({ g }: { g: Grupo }) {
  const { nombre, yo, miFoto } = useMundo();
  const otros = g.miembros.filter((id) => id !== yo);
  const dos = [...otros, yo].slice(0, 2);
  return (
    <span className="n-caras" aria-hidden="true">
      {dos.map((id) => (
        <Cara key={id} nombre={nombre(id)} foto={id === yo ? miFoto : undefined} />
      ))}
    </span>
  );
}

/** Elegir gente: para un grupo nuevo o, con `g`, para agregar al que ya existe. */
export function PanelElegir({ g }: { g?: Grupo }) {
  const { personas, nombre, grupos, ir, volverA } = useMundo();
  const [escrito, setEscrito] = useState("");
  const [van, setVan] = useState<string[]>([]);
  const gente = personas.filter((p) => !g?.miembros.includes(p.id));
  const listo = van.length >= (g ? 1 : 2);
  const crear = () => {
    if (!listo) return;
    if (g) {
      grupos.agregar(g, van);
      volverA({ k: "grupo", id: g.id });
    } else ir({ k: "chat", id: grupos.crear(nombreDelGrupo(escrito, van.map(nombre)), van).id });
  };
  return (
    <form
      className="n-elegir"
      onSubmit={(e) => {
        e.preventDefault();
        crear();
      }}
    >
      <CabezaPanel titulo={g ? "Agregar personas" : "Nuevo grupo"} />
      {g ? null : (
        <input
          type="text"
          className="n-gnombre"
          value={escrito}
          maxLength={LARGO_DE_GRUPO}
          placeholder={van.length ? enLista(van.map(nombre)) : "Nombre del grupo"}
          aria-label="Nombre del grupo"
          autoComplete="off"
          onChange={(e) => setEscrito(e.target.value)}
        />
      )}
      <div className="n-sc" role="group" aria-label="Quiénes van">
        {gente.map((p) => (
          <button type="button" className="n-cv n-va" key={p.id} role="checkbox" aria-checked={van.includes(p.id)} onClick={() => setVan((l) => (l.includes(p.id) ? l.filter((x) => x !== p.id) : [...l, p.id]))}>
            <Cara nombre={p.name} />
            <strong>{p.name}</strong>
            <i>
              <Icono i="ok" />
            </i>
          </button>
        ))}
        {gente.length ? null : <p className="n-nada">Ya están todos</p>}
      </div>
      <div className="n-listo">
        <button className="n-bt si" disabled={!listo}>
          {g ? "Agregar" : "Crear grupo"}
        </button>
      </div>
    </form>
  );
}

export function PanelGrupo({ g }: { g: Grupo }) {
  const { yo, nombre, chat, gente, miMonito, miFoto, estaAqui, ocupado, ir, grupos, salirDelGrupo } = useMundo();
  // En junta también está despierto.
  const aqui = (id: string) => id === yo || estaAqui(id) || ocupado(id) !== "";
  const suyos = chat.filter((m) => m.otro === g.id);
  const archivos = archivosDelChat(suyos).length;
  const destacados = suyos.filter((m) => m.destacado).length;
  const todos = g.miembros.every(aqui);
  const fila = (texto: string, n: number, alAbrir: () => void) => (
    <button type="button" className="n-pfila" onClick={alAbrir}>
      <span>{texto}</span>
      <small>{n}</small>
      <Icono i="adelante" />
    </button>
  );
  return (
    <>
      <CabezaPanel titulo="" />
      <div className="n-sc n-degrupo">
        <div className={`n-monos${todos ? " todos" : ""}`} style={{ "--n": g.miembros.length } as React.CSSProperties}>
          {g.miembros.map((id) => (
            <span key={id} className={aqui(id) ? "" : "duerme"} title={`${id === yo ? "Tú" : nombre(id)}${aqui(id) ? "" : ", no está"}`}>
              {aqui(id) ? null : <small aria-hidden="true">z</small>}
              <Monito de={leerMonito(id === yo ? miMonito : gente[id]?.monito, id)} px={g.miembros.length > 6 ? 3 : 4} dormido={!aqui(id)} />
            </span>
          ))}
        </div>
        <input
          key={g.nombre}
          type="text"
          className="n-gnombre"
          defaultValue={g.nombre}
          maxLength={LARGO_DE_GRUPO}
          aria-label="Nombre del grupo"
          autoComplete="off"
          onBlur={(e) => {
            if (!e.target.value.trim()) e.target.value = g.nombre;
            grupos.nombrar(g, e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
        {archivos || destacados ? (
          <div className="n-pcaja">
            {archivos ? fila("Fotos y archivos", archivos, () => ir({ k: "archivos", id: g.id }, true)) : null}
            {destacados ? fila("Destacados", destacados, () => ir({ k: "destacados", id: g.id }, true)) : null}
          </div>
        ) : null}
        <div className="n-integra">
          {[...g.miembros.filter((id) => id !== yo), yo].map((id) =>
            id === yo ? (
              <div className="n-cv" key={id}>
                <Cara nombre={nombre(yo)} foto={miFoto} />
                <strong>Tú</strong>
              </div>
            ) : (
              <button type="button" className="n-cv" key={id} onClick={() => ir({ k: "persona", id }, true)}>
                <Cara nombre={nombre(id)} vivo />
                <strong>{nombre(id)}</strong>
              </button>
            ),
          )}
          <button type="button" className="n-cv n-agrega" onClick={() => ir({ k: "agregar", id: g.id }, true)}>
            <i>
              <Icono i="mas" />
            </i>
            <strong>Agregar personas</strong>
          </button>
        </div>
        <button type="button" className="n-sale" onClick={() => salirDelGrupo(g)}>
          Salir del grupo
        </button>
      </div>
    </>
  );
}
