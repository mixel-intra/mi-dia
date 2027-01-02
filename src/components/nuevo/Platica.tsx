"use client";

// La plática: burbujas, lo que pasó con cada ficha, notas de voz y el campo para escribir. La usan
// el chat con una persona y la ficha (ahí, solo lo de esa ficha).

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ClipboardEvent, type CSSProperties, type KeyboardEvent as TeclaReact, type MouseEvent, type PointerEvent as PuntaReact, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { archivosDelChat, citaDe, deADos, fotosJuntas, horaDe, limpiarMensaje, partesDelChat, porTemas, puedoCambiar, seEdita, textoDeEvento, REACCIONES, leidoPor, textoVistoPor, ultimoVisto, type Mensajes, type Movimiento, type Reaccion } from "@/lib/tablero/chats";
import { textoDeArchivo, type Archivo } from "@/lib/tablero/adjuntos";
import { textoDeHecho } from "@/lib/tablero/grupos";
import { limpiarNota } from "@/lib/tablero/tu-chat";
import { daGracias, lanzaFuegos } from "@/lib/tablero/globos";
import { duracionDeVoz } from "@/lib/tablero/delegar";
import { useGrabadora, usePuedeGrabar, useReproductor } from "../tablero/NotaDeVoz";
import { movimientoReducido } from "../tablero/useFlip";
import { AquiSueltas, ArchivoEnMensaje, Bandeja, LigaEnMensaje, LigaPorEnviar, useBandeja, useLiga, useSoltar } from "./Adjuntos";
import { Dicho, useArrobas } from "./Arrobas";
import { AreaTexto } from "./AreaTexto";
import { Cara, Claude, Icono, type NombreIcono } from "./iconos";
import { Menu } from "./Menu";
import { ElegirReaccion } from "./AccionesEnGrande";
import { brillar } from "./brillitos";
import { Fuegos } from "./Fuegos";
import { cuandoEsLaCita } from "@/lib/tablero/cita";
import { paraElDia } from "@/lib/tablero/nuevo";
import { Visor } from "./Visor";
import { primero, useMundo, type MensajePorMandar } from "./mundo";
import { useDictado } from "./useDictado";

// ── Notas de voz ──

/** Una onda parecida para cada nota: el dibujo sale de su id. */
function Onda({ de, n = 26 }: { de: string; n?: number }) {
  let semilla = 3;
  for (const c of de) semilla = (semilla * 31 + c.charCodeAt(0)) % 997;
  return Array.from({ length: n }, (_, i) => (
    <i key={i} style={{ height: `${Math.round(18 + 72 * Math.abs(Math.sin((i + 1) * 1.9 + semilla) * Math.cos(i * 0.7 + 1)))}%` }} />
  ));
}

export function Voz({ m }: { m: Movimiento }) {
  const { audioDe, alError } = useMundo();
  const { estado, avance, dice, tocar } = useReproductor({ segundos: m.voz ?? 0, cargar: () => audioDe(m.id), alError });
  return (
    <span className="n-voz">
      <button
        type="button"
        aria-label={estado === "sonando" ? "Pausar" : "Oír nota de voz"}
        aria-busy={estado === "cargando"}
        onClick={(e) => {
          e.stopPropagation();
          void tocar();
        }}
      >
        <Icono i={estado === "sonando" ? "pausa" : "tocar"} />
      </button>
      <span className="n-onda" aria-hidden="true">
        <Onda de={m.id} />
        <span style={{ clipPath: `inset(0 ${100 - avance * 100}% 0 0)` }}>
          <Onda de={m.id} />
        </span>
      </span>
      <small>{dice}</small>
    </span>
  );
}

// ── Lo que pasó ──

const DE_EVENTO: Record<string, [NombreIcono, string]> = {
  pide: ["sube", ""],
  fin: ["ok", " v"],
  ok: ["ok", " v"],
  falta: ["regresa", ""],
  urge: ["urge", " r"],
};

export function IconoEvento({ m, espera }: { m: Movimiento; espera?: boolean }) {
  const [i, color] = m.cita ? (["calendario", ""] as const) : (DE_EVENTO[m.tipo] ?? ["burbuja", ""]);
  return (
    <i className={`n-ic${espera ? " a" : color}`}>
      <Icono i={i} />
    </i>
  );
}

/** Lo que pasó, en su placa: qué fue, de qué y su seña a la derecha (docs/02, sección 68). Solo una cita lleva la fecha en grande. */
function Aviso({ m, revisar, otro }: { m: Movimiento; revisar: boolean; otro: string }) {
  const { yo, hoy, zona, nombre, corto, recien, fichas, enviados, irAFicha, verDia } = useMundo();
  const dice = textoDeEvento(m, yo, nombre(otro));
  if (m.cita) {
    const { dia, mes, numero, texto } = cuandoEsLaCita(m.cita, zona, hoy);
    return (
      <button type="button" className={`n-sx${m.cita.cancelada ? " no" : ""}`} data-m={m.id} title="Ver en el calendario" onClick={() => verDia(dia)}>
        <span>
          <small>{dice}</small>
          <b>{m.cita.titulo}</b>
          <small>{texto}</small>
        </span>
        <span className="n-fe" aria-hidden="true">
          {numero}
          <small>{mes}</small>
        </span>
      </button>
    );
  }
  const abrir = () => m.fichaId && irAFicha(m.fichaId, true);
  if (revisar && m.fichaId) {
    const ya = recien === m.fichaId;
    return (
      <div className="n-sx rev">
        <button type="button" className="n-tq" onClick={abrir}>
          <small role="status">{ya ? "Lo aprobaste" : `${corto(otro)} ya lo terminó`}</small>
          <b>{m.titulo}</b>
          {ya ? null : <small>¿Quedó bien?</small>}
        </button>
        <i className={`n-sena ${ya ? "v" : "a"}`}>
          <Icono i={ya ? "ok" : "ojo"} />
        </i>
        {ya ? null : <QuedoBien id={m.fichaId} />}
      </div>
    );
  }
  const suya = m.tipo === "pide" || m.tipo === "urge" ? (fichas.find((f) => f.id === m.fichaId) ?? enviados.find((e) => e.id === m.fichaId)) : undefined;
  const para = suya?.dueOn && suya.col !== "done" ? paraElDia(suya.dueOn, hoy) : null;
  const [i, color] = DE_EVENTO[m.tipo] ?? ["burbuja", ""];
  return (
    <button type="button" className="n-sx" onClick={abrir}>
      <span>
        <small>
          {dice} · {horaDe(m.at, zona)}
        </small>
        <b>{m.titulo}</b>
        {para ? <small className={para.vencida ? "r" : undefined}>{para.texto}</small> : null}
      </span>
      <i className={`n-sena${m.tipo === "fin" ? " f" : color}`}>
        <Icono i={m.tipo !== "pide" ? i : m.autor === yo ? "avion" : "bandeja"} />
      </i>
    </button>
  );
}

