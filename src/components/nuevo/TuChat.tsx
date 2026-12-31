"use client";

// Tu chat (docs/02, sección 53): lo que me mando a mí y sus temas. Se toca un mensaje para elegirlo;
// con algo elegido, los tres puntos de abajo hacen lo mismo que los del mensaje, con todos juntos.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type DragEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { archivosDelChat, citaDe, seEdita, type Movimiento } from "@/lib/tablero/chats";
import { textoDeArchivo, type Archivo } from "@/lib/tablero/adjuntos";
import { columna } from "@/lib/tablero/tipos";
import { enColumnas, enNotas, enUnRenglon, hallarTemas, LARGO_DE_TEMA, limpiarTema, listaDe, temaEnComun, type Nota, type Tema } from "@/lib/tablero/tu-chat";
import { useMedio } from "../tablero/useGuardado";
import { ArchivoEnMensaje, ConLigas, LigaEnMensaje } from "./Adjuntos";
import { Cara, Claude, Icono } from "./iconos";
import { CALMAS, dichoHasta, enCalma } from "@/lib/tablero/grupos";
import { Menu, type Opcion } from "./Menu";
import { useMundo } from "./mundo";
import { ElegirReaccion, useVarios } from "./AccionesEnGrande";
import { CabezaTuya } from "./Panel";
import { Acciones, Cita, EditarAqui, Escribir, Reacciones, useAlFondo, Voz } from "./Platica";
import { Visor } from "./Visor";

/** Lo que se arrastra a un tema: ids separados por comas. */
const NOTAS = "application/x-mi-dia-notas";

// ── En la lista de chats ──

