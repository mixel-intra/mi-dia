"use client";

// Las páginas del panel que salen de los chats: el chat con alguien, sus pendientes contigo, los
// mensajes destacados y el archivo.

import { useEffect, useMemo, useRef, useState } from "react";
import { cuandoCorto, type Movimiento } from "@/lib/tablero/chats";
import { enEspera, esperaVistoBueno } from "@/lib/tablero/delegar";
import { paraCuando } from "@/lib/tablero/nuevo";
import type { Ficha } from "@/lib/tablero/tipos";
import { diaYMes } from "@/lib/tiempo/tiempo";
import { useMedio } from "../tablero/useGuardado";
import { CartaEnviada, CartaMia } from "./Carta";
import { enLista } from "@/lib/tablero/grupos";
import { ElegirReaccion, useVarios } from "./AccionesEnGrande";
import { CarasDeGrupo } from "./Grupo";
import { Menu } from "./Menu";
import { Cara, Icono, IconoEtiqueta } from "./iconos";
import { primero, useMundo } from "./mundo";
import { Acordeon, CabezaPanel, CabezaChat } from "./Panel";
import { useCuandoEstuvo } from "./PanelPersona";
import { Burbujas, Escribir, Estrella, useAlFondo } from "./Platica";

export function PanelChat({ otro }: { otro: string }) {
  const { yo, chat, nombre, corto, grupos, enviados, ir, pila, escribir, recien, irAMensaje, hacerPendiente } = useMundo();
  const g = grupos.grupo(otro);
  const [respuesta, setRespuesta] = useState<Movimiento | null>(null);
  const [foco, setFoco] = useState(0);
  const lista = useMemo(() => chat.filter((m) => m.otro === otro), [chat, otro]);
  const [marcados, setMarcados] = useState<ReadonlySet<string>>(new Set());
  const elegidos = lista.filter((m) => marcados.has(m.id));
  const n = elegidos.length;
  const soltar = () => setMarcados(new Set());
  const varios = useVarios(elegidos);
  const [mas, setMas] = useState<HTMLElement | null>(null);
  // Una ficha por persona.
  const deCuantos = new Set(elegidos.map((m) => m.autor)).size;
  useEffect(() => {
    if (!n) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector(".n-pop, dialog[open]")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setMarcados(new Set());
    };
    window.addEventListener("keydown", tecla, true);
    return () => window.removeEventListener("keydown", tecla, true);
  }, [n]);
  const rollo = useRef<HTMLDivElement>(null);
  const estuvo = useCuandoEstuvo(g ? "" : otro);
  useAlFondo(rollo, lista.length, pila.at(-1));
  const quien = corto(otro);
  const hay = enviados.some((e) => e.para === otro && esperaVistoBueno(e) && e.id !== recien);
  return (
    <>
      {g ? (
        <CabezaChat nombre={g.nombre} cara={<CarasDeGrupo g={g} />} estuvo={enLista([...g.miembros.filter((id) => id !== yo).map(nombre), "tú"])} titulo="Ver el grupo" alAbrir={() => ir({ k: "grupo", id: otro }, true)} />
      ) : (
      <CabezaChat nombre={nombre(otro)} cara={<Cara nombre={nombre(otro)} vivo />} estuvo={estuvo.dice} tono={estuvo.junta ? "j" : estuvo.aqui ? "si" : undefined} alAbrir={() => ir({ k: "persona", id: otro }, true)}>
        <button type="button" className="n-x" aria-label={`Pendientes con ${quien}${hay ? ", hay por revisar" : ""}`} title="Pendientes" onClick={() => ir({ k: "lista", id: otro }, true)}>
          <Icono i="lista" />
          {hay ? <i className="n-punto a" /> : null}
        </button>
      </CabezaChat>
      )}
      <div className="n-sc n-ch" role="log" ref={rollo}>
        <Burbujas
          lista={lista}
          otro={otro}
          conTitulo
          elige={{
            marcados,
            alAlternar: (m) =>
              setMarcados((antes) => {
                const s = new Set(antes);
                if (!s.delete(m.id)) s.add(m.id);
                return s;
              }),
          }}
          alBuscar={(m) => irAMensaje(m, true)}
          vacio={g ? "Empiecen la plática" : `Empieza la plática con ${quien}`}
          alResponder={(m) => {
            setRespuesta(m);
            setFoco((n) => n + 1);
          }}
        />
      </div>
      <div className={`n-abajo${n ? " elige" : ""}`}>
      <div inert={n > 0}>
      <Escribir
        placeholder={respuesta ? "Tu respuesta" : g ? "Escríbele al grupo" : `Escríbele a ${quien}`}
        respuesta={respuesta}
        alQuitarRespuesta={() => setRespuesta(null)}
        gente={g?.miembros.filter((id) => id !== yo)}
        foco={foco}
        alMandar={(m) => {
          setRespuesta(null);
          return escribir(otro, { ...m, respondeA: m.tras ? null : (respuesta?.id ?? null) });
        }}
      />
      </div>
      {n ? (
        <div className="n-elegidos" role="toolbar" aria-label="Lo seleccionado">
          <button type="button" className="n-x" aria-label="Dejar de seleccionar" title="Dejar de seleccionar" onClick={soltar}>
            <Icono i="x" />
          </button>
          <b role="status">
            {n} {n === 1 ? "mensaje" : "mensajes"}
          </b>
          <button
            type="button"
            className="n-hacer"
            onClick={() => {
              hacerPendiente(elegidos);
              soltar();
            }}
          >
            <Icono i="pendiente" />
            {deCuantos > 1 ? `Hacer ${deCuantos} pendientes` : "Hacer pendiente"}
          </button>
          <button
            type="button"
            className="n-x"
            aria-label="Más de lo seleccionado"
            title="Más"
            aria-haspopup="menu"
            onClick={(e) => {
              const b = e.currentTarget;
              setMas((x) => (x ? null : b));
            }}
          >
            <Icono i="puntos" />
          </button>
          {mas ? (
            <Menu
              ancla={mas}
              nombre="Lo seleccionado"
              caras
              alCerrar={() => setMas(null)}
              cabeza={
                <ElegirReaccion
                  puesta={varios.puesta}
                  alElegir={(r) => {
                    setMas(null);
                    varios.reaccionar(r);
                    soltar();
                  }}
                />
              }
              opciones={[
                {
                  ...varios.destacados,
                  icono: <Icono i="estrella" />,
                  alElegir: () => {
                    varios.destacados.alElegir();
                    soltar();
                  },
                },
              ]}
            />
          ) : null}
        </div>
      ) : null}
      </div>
    </>
  );
}