/** «Sí, quedó» y «Le falta»; al aprobar, un momento dice «Quedó». */
export function QuedoBien({ id }: { id: string }) {
  const { recien, enviados, aprobar, ir, pila } = useMundo();
  if (recien === id)
    return (
      <div className="n-sello" role="status">
        <i>
          <Icono i="ok" />
        </i>
        <span>Quedó</span>
      </div>
    );
  return (
    <div className="n-ok">
      <button
        type="button"
        className="n-bt si"
        onClick={() => {
          const e = enviados.find((x) => x.id === id);
          if (e) aprobar(e);
        }}
      >
        Sí, quedó
      </button>
      <button type="button" className="n-bt" onClick={(e) => ir({ k: "enviada", id, falta: true }, pila.length > 0 && Boolean(e.currentTarget.closest(".n-panel")))}>
        Le falta
      </button>
    </div>
  );
}

// ── Burbujas ──

interface PropsBurbujas {
  lista: Movimiento[];
  otro: string;
  /** En el chat cada mensaje dice de qué ficha es; dentro de la ficha ya se sabe. */
  conTitulo: boolean;
  vacio: string;
  alResponder: (m: Movimiento) => void;
  /** En un chat se eligen varios para hacer un pendiente con todos. */
  elige?: { marcados: ReadonlySet<string>; alAlternar: (m: Movimiento) => void };
  /** A dónde saltar si el original no está aquí. */
  alBuscar?: (m: Movimiento) => void;
}