/** El primer renglón soy yo; al abrirlo salen lo que destaqué, «No molestar» y mis temas. */
export function Tuyo() {
  const { chat, yo, nombre, miFoto, pila, ir, tuyo, grupos, zona, hoy } = useMundo();
  // Siempre entra recogido: el buscador y los temas salen solo si los abro.
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState("");
  const [encima, setEncima] = useState<string | null>(null);
  const [calmas, setCalmas] = useState<HTMLElement | null>(null);
  const destacados = chat.filter((m) => m.destacado).length;
  const calma = enCalma(grupos.lado, new Date().getTime()) ? grupos.lado.calmaHasta : null;
  const cima = pila.at(-1);
  const notas = chat.filter((m) => m.otro === yo);
  const ultima = notas.at(-1);
  const { lista, nuevo } = hallarTemas(tuyo.temas, texto);
  const irATema = (t: Tema) => {
    setTexto("");
    ir({ k: "tema", id: t.id });
  };
  return (
    // Con un mensaje en la mano se abre solo, para poder soltarlo en un tema.
    <div className="n-tuyo" onDragEnter={(e) => e.dataTransfer.types.includes(NOTAS) && setAbierto(true)}>
      <div className={`n-tu${pila.some((p) => p.k === "chat" && p.id === yo) ? " on" : ""}`}>
        <button type="button" className="n-cv" onClick={() => ir({ k: "chat", id: yo })}>
          <Cara nombre={nombre(yo)} foto={miFoto} />
          <span>
            <strong>Tú</strong>
            <span className="n-lin">
              <span className="tx">{ultima ? enUnRenglon(ultima) : "Mándate algo"}</span>
            </span>
          </span>
        </button>
        <button type="button" className="n-x n-dobla" aria-label={abierto ? "Cerrar lo mío" : "Ver lo mío"} aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
          <Icono i="abajo" />
        </button>
      </div>
      <div className={`n-ple${abierto ? " si" : ""}`} inert={!abierto}>
        <div className="n-temas">
          <button type="button" className="n-tm" aria-current={cima?.k === "destacados" && !cima.id ? "true" : undefined} onClick={() => ir({ k: "destacados", id: "" })}>
            <Icono i="estrella" />
            <span>Destacados</span>
            <small>{destacados || ""}</small>
          </button>
          {grupos.hay ? (
            <button
              type="button"
              className="n-tm"
              aria-pressed={calma !== null}
              aria-haspopup={calma ? undefined : "menu"}
              onClick={(e) => {
                const b = e.currentTarget;
                if (calma) grupos.calmar(null);
                else setCalmas((x) => (x ? null : b));
              }}
            >
              <Icono i="mudo" />
              <span>No molestar</span>
              <small>{calma ? dichoHasta(calma, zona, hoy) : ""}</small>
            </button>
          ) : null}
          {calmas ? <Menu ancla={calmas} nombre="No molestar" alCerrar={() => setCalmas(null)} opciones={CALMAS.map((c) => ({ texto: c.texto, alElegir: () => grupos.calmar(c.id) }))} /> : null}
          <label className="n-busca">
            <Icono i="lupa" />
            <input
              value={texto}
              placeholder={tuyo.temas.length ? "Buscar tema" : "Nuevo tema"}
              aria-label="Buscar o crear tema"
              autoComplete="off"
              maxLength={LARGO_DE_TEMA}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing && texto.trim()) {
                  if (lista[0]) irATema(lista[0]);
                  else if (nuevo) irATema(tuyo.crearTema(nuevo));
                }
                if (e.key !== "Escape" || !texto) return;
                e.stopPropagation();
                setTexto("");
              }}
            />
          </label>
          <div className="n-tms">
            {lista.map((t) => (
              <button
                type="button"
                key={t.id}
                className={`n-tm${encima === t.id ? " cae" : ""}`}
                title={t.nombre}
                aria-current={cima?.k === "tema" && cima.id === t.id ? "true" : undefined}
                onClick={() => irATema(t)}
                onDragOver={(e) => {
                  if (!e.dataTransfer.types.includes(NOTAS)) return;
                  e.preventDefault();
                  if (encima !== t.id) setEncima(t.id);
                }}
                onDragLeave={() => setEncima(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setEncima(null);
                  tuyo.ponerTema(e.dataTransfer.getData(NOTAS).split(",").filter(Boolean), t);
                }}
              >
                <span>{t.nombre}</span>
                <small>{notas.filter((m) => m.tema === t.id).length || ""}</small>
              </button>
            ))}
            {nuevo ? (
              <button type="button" className="n-tm n-crea" onClick={() => irATema(tuyo.crearTema(nuevo))}>
                <Icono i="mas" />
                <span>Crear tema «{nuevo}»</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Elegir tema ──

interface PropsTemas {
  ancla: HTMLElement;
  nombre: string;
  actual: string | null;
  /** La primera opción: ver todo. */
  todo?: () => void;
  /** Quitar el tema: cómo se llama y qué hace. */
  quitar?: { dice: string; alHacer: () => void };
  alElegir: (t: Tema) => void;
  alCerrar: () => void;
}

function MenuTemas({ ancla, nombre, actual, todo, quitar, alElegir, alCerrar }: PropsTemas) {
  const { tuyo } = useMundo();
  const [texto, setTexto] = useState("");
  const campo = useRef<HTMLInputElement>(null);
  const { lista, nuevo } = hallarTemas(texto ? tuyo.temas : [...tuyo.temas].sort((a, b) => Number(b.id === actual) - Number(a.id === actual)), texto);
  // Con el dedo no: el teclado taparía los temas.
  useEffect(() => {
    if (window.matchMedia("(hover: hover)").matches) campo.current?.focus({ preventScroll: true });
  }, []);
  const opciones = [
    ...(todo && !texto ? [{ texto: "Todo", puesta: actual === null, alElegir: todo }] : []),
    ...lista.map((t) => ({ texto: t.nombre, puesta: t.id === actual, alElegir: () => alElegir(t) })),
    ...(nuevo ? [{ texto: `Crear tema «${nuevo}»`, icono: <Icono i="mas" />, alElegir: () => alElegir(tuyo.crearTema(nuevo)) }] : []),
  ];
  return (
    <Menu
      ancla={ancla}
      nombre={nombre}
      clase="temas"
      alCerrar={alCerrar}
      opciones={opciones}
      cabeza={
        <label className="n-busca">
          <Icono i="lupa" />
          <input
            ref={campo}
            value={texto}
            placeholder={tuyo.temas.length ? "Buscar tema" : "Nuevo tema"}
            aria-label="Buscar o crear tema"
            autoComplete="off"
            maxLength={LARGO_DE_TEMA}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.nativeEvent.isComposing || !texto.trim()) return;
              e.preventDefault();
              alCerrar();
              opciones[0]?.alElegir();
            }}
          />
        </label>
      }
      pie={
        quitar && !texto ? (
          <button
            type="button"
            className="n-quita"
            onClick={() => {
              alCerrar();
              quitar.alHacer();
            }}
          >
            {quitar.dice}
          </button>
        ) : undefined
      }
    />
  );
}