export function PanelPendientes({ otro }: { otro: string }) {
  const { nombre, enviados, fichas, recien, pedir } = useMundo();
  const quien = primero(nombre(otro));
  const suyas = enviados.filter((e) => e.para === otro);
  const revisar = (e: (typeof suyas)[number]) => esperaVistoBueno(e) || e.id === recien;
  const [alAbrir] = useState(() => suyas.some(revisar));
  const mias = fichas.filter((f) => f.sentBy === otro && (f.col !== "done" || enEspera(f)));
  const grupos = [
    { nombre: "Por revisar", lista: suyas.filter(revisar).map((e) => <CartaEnviada key={e.id} e={e} />), abierto: true },
    { nombre: `Lo hace ${quien}`, lista: suyas.filter((e) => e.col !== "done").map((e) => <CartaEnviada key={e.id} e={e} />), abierto: !alAbrir },
    { nombre: "Lo haces tú", lista: mias.map((f) => <CartaMia key={f.id} f={f} />), abierto: false },
    { nombre: "Terminado", lista: suyas.filter((e) => e.col === "done" && !revisar(e)).map((e) => <CartaEnviada key={e.id} e={e} />), abierto: false },
  ].filter((g) => g.lista.length);
  return (
    <>
      <CabezaPanel titulo={`Pendientes con ${quien}`}>
        <button type="button" className="n-x" aria-label={`Pedirle algo a ${quien}`} title={`Pedirle algo a ${quien}`} onClick={() => pedir(otro)}>
          <Icono i="mas" />
        </button>
      </CabezaPanel>
      <div className="n-sc">
        {grupos.map((g) => (
          <Acordeon key={g.nombre} nombre={g.nombre} resumen={String(g.lista.length)} abierto={g.abierto || grupos.length === 1}>
            <div className="n-gr" role="list">{g.lista}</div>
          </Acordeon>
        ))}
        {grupos.length ? null : <p className="n-nada n-suelta">Nada entre ustedes por ahora</p>}
      </div>
    </>
  );
}