export function Burbujas({ lista, otro, conTitulo, vacio, alResponder: responde, elige, alBuscar }: PropsBurbujas) {
  const [corrige, setCorrige] = useState<string | null>(null);
  const alResponder = (m: Movimiento) => {
    setCorrige(null);
    responde(m);
  };
  const { yo, zona, hoy, nombre, corto, grupos, robots, globos, porRevisar, recien, vistos, ir, irAFicha, destacar, reaccionar, borrarMensaje, hacerPendiente } = useMundo();
  const deGrupo = grupos.grupo(otro) !== null;
  const visto = deGrupo ? null : ultimoVisto(lista, yo, vistos);
  const leido = deGrupo ? leidoPor(lista, yo, vistos) : null;
  const [lectores, setLectores] = useState<HTMLElement | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const [alLlegar] = useState(() => new Set(lista.map((m) => m.id)));
  const [reaccionAntes] = useState(() => new Map(lista.map((m) => [m.id, JSON.stringify(m.reacciones)])));
  // Abrir el chat marca leído; lo que era nuevo se recuerda para no esconderlo mientras se mira.
  const [nuevos, setNuevos] = useState<ReadonlySet<string>>(() => new Set(lista.filter((m) => m.sinLeer).map((m) => m.id)));
  if (lista.some((m) => m.sinLeer && !nuevos.has(m.id))) setNuevos(new Set([...nuevos, ...lista.filter((m) => m.sinLeer).map((m) => m.id)]));
  // «Gracias» suelta brillitos: al mandarlo, al llegar o la primera vez que lo leo.
  const brillaron = useRef<Set<string> | null>(null);
  // 🎆 lanza fuegos en toda la página del chat, con la misma regla. Lo que no había leído da una sola ráfaga.
  const [fuegos, setFuegos] = useState<{ en: Element; ids: string[] } | null>(null);
  const acaban = useCallback((id: string) => setFuegos((f) => f && { ...f, ids: f.ids.filter((x) => x !== id) }), []);
  useEffect(() => {
    const vistas = (brillaron.current ??= new Set(lista.filter((m) => !m.sinLeer).map((m) => m.id)));
    let lanza: string | null = null;
    for (const m of lista) {
      if (vistas.has(m.id)) continue;
      vistas.add(m.id);
      // Lo mío ya brilló al salir; aquí solo cambia de id al guardarse.
      if ((m.autor === yo && !m.id.startsWith("tmp-")) || m.tipo !== "mensaje") continue;
      if (lanzaFuegos(m.texto)) lanza = m.id;
      if (daGracias(m.texto)) brillar(caja.current, m.id);
    }
    const en = lanza && !movimientoReducido() ? caja.current?.closest(".n-pg") : null;
    if (!lanza || !en) return;
    const id = lanza;
    // Si mandan muchos seguidos, no se enciman más de tres.
    setFuegos((f) => ({ en, ids: (f?.ids.length ?? 0) < 3 ? [...(f?.ids ?? []), id] : f!.ids }));
  }, [lista, yo]);
  const [menu, setMenu] = useState<{ ancla: HTMLElement; m: Movimiento; conResponder?: boolean; conCaras?: boolean; soloCaras?: boolean } | null>(null);
  const [viendo, setViendo] = useState<Archivo | null>(null);
  const seMovio = useRef(false);
  const eligiendo = Boolean(elige?.marcados.size);
  const seguido = partesDelChat(lista, { yo, zona, hoy, porRevisar: conTitulo ? porRevisar : NADA, recien: conTitulo ? recien : null, juntar: conTitulo });
  const partes = conTitulo ? porTemas(seguido, nuevos) : seguido;

  // En teléfono: deslizar un mensaje lo responde; dejarlo presionado da Responder y Destacar.
  const alTocar = (e: PuntaReact) => {
    const g = e.pointerType !== "mouse" && (e.target as Element).closest<HTMLElement>(".n-g[data-m]");
    const m = g && lista.find((x) => x.id === g.dataset.m);
    if (!g || !m || m.id === corrige || eligiendo) return;
    const { clientX: x, clientY: y, pointerId } = e;
    let d = 0;
    let desliza = false;
    const fin = (ev?: PointerEvent) => {
      if (ev && ev.pointerId !== pointerId) return;
      clearTimeout(largo);
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", fin);
      window.removeEventListener("pointercancel", fin);
      if (desliza) {
        g.style.transform = "";
        if (!movimientoReducido()) g.animate([{ transform: `translateX(${d}px)` }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.32,.72,0,1)" });
        if (d >= 52 && ev?.type === "pointerup") alResponder(m);
      }
      window.setTimeout(() => (seMovio.current = false), 30);
    };
    const mover = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const a = ev.clientX - x;
      const b = ev.clientY - y;
      if (!desliza) {
        if (Math.hypot(a, b) <= 9) return;
        clearTimeout(largo);
        if (seMovio.current || a <= 0 || Math.abs(b) > a) return fin();
        desliza = seMovio.current = true;
      }
      const n = Math.max(0, Math.min(72, a * 0.8));
      if (d < 52 && n >= 52) navigator.vibrate?.(8);
      d = n;
      g.style.transform = `translateX(${d}px)`;
    };
    const largo = window.setTimeout(() => {
      seMovio.current = true;
      navigator.vibrate?.(8);
      setMenu({ ancla: g, m, conResponder: true, conCaras: true });
    }, 430);
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", fin);
    window.addEventListener("pointercancel", fin);
  };

  /** `junta`: va en la cuadrícula de fotos, donde solo caben descargar y los tres puntos. */
  const burbuja = (m: Movimiento, junta = false) => {
    const mio = m.autor === yo;
    const cita = citaDe(m, lista);
    const nueva = !alLlegar.has(m.id) && (!mio || m.id.startsWith("tmp-"));
    const enCamino = m.id.startsWith("tmp-");
    const { archivo, liga } = m;
    // Sin nada escrito, el texto solo dice qué es: el archivo ya se ve.
    const dice = !(archivo && m.texto === textoDeArchivo(archivo));
    const edita = corrige === m.id;
    const si = elige?.marcados.has(m.id) ?? false;
    const seElige = eligiendo && !enCamino;
    return (
      <div
        key={m.id}
        className={`n-g${mio ? " yo" : ""}${nueva ? " nueva" : ""}${conTitulo && m.fichaId ? " va" : ""}${archivo || liga ? " trae" : ""}${si ? " si" : ""}${seElige ? " elegible" : ""}${edita ? " edita" : m.reacciones ? " reac" : ""}`}
        data-m={m.id}
        // Con algo elegido, tocar cualquier parte elige: ni abre la foto ni lleva a la ficha.
        onClickCapture={
          seElige
            ? (e) => {
                e.preventDefault();
                e.stopPropagation();
                elige!.alAlternar(m);
              }
            : undefined
        }
        onClick={conTitulo && m.fichaId && !edita ? () => !window.getSelection()?.toString() && irAFicha(m.fichaId!, true) : undefined}
      >
        <span className="sr-only">{mio ? "Tú" : primero(nombre(m.autor))}: </span>
        {seElige ? (
          <button type="button" className="n-elige" aria-pressed={si} aria-label={`Seleccionar ${m.texto.slice(0, 80)}`}>
            <i>
              <Icono i="ok" />
            </i>
          </button>
        ) : null}
        {cita ? (
          <Cita cita={cita} donde={caja} alBuscar={alBuscar} />
        ) : null}
        {archivo ? <ArchivoEnMensaje a={archivo} alVer={setViendo} /> : null}
        {liga ? <LigaEnMensaje l={liga} /> : null}
        {edita ? (
          <EditarAqui m={m} alCerrar={() => setCorrige(null)} />
        ) : m.voz !== null ? (
          <Voz m={m} />
        ) : dice ? (
          archivo || liga ? (
            <p>
              <Dicho texto={m.texto} otro={m.otro} />
            </p>
          ) : (
            <Dicho texto={m.texto} otro={m.otro} />
          )
        ) : null}
        {enCamino || edita || eligiendo ? null : (
          <Acciones
            m={m}
            junta={junta}
            alResponder={() => alResponder(m)}
            alReaccionar={(ancla) => setMenu((a) => (a ? null : { ancla, m, soloCaras: true }))}
            alMas={(ancla) => setMenu((a) => (a ? null : { ancla, m, conResponder: junta, conCaras: junta }))}
          />
        )}
        {m.reacciones && !edita ? <Reacciones m={m} nueva={reaccionAntes.get(m.id) !== JSON.stringify(m.reacciones)} /> : null}
      </div>
    );
  };

  /** Bajo la burbuja: quién lo escribió si fue Claude, si se editó, la hora al cerrar y «Visto». */
  const alPie = (p: Mensajes, m: Movimiento, i: number) => {
    const sig = p.mensajes[i + 1];
    const claude = m.claude && !sig?.claude ? "Mensaje de Claude" : "";
    const dice = [claude, m.editado ? "Editado" : "", sig ? "" : p.hora, m.id === visto ? "Visto" : ""].filter(Boolean).join(" · ");
    // Con el pixelito de reacción, el del pie sobra: se confunden.
    const yaEsta = Object.values(m.reacciones ?? {}).includes("claude");
    const leyeron = m.id === leido?.id ? textoVistoPor(leido.leyeron.map(corto), leido.faltan.length) : "";
    return dice || leyeron ? (
      <p className={`n-h${p.mio ? " yo" : ""}`} key={`h-${m.id}`}>
        {claude && !yaEsta ? <Claude /> : null}
        {dice}
        {dice && leyeron ? " · " : null}
        {leyeron && leido?.faltan.length ? (
          <button
            type="button"
            className="n-leyo"
            aria-haspopup="menu"
            onClick={(e) => {
              const ancla = e.currentTarget;
              setLectores((x) => (x ? null : ancla));
            }}
          >
            {leyeron}
          </button>
        ) : (
          leyeron
        )}
      </p>
    ) : null;
  };
  const deCorrido = (p: Mensajes) => {
    let i = -1;
    return fotosJuntas(p.mensajes).map((g) => {
      const pies = g.map((m) => alPie(p, m, ++i));
      if (g.length === 1) return [burbuja(g[0]), pies];
      return [
        <div className={`n-mos${p.mio ? " yo" : ""}`} key={`fotos-${g[0].id}`} style={{ "--dos": deADos(g.length) } as CSSProperties}>
          {g.map((m, n) => (
            <div className={n < deADos(g.length) ? "dos" : ""} key={m.id}>
              {burbuja(m, true)}
            </div>
          ))}
        </div>,
        pies,
      ];
    });
  };

  const frena = (e: MouseEvent) => {
    if (!seMovio.current) return;
    e.preventDefault();
    e.stopPropagation();
  };
  return (
    <div className={`n-tl${globos.clase}`} style={globos.estilo} ref={caja} onPointerDown={alTocar} onClickCapture={frena}>
      {partes.map((p, i) => {
        if (p.tipo === "dia") return <p className="n-dia" key={p.clave}>{p.texto}</p>;
        if (p.tipo === "mensajes")
          return [
            partes[i - 1]?.tipo === "tema" ? <p className="n-vuelve" key={`g-${p.clave}`}>Chat general</p> : null,
            deGrupo && !p.mio && !mismo(partes[i - 1], p) ? (
              <p className="n-escribe" key={`de-${p.clave}`} aria-hidden="true">
                <Cara nombre={nombre(p.mensajes[0].autor)} chica />
                {primero(nombre(p.mensajes[0].autor))}
                {robots.robot(p.mensajes[0].autor) ? <u>Robot</u> : null}
              </p>
            ) : null,
            deCorrido(p),
          ];
        if (p.tipo === "tema")
          return (
            <section className={`n-tema${p.partes[0]?.mio ? " yo" : ""}`} key={p.clave} aria-label={p.titulo}>
              <button type="button" className="n-tema-t" title={p.titulo} aria-label={`Abrir ${p.titulo}`} onClick={() => irAFicha(p.fichaId, true)}>
                <b>{p.titulo}</b>
                <Icono i="adelante" />
              </button>
              {p.ocultos ? (
                <button type="button" className="n-tema-mas" aria-label={`Ver ${p.ocultos} anteriores en la ficha`} onClick={() => irAFicha(p.fichaId, true)}>
                  {p.ocultos} anteriores
                </button>
              ) : null}
              {p.partes.map(deCorrido)}
            </section>
          );
        if (p.m.tipo === "grupo") return <p className="n-ev" key={p.clave}>{textoDeHecho(p.m, yo, nombre)}</p>;
        const dice = textoDeEvento(p.m, yo, nombre(otro));
        const hora = horaDe(p.m.at, zona);
        if (!conTitulo)
          return (
            <p className="n-ev" key={p.clave}>
              <IconoEvento m={p.m} />
              {dice} · {hora}
            </p>
          );
        // Los avisos seguidos comparten placa: la pinta el primero.
        if (esAviso(partes[i - 1])) return null;
        const fin = partes.findIndex((x, n) => n > i && !esAviso(x));
        return (
          <div className="n-placa" key={p.clave}>
            {partes.slice(i, fin < 0 ? undefined : fin).map((x) => (esAviso(x) ? <Aviso key={x.clave} m={x.m} revisar={x.tipo === "revisar"} otro={otro} /> : null))}
          </div>
        );
      })}
      {partes.length ? null : <p className="n-ev">{vacio}</p>}
      {fuegos ? createPortal(fuegos.ids.map((id) => <Fuegos key={id} rafaga={id} alAcabar={acaban} />), fuegos.en) : null}
      {viendo ? (
        <Visor
          a={viendo}
          lista={archivosDelChat(lista)}
          alCerrar={() => setViendo(null)}
          mensajeDe={(a) => lista.find((m) => m.archivo?.id === a.id && !m.id.startsWith("tmp-"))}
          alResponder={alResponder}
        />
      ) : null}
      {lectores && leido ? (
        <Menu
          ancla={lectores}
          nombre="Quién lo leyó"
          clase="n-lectores"
          alCerrar={() => setLectores(null)}
          opciones={[
            ...leido.leyeron.map((id) => ({ texto: nombre(id), icono: <Cara nombre={nombre(id)} />, alElegir: () => ir({ k: "persona" as const, id }, true) })),
            ...leido.faltan.map((id) => ({ texto: nombre(id), nota: "Aún no lo lee", icono: <Cara nombre={nombre(id)} />, alElegir: () => ir({ k: "persona" as const, id }, true) })),
          ]}
        />
      ) : null}
      {menu ? (
        <Menu
          ancla={menu.ancla}
          nombre={menu.soloCaras ? "Reaccionar" : "Mensaje"}
          caras={menu.soloCaras || menu.conCaras}
          alCerrar={() => setMenu(null)}
          cabeza={
            menu.soloCaras || menu.conCaras ? (
              <ElegirReaccion
                puesta={lista.find((x) => x.id === menu.m.id)?.reacciones?.[yo]}
                alElegir={(r) => {
                  setMenu(null);
                  reaccionar(menu.m, r);
                }}
              />
            ) : undefined
          }
          opciones={menu.soloCaras ? [] : [
            ...(menu.conResponder ? [{ texto: "Responder", icono: <Icono i="regresa" />, alElegir: () => alResponder(menu.m) }] : []),
            { texto: menu.m.destacado ? "Quitar de destacados" : "Destacar", icono: <Icono i="estrella" />, alElegir: () => destacar(menu.m) },
            // En la plática de una ficha ya hay pendiente.
            ...(conTitulo && !menu.m.fichaId && seEdita(menu.m) ? [{ texto: "Hacer pendiente", icono: <Icono i="pendiente" />, alElegir: () => hacerPendiente([menu.m]) }] : []),
            ...(elige ? [{ texto: "Seleccionar", icono: <Icono i="ok" />, alElegir: () => { setCorrige(null); elige.alAlternar(menu.m); } }] : []),
            ...(puedoCambiar(menu.m, yo, new Date().getTime())
              ? [
                  ...(seEdita(menu.m) ? [{ texto: "Editar", icono: <Icono i="lapiz" />, alElegir: () => setCorrige(menu.m.id) }] : []),
                  ...(menu.m.regreso ? [] : [{ texto: "Eliminar", icono: <Icono i="basura" />, mal: true, alElegir: () => borrarMensaje(menu.m) }]),
                ]
              : []),
          ]}
        />
      ) : null}
    </div>
  );
}