// ── La página ──

/** Mi chat completo o, con `tema`, solo lo de ese tema en un mural. */
export function TuChat({ tema }: { tema?: Tema }) {
  const { chat, yo, nombre, miFoto, escribir, ir, tuyo, destacar, reaccionar } = useMundo();
  const notas = useMemo(() => chat.filter((m) => m.otro === yo && (!tema || m.tema === tema.id)), [chat, yo, tema]);
  const [marcados, setMarcados] = useState<ReadonlySet<string>>(new Set());
  // Lo que se eliminó o se fue a otro tema ya no cuenta.
  const elegidos = notas.filter((m) => marcados.has(m.id));
  const [menu, setMenu] = useState<{ ancla: HTMLElement; cual: "ir" | "tema" | "varios" } | { ancla: HTMLElement; cual: "mas"; m: Movimiento; todo?: boolean } | { ancla: HTMLElement; cual: "caras"; m: Movimiento } | { ancla: HTMLElement; cual: "poner"; ids: string[] } | null>(null);
  const [respuesta, setRespuesta] = useState<Movimiento | null>(null);
  const [corrige, setCorrige] = useState<string | null>(null);
  const [foco, setFoco] = useState(0);
  const [renombra, setRenombra] = useState(false);
  const [viendo, setViendo] = useState<Archivo | null>(null);
  const ids = elegidos.map((m) => m.id);
  const hay = ids.length > 0;
  const soltar = () => setMarcados(new Set());
  const alternar = (m: Movimiento) => {
    if (m.id.startsWith("tmp-")) return;
    setMarcados((antes) => {
      const s = new Set(antes);
      if (!s.delete(m.id)) s.add(m.id);
      return s;
    });
  };
  const hacer = (f: (ids: string[]) => void) => {
    f(ids);
    soltar();
  };
  const textoElegido = useRef("");
  useEffect(() => {
    textoElegido.current = elegidos.filter((m) => m.voz === null && !(m.archivo && m.texto === textoDeArchivo(m.archivo))).map((m) => m.texto).join("\n");
  });
  useEffect(() => {
    if (!hay) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector(".n-pop, dialog[open]")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setMarcados(new Set());
    };
    // Se arrastran, así que su texto no se puede seleccionar: copiar copia lo elegido.
    const copiar = (e: ClipboardEvent) => {
      if (window.getSelection()?.toString() || !textoElegido.current) return;
      e.preventDefault();
      e.clipboardData?.setData("text/plain", textoElegido.current);
    };
    window.addEventListener("keydown", tecla, true);
    document.addEventListener("copy", copiar);
    return () => {
      window.removeEventListener("keydown", tecla, true);
      document.removeEventListener("copy", copiar);
    };
  }, [hay]);

  const responder = (m: Movimiento) => {
    setCorrige(null);
    setRespuesta(m);
    setFoco((x) => x + 1);
  };
  /** Los tres puntos. Con `todo`, también lo que en los demás va a un lado; en grande no se elige ni se corrige. */
  const opcionesDe = (m: Movimiento, ancla: HTMLElement | null, todo = false): Opcion[] => [
    ...(todo ? [{ texto: "Responder", icono: <Icono i="regresa" />, alElegir: () => responder(m) }] : []),
    { texto: m.destacado ? "Quitar de destacados" : "Destacar", icono: <Icono i="estrella" />, alElegir: () => destacar(m) },
    ...(ancla ? [{ texto: m.tema ? "Cambiar tema" : "Poner tema", icono: <Icono i="etiqueta" />, alElegir: () => setMenu({ ancla, cual: "poner", ids: [m.id] }) }] : []),
    { texto: "Hacer pendiente", icono: <Icono i="pendiente" />, alElegir: () => tuyo.hacerPendiente([m.id]) },
    ...(ancla && seEdita(m) ? [{ texto: "Editar", icono: <Icono i="lapiz" />, alElegir: () => setCorrige(m.id) }] : []),
    ...(ancla ? [{ texto: "Seleccionar", icono: <Icono i="ok" />, alElegir: () => setMarcados(new Set([m.id])) }] : []),
    { texto: "Eliminar", icono: <Icono i="basura" />, mal: true, alElegir: () => tuyo.eliminar([m.id]) },
  ];
  const lista = {
    notas,
    marcados,
    hay,
    corrige,
    alCerrar: () => setCorrige(null),
    tema,
    alAlternar: alternar,
    alSoltar: soltar,
    alVer: setViendo,
    alResponder: responder,
    alReaccionar: (ancla: HTMLElement, m: Movimiento) => setMenu((x) => (x ? null : { ancla, cual: "caras", m })),
    alMas: (ancla: HTMLElement, m: Movimiento, todo?: boolean) => setMenu((x) => (x ? null : { ancla, cual: "mas", m, todo })),
  };
  // A quiénes se les pone tema, y el que ya tienen.
  const aTema = menu?.cual === "poner" ? notas.filter((m) => menu.ids.includes(m.id)) : [];
  const comun = temaEnComun(aTema);
  const suTema = comun ? tuyo.temas.find((t) => t.id === comun) : undefined;
  const ponerTema = (t: Tema | null) => {
    tuyo.ponerTema(aTema.map((m) => m.id), t);
    soltar();
  };
  const n = ids.length;
  const varios = useVarios(elegidos);
  return (
    <>
      <CabezaTuya
        cara={tema ? null : <Cara nombre={nombre(yo)} foto={miFoto} />}
        titulo={tema?.nombre ?? "Tú"}
        alTocar={(ancla) => setMenu((x) => (x ? null : { ancla, cual: "ir" }))}
        editor={tema && renombra ? <Renombrar tema={tema} alCerrar={() => setRenombra(false)} /> : null}
      >
        {tema ? (
          <button type="button" className="n-x" aria-label="Más del tema" title="Más" aria-haspopup="menu" onClick={(e) => {
            const ancla = e.currentTarget;
            setMenu((x) => (x ? null : { ancla, cual: "tema" }));
          }}>
            <Icono i="puntos" />
          </button>
        ) : null}
      </CabezaTuya>
      {tema ? <Mural {...lista} /> : <Hilo {...lista} />}
      <div className={`n-abajo${hay ? " elige" : ""}`}>
        <div inert={hay}>
          <Escribir placeholder={tema ? `Mándate algo de ${tema.nombre}` : "Mándate algo"} respuesta={respuesta}
            alQuitarRespuesta={() => setRespuesta(null)}
            foco={foco}
            alMandar={(m) => {
              setRespuesta(null);
              return escribir(yo, { ...m, tema: tema?.id ?? null, respondeA: m.tras ? null : (respuesta?.id ?? null) });
            }}
          />
        </div>
        {hay ? (
          <div className="n-elegidos" role="toolbar" aria-label="Lo seleccionado">
            <button type="button" className="n-x" aria-label="Dejar de seleccionar" title="Dejar de seleccionar" onClick={soltar}>
              <Icono i="x" />
            </button>
            <b role="status">
              {n}
              <span> {n === 1 ? "mensaje" : "mensajes"}</span>
            </b>
            <button type="button" className="n-x" aria-label="Más de lo seleccionado" title="Más" aria-haspopup="menu" onClick={(e) => {
              const ancla = e.currentTarget;
              setMenu((x) => (x ? null : { ancla, cual: "varios" }));
            }}>
              <Icono i="puntos" />
            </button>
          </div>
        ) : null}
      </div>
      {menu?.cual === "ir" ? (
        <MenuTemas ancla={menu.ancla} nombre="Mis temas" actual={tema?.id ?? null} todo={() => ir({ k: "chat", id: yo })} alElegir={(t) => ir({ k: "tema", id: t.id })} alCerrar={() => setMenu(null)} />
      ) : null}
      {menu?.cual === "poner" ? (
        <MenuTemas
          ancla={menu.ancla}
          nombre="Poner tema"
          actual={comun}
          quitar={aTema.some((m) => m.tema) ? { dice: suTema ? `Quitar de ${suTema.nombre}` : "Quitar tema", alHacer: () => ponerTema(null) } : undefined}
          alElegir={ponerTema}
          alCerrar={() => setMenu(null)}
        />
      ) : null}
      {menu?.cual === "varios" ? (
        <Menu
          ancla={menu.ancla}
          nombre="Lo seleccionado"
          caras
          alCerrar={() => setMenu(null)}
          cabeza={
            <ElegirReaccion
              puesta={varios.puesta}
              alElegir={(r) => {
                setMenu(null);
                varios.reaccionar(r);
                soltar();
              }}
            />
          }
          opciones={[
            { ...varios.destacados, icono: <Icono i="estrella" />, alElegir: () => hacer(varios.destacados.alElegir) },
            { texto: "Poner tema", icono: <Icono i="etiqueta" />, alElegir: () => setMenu({ ancla: menu.ancla, cual: "poner", ids }) },
            { texto: n > 1 ? "Hacer un pendiente" : "Hacer pendiente", icono: <Icono i="pendiente" />, alElegir: () => hacer(tuyo.hacerPendiente) },
            { texto: "Eliminar", icono: <Icono i="basura" />, mal: true, alElegir: () => hacer(tuyo.eliminar) },
          ]}
        />
      ) : null}
      {menu?.cual === "mas" || menu?.cual === "caras" ? (
        <Menu
          ancla={menu.ancla}
          nombre={menu.cual === "caras" ? "Reaccionar" : "Mensaje"}
          caras={menu.cual === "caras" || menu.todo}
          alCerrar={() => setMenu(null)}
          cabeza={
            menu.cual === "caras" || menu.todo ? (
              <ElegirReaccion
                puesta={notas.find((x) => x.id === menu.m.id)?.reacciones?.[yo]}
                alElegir={(r) => {
                  setMenu(null);
                  reaccionar(menu.m, r);
                }}
              />
            ) : undefined
          }
          opciones={menu.cual === "caras" ? [] : opcionesDe(menu.m, menu.ancla, menu.todo)}
        />
      ) : null}
      {menu?.cual === "tema" && tema ? (
        <Menu
          ancla={menu.ancla}
          nombre="Tema"
          alCerrar={() => setMenu(null)}
          opciones={[
            { texto: "Cambiar nombre", alElegir: () => setRenombra(true) },
            {
              texto: "Eliminar tema",
              mal: true,
              alElegir: () => {
                tuyo.eliminarTema(tema);
                ir({ k: "chat", id: yo });
              },
            },
          ]}
        />
      ) : null}
      {viendo ? <Visor a={viendo} lista={archivosDelChat(notas)} opcionesDe={(a) => {
        const m = notas.find((x) => x.archivo?.id === a.id);
        return m && !m.id.startsWith("tmp-") ? opcionesDe(m, null) : [];
      }} alCerrar={() => setViendo(null)} /> : null}
    </>
  );
}

