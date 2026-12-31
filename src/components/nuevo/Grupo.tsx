"use client";

// Los grupos (docs/02, sección 57): crear uno, su página y sus caras. Sin foto,
// se reconoce por su gente.

import { useRef, useState } from "react";
import { archivosDelChat } from "@/lib/tablero/chats";
import { COMO_ESTA, DIAS_DE_HISTORIAL, enLista, LARGO_DE_GRUPO, nombreDelGrupo, type Grupo } from "@/lib/tablero/grupos";
import { conParte, EXTRA, leerMonito, type Monito as TipoMonito } from "@/lib/tablero/monito";
import { recortarFoto } from "../tablero/Configuracion";
import { Cara, Icono } from "./iconos";
import { useMundo } from "./mundo";
import { Menu } from "./Menu";
import { Monito } from "./Monito";
import { CabezaPanel } from "./Panel";

/** Su foto o dos caras encimadas, sin la mía; en grande o en chico ocupan lo que una foto. */
export function CarasDeGrupo({ g }: { g: Grupo }) {
  const { nombre, yo, miFoto } = useMundo();
  if (g.foto) return <Cara nombre={g.nombre} foto={g.foto} />;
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
        {g ? <p>Verán los últimos {DIAS_DE_HISTORIAL} días</p> : null}
        <button className="n-bt si" disabled={!listo}>
          {g ? "Agregar" : "Crear grupo"}
        </button>
      </div>
    </form>
  );
}

/** En no molestar trae audífonos. */
const conSus = (m: TipoMonito, como: string) => (como === COMO_ESTA.calma ? conParte(m, EXTRA, 4) : m);

export function PanelGrupo({ g }: { g: Grupo }) {
  const { yo, nombre, chat, gente, miMonito, miFoto, estaAqui, ocupado, ir, grupos, salirDelGrupo, alError } = useMundo();
  const [ancla, setAncla] = useState<HTMLElement | null>(null);
  const archivo = useRef<HTMLInputElement>(null);
  const [tocado, setTocado] = useState("");
  /** Cómo está, en corto; la hora va en su renglón. */
  const como = (id: string) => ocupado(id).split(" hasta ")[0] || (aqui(id) ? "Disponible" : "No está");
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
            <button
              type="button"
              key={id}
              className={`${!aqui(id) ? "duerme" : ocupado(id) ? "mesa" : ""}${tocado === id ? " ve" : ""}`}
              aria-label={`${id === yo ? "Tú" : nombre(id)}: ${como(id)}`}
              onClick={() => setTocado((x) => (x === id ? "" : id))}
              onBlur={() => setTocado("")}
            >
              <b aria-hidden="true">
                {aqui(id) ? <i className={ocupado(id) ? "no" : undefined} /> : null}
                {como(id)}
              </b>
              {aqui(id) ? null : <small aria-hidden="true">z</small>}
              {como(id) === COMO_ESTA.junta ? <em aria-hidden="true" /> : null}
              <Monito de={conSus(leerMonito(id === yo ? miMonito : gente[id]?.monito, id), como(id))} px={g.miembros.length > 6 ? 3 : 4} pose={!aqui(id) ? "duerme" : ocupado(id) ? "mesa" : "pie"} />
            </button>
          ))}
        </div>
        <div className="n-gfoto">
          <CarasDeGrupo g={g} />
          <button
            type="button"
            aria-label={g.foto ? "Cambiar o quitar la foto del grupo" : "Poner foto al grupo"}
            title={g.foto ? "Cambiar foto" : "Poner foto"}
            aria-haspopup={g.foto ? "menu" : undefined}
            onClick={(e) => {
              const b = e.currentTarget;
              if (g.foto) setAncla((x) => (x ? null : b));
              else archivo.current?.click();
            }}
          >
            <i>
              <Icono i="camara" />
            </i>
          </button>
        </div>
        <input
          ref={archivo}
          type="file"
          accept="image/*"
          hidden
          aria-label="Foto del grupo"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) recortarFoto(f).then((foto) => grupos.ponerFoto(g, foto), () => alError("No se pudo leer esa imagen."));
          }}
        />
        {ancla ? (
          <Menu
            ancla={ancla}
            nombre="Foto del grupo"
            alCerrar={() => setAncla(null)}
            opciones={[
              { texto: "Cambiar foto", icono: <Icono i="camara" />, alElegir: () => archivo.current?.click() },
              { texto: "Quitar foto", icono: <Icono i="basura" />, mal: true, alElegir: () => grupos.ponerFoto(g, null) },
            ]}
          />
        ) : null}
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
                <span>
                  <strong>Tú</strong>
                  {ocupado(id) ? <small className="j">{ocupado(id)}</small> : null}
                </span>
              </div>
            ) : (
              <button type="button" className="n-cv" key={id} onClick={() => ir({ k: "persona", id }, true)}>
                <Cara nombre={nombre(id)} vivo />
                <span>
                  <strong>{nombre(id)}</strong>
                  {ocupado(id) ? <small className="j">{ocupado(id)}</small> : null}
                </span>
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