/** Lo que sigue es de quien ya venía escribiendo: su nombre no se repite. */
const mismo = (antes: ReturnType<typeof porTemas>[number] | undefined, p: Mensajes) => antes?.tipo === "mensajes" && antes.mensajes[0].autor === p.mensajes[0].autor;

type Trozo = ReturnType<typeof porTemas>[number];
const esAviso = (p: Trozo | undefined): p is Extract<Trozo, { tipo: "evento" | "revisar" }> => (p?.tipo === "evento" || p?.tipo === "revisar") && p.m.tipo !== "grupo";

const NADA: ReadonlySet<string> = new Set();

interface PropsAcciones {
  m: Movimiento;
  /** Sin lugar a un lado (la cuadrícula de fotos, un tema): todo va en los tres puntos. */
  junta?: boolean;
  alResponder: () => void;
  alReaccionar: (ancla: HTMLElement) => void;
  alMas: (ancla: HTMLElement) => void;
}

/** Lo que sale con el cursor junto a un mensaje: lo mismo en textos, fotos, archivos y voz. */
export function Acciones({ m, junta, alResponder, alReaccionar, alMas }: PropsAcciones) {
  const { destacar } = useMundo();
  return (
    <span className="n-acs" onClick={(e) => e.stopPropagation()}>
      {junta ? null : (
        <button type="button" className="n-fav rsp" aria-label="Responder" title="Responder" onClick={alResponder}>
          <Icono i="regresa" />
        </button>
      )}
      {junta ? null : (
        <button type="button" className="n-fav rsp" aria-label="Reaccionar" title="Reaccionar" aria-haspopup="menu" onClick={(e) => alReaccionar(e.currentTarget)}>
          <Icono i="cara" />
        </button>
      )}
      <button type="button" className="n-fav rsp" aria-label="Más del mensaje" title="Más" aria-haspopup="menu" onClick={(e) => alMas(e.currentTarget)}>
        <Icono i="puntos" />
      </button>
      {m.destacado ? <Estrella m={m} alTocar={() => destacar(m)} /> : null}
    </span>
  );
}