function Renombrar({ tema, alCerrar }: { tema: Tema; alCerrar: () => void }) {
  const { tuyo } = useMundo();
  const [texto, setTexto] = useState(tema.nombre);
  const campo = useRef<HTMLInputElement>(null);
  const ya = useRef(false);
  useLayoutEffect(() => {
    campo.current?.focus();
    campo.current?.select();
  }, []);
  const terminar = (guardar: boolean) => {
    if (ya.current) return;
    ya.current = true;
    const limpio = limpiarTema(texto);
    const { nuevo } = hallarTemas(tuyo.temas.filter((t) => t.id !== tema.id), limpio);
    // Vacío o igual a otro: se queda como estaba.
    if (guardar && limpio && limpio !== tema.nombre && nuevo) tuyo.renombrarTema(tema, limpio);
    alCerrar();
  };
  return (
    <input
      ref={campo}
      className="n-renombra"
      value={texto}
      aria-label="Nombre del tema"
      maxLength={LARGO_DE_TEMA}
      autoComplete="off"
      enterKeyHint="done"
      onChange={(e) => setTexto(e.target.value)}
      onBlur={() => terminar(true)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing) terminar(true);
        if (e.key === "Escape") terminar(false);
      }}
    />
  );
}

// ── Los mensajes ──

