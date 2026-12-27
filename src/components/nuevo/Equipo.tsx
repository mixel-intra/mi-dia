"use client";

// Equipo: una columna por persona, con lo que le pediste. Primero quien te necesita. Si no caben
// todas, las demás esperan en «Más personas».

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { llano, loQueHace, ordenDelEquipo, repartoDelEquipo, traerAlFrente, ultimaLinea, atrasado, type FiltroEquipo } from "@/lib/tablero/chats";
import { esperaVistoBueno } from "@/lib/tablero/delegar";
import { useMedio } from "../tablero/useGuardado";
import { CartaEnviada } from "./Carta";
import { Cara, Icono } from "./iconos";
import { primero, useMundo } from "./mundo";

interface Props {
  etiqueta: string | null;
  filtro: FiltroEquipo;
  /** Le acabo de pedir algo a esta persona: que se vea. */
  traer: { persona: string; n: number } | null;
}

export function Equipo({ etiqueta, filtro, traer }: Props) {
  const { personas, enviados, chat, hoy, recien, nombre, yo, pila, ir, pedir } = useMundo();
  const clave = `${filtro}|${etiqueta ?? ""}`;
  const sinLeerAhora = () => new Set(chat.filter((m) => m.sinLeer && m.fichaId).map((m) => m.fichaId!));
  // Lo que traía mensaje sube; al leerlo no se mueve de donde está.
  const [conMensaje, setConMensaje] = useState(() => ({ clave, ids: sinLeerAhora() }));
  if (conMensaje.clave !== clave) setConMensaje({ clave, ids: sinLeerAhora() });
  const opciones = { hoy, etiqueta, filtro, recien, conMensaje: conMensaje.ids };
  const caja = useRef<HTMLElement>(null);
  const [ancho, setAncho] = useState(0);
  const telefono = useMedio("(max-width: 700px)");
  useLayoutEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => setAncho(el.clientWidth - 52);
    medir();
    const o = new ResizeObserver(medir);
    o.observe(el);
    return () => o.disconnect();
  }, []);

  // El orden se queda quieto mientras se mira; se rehace al cambiar el filtro.
  const calcular = () => ordenDelEquipo(personas, enviados, chat, opciones);
  const [orden, setOrden] = useState(() => ({ clave, lista: calcular(), n: traer?.n ?? 0 }));
  const con = (lista: readonly string[]) => {
    const hay = calcular();
    return [...lista.filter((p) => hay.includes(p)), ...hay.filter((p) => !lista.includes(p))];
  };
  const todos = orden.clave === clave ? con(orden.lista) : calcular();
  const { visibles, columna } = repartoDelEquipo(todos.length, ancho, telefono);
  if (orden.clave !== clave) setOrden({ clave, lista: todos, n: orden.n });
  else if (traer && traer.n !== orden.n && todos.includes(traer.persona)) setOrden({ clave, lista: traerAlFrente(todos, traer.persona, visibles), n: traer.n });

  const [busca, setBusca] = useState<string | null>(null);
  const cima = pila.at(-1);
  const resto = todos.slice(visibles);
  return (
    <main className="n-tablero n-equipo" ref={caja} aria-label="Equipo" style={{ "--cw": telefono ? "84vw" : `${columna}px` } as CSSProperties}>
      {ancho
        ? todos.slice(0, visibles).map((p, i) => {
            const ultimo = chat.filter((m) => m.otro === p && m.tipo === "mensaje" && !m.fichaId).at(-1);
            const quien = primero(nombre(p));
            return (
              <section className="n-persona" key={p} aria-label={nombre(p)} style={{ "--i": i } as CSSProperties}>
                <div className="n-per">
                  <button type="button" className={`n-hd${cima?.id === p ? " on" : ""}`} title={`Chat con ${quien}`} onClick={() => ir({ k: "chat", id: p })}>
                    <Cara nombre={nombre(p)} />
                    <span>
                      <strong>{quien}</strong>
                      <span className="n-lin">
                        <Icono i="burbuja" />
                        <span className="tx">{ultimo ? ultimaLinea(ultimo, yo, nombre(p)) : "Chat"}</span>
                      </span>
                    </span>
                  </button>
                  <button type="button" className="n-x" aria-label={`Pedirle algo a ${quien}`} title={`Pedirle algo a ${quien}`} onClick={() => pedir(p)}>
                    <Icono i="mas" />
                  </button>
                </div>
                <div className="n-rollo" role="list">
                  {loQueHace(enviados, p, opciones).map((e) => (
                    <CartaEnviada key={e.id} e={e} />
                  ))}
                </div>
              </section>
            );
          })
        : null}
      {ancho && resto.length ? (
        <section className="n-persona n-resto" aria-label="Más personas" style={{ "--i": visibles } as CSSProperties}>
          <div className="n-ct">
            {busca === null ? (
              <>
                <h2>Más personas</h2>
                <small>{resto.length}</small>
                <button type="button" className="n-x" aria-label="Buscar persona" title="Buscar persona" onClick={() => setBusca("")}>
                  <Icono i="lupa" />
                </button>
              </>
            ) : (
              <label className="n-bus">
                <Icono i="lupa" />
                <input
                  autoFocus
                  value={busca}
                  placeholder="Buscar"
                  aria-label="Buscar persona"
                  autoComplete="off"
                  onChange={(e) => setBusca(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.closest("section")?.querySelector<HTMLElement>(".n-cv")?.click();
                    if (e.key !== "Escape") return;
                    e.stopPropagation();
                    setBusca(null);
                  }}
                />
                <button type="button" className="n-x" aria-label="Cerrar búsqueda" onClick={() => setBusca(null)}>
                  <Icono i="x" />
                </button>
              </label>
            )}
          </div>
          <div className="n-rollo">
            {resto
              .filter((p) => llano(nombre(p)).includes(llano(busca ?? "")))
              .map((p) => {
                const suyas = loQueHace(enviados, p, opciones);
                const revisar = suyas.filter(esperaVistoBueno).length;
                const tarde = suyas.filter((e) => atrasado(e, hoy)).length;
                return (
                  <button
                    type="button"
                    className="n-cv"
                    key={p}
                    title={`Ver los pendientes de ${primero(nombre(p))}`}
                    onClick={() => {
                      setBusca(null);
                      setOrden({ ...orden, lista: traerAlFrente(todos, p, visibles) });
                    }}
                  >
                    <Cara nombre={nombre(p)} />
                    <span>
                      <strong>{primero(nombre(p))}</strong>
                      <span className="n-lin">
                        {revisar ? (
                          <span className="a">{revisar} por revisar</span>
                        ) : tarde ? (
                          <span className="r">
                            {tarde} {tarde === 1 ? "atrasado" : "atrasados"}
                          </span>
                        ) : (
                          `${suyas.length} ${suyas.length === 1 ? "pendiente" : "pendientes"}`
                        )}
                      </span>
                    </span>
                  </button>
                );
              })}
          </div>
        </section>
      ) : null}
      {todos.length ? null : <p className="n-nada">{filtro || etiqueta ? "Nada con este filtro" : "Aquí ves lo que le pides a tu equipo"}</p>}
    </main>
  );
}