/** Lo que se cita arriba de una respuesta; tocarlo lleva al original. */
export function Cita({ cita, donde, alBuscar }: { cita: Movimiento; donde: RefObject<HTMLElement | null>; alBuscar?: (m: Movimiento) => void }) {
  const { yo, nombre } = useMundo();
  return (
    <button
      type="button"
      className="n-ci"
      title="Ver el mensaje original"
      onClick={(e) => {
        e.stopPropagation();
        if (!lucir(donde.current, cita.id)) alBuscar?.(cita);
      }}
    >
      <b>{cita.autor === yo ? "Tú" : primero(nombre(cita.autor))}</b>
      <span>{cita.texto}</span>
    </button>
  );
}

export function Estrella({ m, alTocar }: { m: Movimiento; alTocar: () => void }) {
  const dice = m.destacado ? "Quitar de destacados" : "Destacar";
  return (
    <button type="button" className="n-fav" aria-pressed={m.destacado} aria-label={dice} title={dice} onClick={alTocar}>
      <Icono i="estrella" />
    </button>
  );
}

/** Las reacciones, debajo de su mensaje. Tocarlas quita la mía o pone la misma. */
export function Reacciones({ m, nueva }: { m: Movimiento; nueva: boolean }) {
  const { yo, nombre, reaccionar } = useMundo();
  const todas = Object.entries(m.reacciones ?? {});
  const distintas = [...new Set(todas.map(([, r]) => r))];
  const mia = m.reacciones?.[yo];
  const dice = todas.map(([id, r]) => `${id === yo ? "Tú" : primero(nombre(id))}: ${REACCIONES.find((x) => x.r === r)?.nombre ?? r}`).join(", ");
  return (
    <button
      type="button"
      className={`n-rea${mia ? " mia" : ""}${nueva ? " nueva" : ""}`}
      key={distintas.join("")}
      aria-label={dice}
      title={dice}
      onClick={(e) => {
        e.stopPropagation();
        reaccionar(m, mia ? null : (distintas[0] as Reaccion));
      }}
    >
      {distintas.map((r) => (
        <span key={r}>{r === "claude" ? <Claude /> : r}</span>
      ))}
      <small data-n={todas.length} />
    </button>
  );
}