interface PropsLista {
  notas: Movimiento[];
  marcados: ReadonlySet<string>;
  hay: boolean;
  /** El que se está editando, ahí mismo. */
  corrige: string | null;
  alCerrar: () => void;
  tema?: Tema;
  alAlternar: (m: Movimiento) => void;
  alSoltar: () => void;
  alVer: (a: Archivo) => void;
  alResponder: (m: Movimiento) => void;
  alReaccionar: (ancla: HTMLElement, m: Movimiento) => void;
  /** `todo`: en el teléfono y donde no caben a un lado, también responder y reaccionar. */
  alMas: (ancla: HTMLElement, m: Movimiento, todo?: boolean) => void;
}

function Hilo(p: PropsLista) {
  const { zona, hoy, globos, pila } = useMundo();
  const rollo = useRef<HTMLDivElement>(null);
  useAlFondo(rollo, p.notas.length, pila.at(-1));
  const [alLlegar] = useState(() => new Set(p.notas.map((m) => m.id)));
  return (
    <div className="n-sc n-ch" role="log" ref={rollo}>
      <div className={`n-tl n-mias${p.hay ? " elige" : ""}${globos.clase}`} style={globos.estilo}>
        {enNotas(p.notas, zona, hoy).map((x) => [
          x.dia ? <p className="n-dia" key={`d-${x.m.id}`}>{x.dia}</p> : null,
          <UnaNota {...p} x={x} nueva={!alLlegar.has(x.m.id) && x.m.id.startsWith("tmp-")} key={x.m.id} />,
        ])}
        {p.notas.length ? null : <p className="n-ev">Lo que te mandes aquí solo lo ves tú</p>}
      </div>
    </div>
  );
}