/** «Todos», «Por revisar 2», «Atrasados 1»: solo salen si hay algo que filtrar. */
export function FiltrosEquipo({ filtro, alElegir }: { filtro: FiltroEquipo; alElegir: (f: FiltroEquipo) => void }) {
  const { enviados, recien, hoy } = useMundo();
  const revisar = enviados.filter((e) => esperaVistoBueno(e) && e.id !== recien).length;
  const tarde = enviados.filter((e) => atrasado(e, hoy)).length;
  const caja = useRef<HTMLDivElement>(null);
  if (!revisar && !tarde && !filtro) return null;
  const opciones: [FiltroEquipo, string, number][] = [
    ["", "Todos", 1],
    ["revisar", `Por revisar ${revisar}`, revisar],
    ["atrasados", `Atrasados ${tarde}`, tarde],
  ];
  return (
    <div className="n-seg" role="group" aria-label="Filtrar equipo" ref={caja}>
      <Pastilla de='[aria-pressed="true"]' clave={`${filtro}${revisar}${tarde}`} />
      {opciones
        .filter(([f, , n]) => n || f === filtro)
        .map(([f, texto]) => (
          <button type="button" key={f} aria-pressed={f === filtro} onClick={() => alElegir(f)}>
            {texto}
          </button>
        ))}
    </div>
  );
}

/** El fondo del botón elegido, que se desliza al siguiente. */
export function Pastilla({ de, clave }: { de: string; clave: string }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const p = ref.current;
    const padre = p?.parentElement;
    if (!p || !padre) return;
    const poner = () => {
      const a = padre.querySelector<HTMLElement>(de);
      p.hidden = !a;
      if (!a) return;
      Object.assign(p.style, { width: `${a.offsetWidth}px`, height: `${a.offsetHeight}px`, transform: `translate(${a.offsetLeft}px, ${a.offsetTop}px)` });
    };
    poner();
    const o = new ResizeObserver(poner);
    o.observe(padre);
    return () => o.disconnect();
  }, [de, clave]);
  return <i className="n-pill" ref={ref} aria-hidden="true" />;
}