/** Lleva a un mensaje y lo señala un momento. */
function lucir(donde: HTMLElement | null, id: string): boolean {
  const el = donde?.querySelector<HTMLElement>(`[data-m="${CSS.escape(id)}"]`);
  if (!el) return false;
  for (let c = el.parentElement; c && !c.classList.contains("n-panel"); c = c.parentElement) {
    if (c.scrollHeight <= c.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(c).overflowY)) continue;
    const a = el.getBoundingClientRect();
    const b = c.getBoundingClientRect();
    c.scrollTop += a.top - b.top - (b.height - a.height) / 2;
  }
  const azul = getComputedStyle(el).getPropertyValue("--n-azul") || "#7db7ff";
  el.animate(
    [{ boxShadow: "0 0 0 0 transparent" }, { boxShadow: `0 0 0 3px ${azul}`, offset: 0.25 }, { boxShadow: `0 0 0 3px ${azul}`, offset: 0.6 }, { boxShadow: "0 0 0 6px transparent" }],
    { duration: 1700, delay: movimientoReducido() ? 0 : 350 },
  );
  return true;
}

/** Empieza hasta abajo (o en el mensaje pedido) y baja cuando llega algo. */
export function useAlFondo(ref: RefObject<HTMLElement | null>, cuantos: number, salto?: { mensaje?: string; n?: number }) {
  const antes = useRef(-1);
  const mensaje = salto?.mensaje;
  const n = salto?.n;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const primera = antes.current < 0;
    if (cuantos > antes.current) el.scrollTo({ top: el.scrollHeight, behavior: primera || movimientoReducido() ? "auto" : "smooth" });
    antes.current = cuantos;
  }, [ref, cuantos]);
  // Si ya estaba hasta abajo, ahí se queda: al abrirse la bandeja o cuando un mensaje crece con su
  // foto o su tarjeta.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const enElFondo = () => el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    let abajo = enElFondo(); // si se llegó a un mensaje de más arriba, no
    let antesY = el.scrollTop;
    // Solo subir lo suelta: mientras baja suave todavía no llega, pero va para allá.
    const alMover = () => {
      if (enElFondo()) abajo = true;
      else if (el.scrollTop < antesY) abajo = false;
      antesY = el.scrollTop;
    };
    const o = new ResizeObserver(() => {
      if (abajo) el.scrollTop = el.scrollHeight;
    });
    o.observe(el);
    if (el.firstElementChild) o.observe(el.firstElementChild);
    el.addEventListener("scroll", alMover, { passive: true });
    return () => {
      o.disconnect();
      el.removeEventListener("scroll", alMover);
    };
  }, [ref]);
  useLayoutEffect(() => {
    if (mensaje) lucir(ref.current, mensaje);
  }, [ref, mensaje, n]);
}

// ── Escribir ──

/** La nota de voz: rayitas que se mueven al pasar encima. */
function Rayitas() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="n-rayas">
      {[[4, 1.2], [8, 4], [12, 7.5], [16, 4], [20, 1.2]].map(([x, h]) => (
        <path key={x} d={`M${x} ${12 - h}v${h * 2}`} />
      ))}
    </svg>
  );
}

/** Con teclado, Enter manda y Mayús+Enter baja de renglón. Con el dedo, Enter baja y se manda con la flecha. */
function enterManda(e: TeclaReact, forma: HTMLFormElement | null) {
  if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || !window.matchMedia("(hover: hover)").matches) return;
  e.preventDefault();
  forma?.requestSubmit();
}

/** Corregir un mensaje ahí mismo, sobre lo que ya se mandó. */
export function EditarAqui({ m, alCerrar }: { m: Movimiento; alCerrar: () => void }) {
  const { corregir } = useMundo();
  const [texto, setTexto] = useState(m.texto);
  const campo = useRef<HTMLTextAreaElement>(null);
  const forma = useRef<HTMLFormElement>(null);
  const cerrar = useRef(alCerrar);
  useEffect(() => {
    cerrar.current = alCerrar;
  });
  useEffect(() => {
    const c = campo.current!;
    c.focus({ preventScroll: true });
    c.setSelectionRange(c.value.length, c.value.length);
    c.scrollTop = c.scrollHeight;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector(".n-pop, dialog[open]")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      cerrar.current();
    };
    window.addEventListener("keydown", tecla, true);
    // Entero a la vista, también cuando sale el teclado o crece con lo escrito.
    const rollo = c.closest<HTMLElement>(".n-sc");
    const o = new ResizeObserver(() => {
      if (!rollo) return;
      const a = forma.current!.getBoundingClientRect();
      const b = rollo.getBoundingClientRect();
      const falta = a.bottom + 16 - b.bottom;
      const sobra = a.top - 16 - (b.top + parseFloat(getComputedStyle(rollo).paddingTop));
      if (falta > 0) rollo.scrollTop += falta;
      else if (sobra < 0) rollo.scrollTop += sobra;
    });
    o.observe(c);
    if (rollo) o.observe(rollo);
    return () => {
      window.removeEventListener("keydown", tecla, true);
      o.disconnect();
    };
  }, []);
  // Lo mío puede ser una lista: un renglón por cosa.
  const limpio = m.otro === m.autor ? limpiarNota(texto) : limpiarMensaje(texto);
  return (
    <form
      ref={forma}
      className="n-edita"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onSubmit={(e) => {
        e.preventDefault();
        if (!limpio) return;
        corregir(m, limpio);
        alCerrar();
      }}
    >
      <AreaTexto ref={campo} value={texto} rows={1} aria-label="Editar mensaje" autoComplete="off" maxLength={2000} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => enterManda(e, forma.current)} />
      <span>
        <button type="button" onClick={alCerrar}>
          Cancelar
        </button>
        <button disabled={!limpio}>Guardar</button>
      </span>
    </form>
  );
}