function Mural(p: PropsLista) {
  const { zona, hoy, globos } = useMundo();
  // Lo último, arriba.
  const piezas = enNotas(p.notas, zona, hoy).reverse();
  const caja = useRef<HTMLDivElement>(null);
  const [cuantas, setCuantas] = useState(2);
  useLayoutEffect(() => {
    const medir = () => setCuantas(Math.max(2, Math.floor(caja.current!.clientWidth / 210)));
    medir();
    const o = new ResizeObserver(medir);
    o.observe(caja.current!);
    return () => o.disconnect();
  }, []);
  return (
    <div className="n-sc n-ch n-mu" ref={caja}>
      <div className={`n-mural n-mias${p.hay ? " elige" : ""}${globos.clase}`} style={globos.estilo}>
        {enColumnas(piezas, cuantas).map((c, i) => (
          <div key={i}>
            {c.map((x) => (
              <UnaNota {...p} x={x} key={x.m.id} />
            ))}
          </div>
        ))}
      </div>
      {piezas.length ? null : <p className="n-nada">Todavía no hay nada aquí</p>}
    </div>
  );
}

function UnaNota({ x, nueva, notas, marcados, hay, corrige, alCerrar, tema, alAlternar, alSoltar, alVer, alResponder, alReaccionar, alMas }: PropsLista & { x: Nota; nueva?: boolean }) {
  const { tuyo, fichas, enviados, archivo: archivadas, irAFicha, irAMensaje } = useMundo();
  const { m } = x;
  const caja = useRef<HTMLDivElement>(null);
  const cita = citaDe(m, notas);
  const [reaccionAntes] = useState(() => JSON.stringify(m.reacciones));
  const { archivo, liga } = m;
  // En iPhone, lo que se arrastra se levanta al dejarlo presionado, y ahí eso elige.
  const raton = useMedio("(hover: hover)");
  const si = marcados.has(m.id);
  const edita = corrige === m.id && !hay;
  const lista = listaDe(m);
  const dice = !(archivo && m.texto === textoDeArchivo(archivo));
  const suFicha = x.marca ? fichas.find((f) => f.id === m.pendiente) : undefined;
  const enOtro = x.marca && !suFicha && [...enviados, ...archivadas].some((f) => f.id === m.pendiente);

  // Con el dedo, dejar presionado abre lo mismo que en los demás chats; tocar elige.
  const largo = useRef({ timer: 0, x: 0, y: 0, ya: false });
  const presiona = (e: PointerEvent) => {
    largo.current.ya = false;
    if (e.pointerType === "mouse" || m.id.startsWith("tmp-")) return;
    const donde = e.currentTarget as HTMLElement;
    Object.assign(largo.current, { x: e.clientX, y: e.clientY });
    largo.current.timer = window.setTimeout(() => {
      largo.current.ya = true;
      navigator.vibrate?.(8);
      if (hay) alAlternar(m);
      else alMas(donde, m, true);
    }, 430);
  };
  const mueve = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - largo.current.x, e.clientY - largo.current.y) > 9) clearTimeout(largo.current.timer);
  };
  const deja = () => clearTimeout(largo.current.timer);
  useEffect(() => {
    const l = largo.current;
    return () => clearTimeout(l.timer);
  }, []);
  /** Con algo elegido, tocar cualquier parte elige: ni abre la foto ni palomea. */
  const antes = (e: MouseEvent) => {
    if (!hay && !largo.current.ya) return;
    e.preventDefault();
    e.stopPropagation();
    if (!largo.current.ya) alAlternar(m);
    largo.current.ya = false;
  };
  const arrastra = (e: DragEvent) => {
    const varios = si ? [...marcados] : [m.id];
    e.dataTransfer.setData(NOTAS, varios.join(","));
    e.dataTransfer.effectAllowed = "move";
    if (!si) alSoltar();
  };
  // En un tema va lo último arriba y sin días: ahí una hora sola no dice cuándo.
  const suTema = !tema && x.hora && m.tema ? tuyo.temas.find((t) => t.id === m.tema)?.nombre : "";
  const pie = [m.claude ? "Mensaje de Claude" : "", suTema, tema ? "" : x.hora].filter(Boolean).join(" · ");
  let cuerpo: ReactNode;
  if (edita) cuerpo = <EditarAqui m={m} alCerrar={alCerrar} />;
  else if (m.voz !== null) cuerpo = <Voz m={m} />;
  else if (lista)
    cuerpo = (
      <span className="n-pal">
        {lista.map((r, i) => {
          const hecho = m.palomeados?.includes(i) ?? false;
          return (
            <button type="button" key={i} role="checkbox" aria-checked={hecho} disabled={m.id.startsWith("tmp-")} onClick={(e) => {
              e.stopPropagation();
              tuyo.palomear(m, i);
            }}>
              <i><Icono i="ok" /></i>
              <span>{r}</span>
            </button>
          );
        })}
      </span>
    );
  else if (dice) cuerpo = archivo || liga ? <p><ConLigas texto={m.texto} /></p> : <ConLigas texto={m.texto} />;
  return (
    <div className={`n-nota${x.aparte ? " aparte" : ""}${si ? " si" : ""}`} data-m={m.id} ref={caja}>
      {hay ? (
        <button type="button" className="n-elige" aria-pressed={si} aria-label={`Seleccionar ${enUnRenglon(m).slice(0, 80)}`} onClick={() => alAlternar(m)}>
          <i><Icono i="ok" /></i>
        </button>
      ) : null}
      <div
        className={`n-g yo${archivo || liga ? " trae" : ""}${nueva ? " nueva" : ""}${edita ? " edita" : m.reacciones ? " reac" : ""}`}
        draggable={raton && !edita}
        onDragStart={arrastra}
        onDragEnd={alSoltar}
        onPointerDown={presiona}
        onPointerMove={mueve}
        onPointerUp={deja}
        onPointerCancel={deja}
        onContextMenu={(e) => largo.current.ya && e.preventDefault()}
        onClickCapture={antes}
        onClick={() => !edita && alAlternar(m)}
      >
        {cita ? <Cita cita={cita} donde={caja} alBuscar={(c) => irAMensaje(c)} /> : null}
        {archivo ? <ArchivoEnMensaje a={archivo} alVer={alVer} /> : null}
        {liga ? <LigaEnMensaje l={liga} /> : null}
        {cuerpo}
        {hay || edita || m.id.startsWith("tmp-") ? null : (
          <Acciones m={m} junta={Boolean(tema)} alResponder={() => alResponder(m)} alReaccionar={(a) => alReaccionar(a, m)} alMas={(a) => alMas(a, m, Boolean(tema))} />
        )}
        {m.reacciones && !edita ? <Reacciones m={m} nueva={reaccionAntes !== JSON.stringify(m.reacciones)} /> : null}
      </div>
      {suFicha || enOtro ? (
        <button type="button" className="n-ya" onClick={() => irAFicha(m.pendiente!, true)}>
          <Icono i="ok" />
          {suFicha ? `En ${columna(suFicha.col).nombre}` : "Ver pendiente"}
        </button>
      ) : null}
      {pie ? (
        <p className="n-h yo">
          {m.claude ? <Claude /> : null}
          {pie}
        </p>
      ) : null}
    </div>
  );
}