/** `otro`: solo lo que hay con esa persona. */
export function PanelDestacados({ otro }: { otro?: string }) {
  const { chat, nombre, corto, grupos, yo, zona, hoy, irAMensaje, destacar } = useMundo();
  const conDedo = useMedio("(hover: none)");
  const lista = chat.filter((m) => m.destacado && (!otro || m.otro === otro)).reverse();
  return (
    <>
      <CabezaPanel titulo="Destacados" />
      <div className="n-sc">
        <div className="n-gr">
          {lista.map((m) => (
            <div className="n-ds" key={m.id}>
              <button type="button" className="n-ir" onClick={() => irAMensaje(m, true)}>
                <small>
                  {m.autor === yo ? `Tú, a ${corto(m.otro)}` : grupos.grupo(m.otro) ? `${primero(nombre(m.autor))}, en ${nombre(m.otro)}` : nombre(m.otro)} · {cuandoCorto(m.at, zona, hoy)}
                </small>
                <p>{m.texto}</p>
                {m.titulo ? <small>{m.titulo}</small> : null}
              </button>
              <Estrella m={m} alTocar={() => destacar(m)} />
            </div>
          ))}
          {lista.length ? null : <p className="n-nada">{conDedo ? "Deja presionado un mensaje para guardarlo aquí." : "Pasa el cursor por un mensaje, abre los tres puntos y elige Destacar."}</p>}
        </div>
      </div>
    </>
  );
}

export function PanelArchivo() {
  const { archivo, nombre, porId, ir, sacarDelArchivo } = useMundo();
  return (
    <>
      <CabezaPanel titulo="Archivo" />
      <div className="n-sc">
        <div className="n-gr">
          {archivo.map((f) => (
            <div className="n-ds" key={f.id}>
              <button type="button" className="n-ir" onClick={() => ir({ k: "guardada", id: f.id }, true)}>
                <p>{f.title}</p>
                <small>{[f.dueOn && diaYMes(f.dueOn), f.sentBy && `De ${primero(nombre(f.sentBy))}`, f.tagId && porId.get(f.tagId)?.name].filter(Boolean).join(" · ")}</small>
              </button>
              <button type="button" className="n-fav" aria-label="Sacar del archivo" title="Sacar del archivo" onClick={() => sacarDelArchivo(f)}>
                <Icono i="regresa" />
              </button>
            </div>
          ))}
          {archivo.length ? null : <p className="n-nada">Aquí queda lo que archives</p>}
        </div>
      </div>
    </>
  );
}

/** Una ficha archivada: se lee; para cambiarla hay que sacarla. */
export function PanelGuardada({ f }: { f: Ficha }) {
  const { nombre, porId, hoy, sacarDelArchivo } = useMundo();
  const etiqueta = f.tagId ? porId.get(f.tagId) : undefined;
  return (
    <>
      <CabezaPanel titulo="Archivo" callado />
      <div className="n-sc">
        <div className="n-fi">
          <h3 className="n-titulo">{f.title}</h3>
          <button type="button" className="n-bt" onClick={() => sacarDelArchivo(f)}>
            Sacar del archivo
          </button>
        </div>
        <div className="n-da">
          {f.sentBy ? (
            <div className="n-dato">
              <span>Lo pidió</span>
              <span className="n-val">
                <Cara nombre={nombre(f.sentBy)} chica />
                {nombre(f.sentBy)}
              </span>
            </div>
          ) : null}
          {f.dueOn ? (
            <div className="n-dato">
              <span>Para</span>
              <span className="n-val">{paraCuando(f.dueOn, hoy).texto.replace(/^Era para (el )?/, "")}</span>
            </div>
          ) : null}
          {etiqueta ? (
            <div className="n-dato">
              <span>Etiqueta</span>
              <span className="n-val">
                <IconoEtiqueta etiqueta={etiqueta} />
                {etiqueta.name}
              </span>
            </div>
          ) : null}
          {f.notes ? <p className="n-leida">{f.notes}</p> : null}
        </div>
      </div>
    </>
  );
}