interface PropsEscribir {
  placeholder: string;
  respuesta?: Movimiento | null;
  alQuitarRespuesta?: () => void;
  /** «¿Qué le falta?»: solo texto. */
  soloTexto?: boolean;
  /** A quién se puede etiquetar con «@» (en un grupo). */
  gente?: readonly string[];
  /** Cada vez que cambia, el campo toma el foco. */
  foco?: number;
  alMandar: (m: MensajePorMandar) => Promise<boolean> | void;
}

export function Escribir({ placeholder, respuesta, alQuitarRespuesta, soloTexto, gente, foco = 0, alMandar }: PropsEscribir) {
  const { yo, nombre, alError } = useMundo();
  const [texto, setTexto] = useState("");
  const campo = useRef<HTMLTextAreaElement>(null);
  const etiquetar = useArrobas(gente, texto, setTexto, campo);
  const puede = usePuedeGrabar();
  const grabadora = useGrabadora((nota) => void alMandar({ nota }), alError);
  const graba = grabadora.ms !== null;
  const dictado = useDictado(setTexto, alError);
  const { bandeja, agregar, quitar, poner } = useBandeja();
  const liga = useLiga(soloTexto || bandeja.length ? "" : texto);
  const archivos = useRef<HTMLInputElement>(null);
  const forma = useRef<HTMLFormElement>(null);
  const encima = useSoltar(forma, !soloTexto && !graba, agregar);
  const preparando = bandeja.some((x) => !x.listo);
  useEffect(() => {
    if (foco) campo.current?.focus({ preventScroll: true });
  }, [foco]);

  const oye = dictado.oye;
  const vivo = useRef({ graba, oye, cancelar: grabadora.cancelar, callar: dictado.parar, alQuitarRespuesta });
  useEffect(() => {
    vivo.current = { graba, oye, cancelar: grabadora.cancelar, callar: dictado.parar, alQuitarRespuesta };
  });
  const algoAbierto = graba || oye || Boolean(respuesta);
  useEffect(() => {
    if (!algoAbierto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector(".n-pop, dialog[open]")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (vivo.current.graba) vivo.current.cancelar();
      else if (vivo.current.oye) vivo.current.callar();
      else vivo.current.alQuitarRespuesta?.();
    };
    window.addEventListener("keydown", tecla, true);
    return () => window.removeEventListener("keydown", tecla, true);
  }, [algoAbierto]);

  // Con el dedo, el campo no se enfoca si el teclado estaba cerrado: lo abriría encima de lo enviado.
  const enfocar = () => {
    if (window.matchMedia("(hover: hover)").matches || document.documentElement.classList.contains("n-teclado")) campo.current?.focus({ preventScroll: true });
    else campo.current?.blur();
  };

  const mandar = async () => {
    const t = texto.trim();
    if (preparando || (!t && !bandeja.length)) return;
    dictado.parar();
    setTexto("");
    poner([]);
    enfocar();
    // Si no salió, lo escrito y lo adjunto regresan al campo.
    if (!bandeja.length) {
      if ((await alMandar({ texto: t, liga: liga.espera() })) === false) setTexto((x) => x || t);
      return;
    }
    // Un mensaje por archivo, en orden; lo escrito va con el primero.
    let antes: Promise<unknown> | undefined;
    const salieron = bandeja.map((x, i) => {
      const p = Promise.resolve(alMandar({ texto: i ? "" : t, archivo: x.listo!, tras: antes }));
      antes = p;
      return p;
    });
    const no = (await Promise.all(salieron)).map((si) => si === false);
    if (no.some(Boolean)) poner((b) => [...bandeja.filter((_, i) => no[i]), ...b]);
    if (no[0]) setTexto((x) => x || t);
  };

  const comun = {
    ref: campo,
    value: texto,
    placeholder,
    "aria-label": placeholder,
    autoComplete: "off",
    maxLength: 2000,
    onPaste: (e: ClipboardEvent) => {
      const pegados = [...e.clipboardData.files];
      // De Excel o Word llega el texto y además una imagen: gana el texto.
      if (soloTexto || !pegados.length || e.clipboardData.getData("text/plain")) return;
      e.preventDefault();
      agregar(pegados);
    },
  };
  return (
    <>
      {respuesta && !graba ? (
        <div className="n-cita">
          <Icono i="regresa" />
          <span>
            <b>{respuesta.autor === yo ? "Respondes a tu mensaje" : `Respondes a ${primero(nombre(respuesta.autor))}`}</b>
            <span>{respuesta.texto}</span>
          </span>
          <button type="button" className="n-x" aria-label="Cancelar respuesta" onClick={alQuitarRespuesta}>
            <Icono i="x" />
          </button>
        </div>
      ) : null}
      {graba ? (
        <div className="n-pie n-grab">
          <button type="button" className="n-x" aria-label="Descartar nota de voz" title="Descartar" onClick={grabadora.cancelar}>
            <Icono i="x" />
          </button>
          <i className="n-rj" />
          <time>{duracionDeVoz(Math.floor((grabadora.ms ?? 0) / 1000))}</time>
          <span className="n-onda viva" aria-hidden="true">
            <Onda de="viva" n={30} />
          </span>
          <button type="button" className="n-env" aria-label="Enviar nota de voz" onClick={grabadora.mandar}>
            <Icono i="sube" />
          </button>
        </div>
      ) : (
        <>
        {bandeja.length ? <Bandeja lista={bandeja} alQuitar={quitar} /> : null}
        {liga.tarjeta ? <LigaPorEnviar liga={liga.tarjeta} alQuitar={liga.quitar} /> : null}
        {encima ? <AquiSueltas /> : null}
        <form
          ref={forma}
          className={`n-pie${soloTexto ? "" : " con-clip"}${dictado.puede ? " con-dicta" : ""}`}
          onSubmit={(e) => {
            e.preventDefault();
            void mandar();
          }}
        >
          {etiquetar.lista}
          {soloTexto ? null : (
            <>
              <button type="button" className="n-clip" aria-label="Adjuntar archivo" title="Adjuntar" onClick={() => archivos.current?.click()}>
                <Icono i="clip" />
              </button>
              <input
                ref={archivos}
                type="file"
                multiple
                hidden
                aria-label="Archivos para enviar"
                onChange={(e) => {
                  agregar([...(e.target.files ?? [])]);
                  e.target.value = "";
                  enfocar();
                }}
              />
            </>
          )}
          <AreaTexto
            {...comun}
            rows={1}
            onChange={(e) => {
              // Si corrijo a mano, deja de oír: lo que siga llegando me lo cambiaría.
              dictado.parar();
              setTexto(e.target.value);
              etiquetar.mover(e);
            }}
            onSelect={etiquetar.mover}
            onKeyDown={(e) => {
              etiquetar.tecla(e);
              if (!e.defaultPrevented) enterManda(e, forma.current);
            }}
          />
          {dictado.puede ? (
            <button type="button" className="n-mic dicta" aria-label="Dictar" title={oye ? "Detener" : "Dictar"} aria-pressed={oye} onClick={() => dictado.alternar(texto)}>
              <Icono i="micro" />
            </button>
          ) : null}
          {texto.trim() || bandeja.length ? (
            <button className="n-env" aria-label="Enviar" aria-disabled={preparando || undefined}>
              <Icono i="sube" />
            </button>
          ) : puede && !soloTexto ? (
            <button type="button" className="n-mic" aria-label="Grabar nota de voz" title="Nota de voz" onClick={() => {
                dictado.parar();
                void grabadora.empezar();
              }}>
              <Rayitas />
            </button>
          ) : null}
        </form>
        </>
      )}
    </>
  );
}

// ── La plática de una ficha ──

/**
 * Va al final de la ficha, abierta: se queda con el espacio que sobra y el campo, abajo.
 * `children` es lo de arriba y `datos`, los detalles, recogidos. Con «Le falta», lo escrito la regresa.
 */
export function ConPlatica({ fichaId, otro, falta, sinChat, alFaltar, datos, children }: { fichaId: string; otro: string; falta?: boolean; sinChat?: boolean; alFaltar?: (motivo: string) => void; datos: ReactNode; children: ReactNode }) {
  const { yo, chat, nombre, escribir, pila, irAMensaje } = useMundo();
  const [si, setSi] = useState(true);
  const [respuesta, setRespuesta] = useState<Movimiento | null>(null);
  const [foco, setFoco] = useState(0);
  const lista = chat.filter((m) => m.fichaId === fichaId);
  const cuantos = lista.filter((m) => m.tipo === "mensaje").length;
  const cima = pila.at(-1);
  const rollo = useRef<HTMLDivElement>(null);
  const hoja = useRef<HTMLDivElement>(null);
  const id = useId();
  useAlFondo(rollo, lista.length, cima);
  // Lo que acabo de mandar queda a la vista aunque la ficha estuviera hasta arriba.
  const mios = lista.filter((m) => m.autor === yo && m.tipo === "mensaje").length;
  const antes = useRef(mios);
  useEffect(() => {
    if (mios > antes.current) aLaPlatica(hoja.current);
    antes.current = mios;
  }, [mios]);
  const quien = primero(nombre(otro));
  useEffect(() => {
    if (falta) aLaPlatica(hoja.current);
  }, [falta]);
  return (
    <>
      <div className="n-sc n-fc" ref={hoja}>
        {children}
        <div className="n-datos">{datos}</div>
        {sinChat ? null : (
          <div className={`n-ac n-pla${si ? " si" : ""}`}>
            <button type="button" aria-expanded={si} aria-controls={id} onClick={() => setSi(!si)}>
              Plática
              <small>{cuantos || ""}</small>
              <Icono i="abajo" />
            </button>
            <div className={`n-ple${si ? " si" : ""}`} id={id}>
              <div ref={rollo}>
                <Burbujas
                  lista={lista}
                  otro={otro}
                  conTitulo={false}
                  vacio="Aún no hablan de esto"
                  alResponder={(m) => {
                    setRespuesta(m);
                    setFoco((n) => n + 1);
                  }}
                  alBuscar={(m) => irAMensaje(m, true)}
                />
              </div>
            </div>
          </div>
        )}
      </div>
      {sinChat && !falta ? null : (
        <div className="n-escribe">
          <Escribir
            key={falta ? "falta" : "chat"}
            placeholder={falta ? "¿Qué le falta?" : respuesta ? "Tu respuesta" : `Escríbele a ${quien} sobre esto`}
            respuesta={falta ? null : respuesta}
            alQuitarRespuesta={() => setRespuesta(null)}
            soloTexto={falta}
            foco={falta ? 1 : foco}
            alMandar={(m) => {
              if (falta) return alFaltar?.(m.texto ?? "");
              setRespuesta(null);
              setSi(true);
              return escribir(otro, { ...m, fichaId, respondeA: m.tras ? null : (respuesta?.id ?? null) });
            }}
          />
        </div>
      )}
    </>
  );
}

const aLaPlatica = (hoja: HTMLElement | null) => hoja?.scrollTo({ top: hoja.scrollHeight, behavior: movimientoReducido() ? "auto" : "smooth" });

export const estiloDeBarra = (pct: number): CSSProperties => ({ transform: `scaleX(${pct / 100})` });
