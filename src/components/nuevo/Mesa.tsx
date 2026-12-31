"use client";

// El tablero del diseño nuevo: el menú de la izquierda (abajo en teléfono), el encabezado y las
// cinco columnas sobre el vidrio. Aquí no hay reglas ni guardado: todo llega de Tablero.tsx.

import { Fragment, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import type { FiltroEquipo } from "@/lib/tablero/chats";
import type { Conversacion } from "@/lib/tablero/delegar";
import { quienAprueba } from "@/lib/tablero/delegar";
import { CLAVES_NUEVO, etiquetaFiltrada, FONDOS, type Tema, type VistaNueva } from "@/lib/tablero/nuevo";
import { CALMAS, dichoHasta, enCalma } from "@/lib/tablero/grupos";
import type { Columna, Etiqueta, Ficha, Filtros } from "@/lib/tablero/tipos";
import type { EstadoArrastre } from "../tablero/useArrastre";
import { useEnNavegador, useGuardado, useMedio } from "../tablero/useGuardado";
import { movimientoReducido } from "../tablero/useFlip";
import type { Notificaciones } from "../tablero/useNotificaciones";
import { Pastilla } from "./Equipo";
import { Detalles, estiloFoto, rutaMini } from "./Escena";
import { Cara, Icono, Isotipo, Dormido } from "./iconos";
import { Menu } from "./Menu";
import { useMundo } from "./mundo";
import { Tarjeta } from "./Tarjeta";
import { BotonFiltro, PastillasFiltro } from "./Filtro";
import { AjusteNotificaciones } from "./AjusteNotificaciones";
import { Puntos, useMenuDeAbajo, useTeclado } from "./Telefono";

export interface Apariencia {
  fondo: string;
  tema: Tema;
  ver: number;
  anima: boolean;
  alFondo: (id: string) => void;
  alTema: () => void;
  alVer: (v: number) => void;
  alAnima: () => void;
  notificaciones: Notificaciones;
}

interface Props {
  columnas: { c: Columna; lista: Ficha[] }[];
  tablero: RefObject<HTMLElement | null>;
  arrastre: EstadoArrastre | null;
  etiquetas: Etiqueta[];
  porId: Map<string, Etiqueta>;
  nombre: (id: string) => string;
  conversaciones: Record<string, Conversacion>;
  hoy: string;
  filtros: Filtros;
  abierta: string | null;
  yo: { nombre: string; foto: string | null };
  apariencia: Apariencia;
  noche: boolean;
  porRevisar: number;
  avisos: { n: number; urge: boolean };
  archivadas: number;
  /** Hoy ya no tiene nada y hoy se cerró al menos una. */
  enCeros: boolean;
  /** Cumpleaños o aniversario: quien llega al encabezado y lo que queda. */
  visita?: ReactNode;
  recuerdo?: ReactNode;
  /** Está el inicio encima. */
  oculta: boolean;
  /** Qué se ve en medio. */
  vista: VistaNueva;
  calendario: ReactNode;
  /** Qué día o semana se ve, y sus botones. */
  tituloCalendario: string;
  mando: ReactNode;
  viene: ReactNode;
  /** Fin de año: la invitación o, ya visto, el número (docs/02, sección 56). */
  fin: ReactNode;
  /** La invitación no cabe en el encabezado del teléfono: va abajo, junto al «+». */
  finInvita: boolean;
  equipo: ReactNode;
  filtroEquipo: FiltroEquipo;
  alFiltroEquipo: (f: FiltroEquipo) => void;
  /** La columna de Chats, junto al menú. */
  chats: ReactNode;
  chatsAbiertos: boolean;
  sinLeer: number;
  /** Lo que esté abierto a la derecha. */
  panel: ReactNode;
  alPresionar: (e: PointerEvent<HTMLElement>) => void;
  alAbrir: (id: string) => void;
  alPalomear: (id: string, origen: { x: number; y: number }) => void;
  alHacer: (id: string) => void;
  alTecla: (e: KeyboardEvent<HTMLElement>, id: string) => void;
  alFiltrar: (etiqueta: string | null) => void;
  /** Cuántas mías ya pasaron su fecha. */
  atrasadas: number;
  alAtrasadas: (si: boolean) => void;
  alCrear: () => void;
  alInicio: () => void;
  alVista: (v: VistaNueva) => void;
  alChats: () => void;
  alBuscar: () => void;
  alAvisos: () => void;
  alArchivar: () => void;
  alArchivo: () => void;
  alConfigurar: () => void;
  alTocarFuera: () => void;
}

export function Mesa({ tablero, ...p }: Props) {
  const { apariencia: a } = p;
  const fondo = FONDOS.find((f) => f.id === a.fondo) ?? FONDOS[0];
  // En el servidor no se sabe qué foto eligió: se pinta al llegar al navegador.
  const enNavegador = useEnNavegador();
  const foto = enNavegador ? estiloFoto(fondo, p.noche) : undefined;
  // La ficha abierta se queda a la vista, junto a su panel.
  const { abierta, vista } = p;
  useEffect(() => {
    if (!abierta || vista !== "dia" || window.innerWidth <= 700) return;
    tablero.current?.querySelector(`.card[data-id="${abierta}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: movimientoReducido() ? "auto" : "smooth" });
  }, [abierta, vista, tablero]);
  // Al volver de Equipo las columnas entran como allá; al abrir la app ya tienen su entrada.
  const [volvio, setVolvio] = useState(false);
  if (vista !== "dia" && !volvio) setVolvio(true);
  const telefono = useMedio("(max-width: 700px)");
  const finAbajo = telefono && p.finInvita;
  const abajo = useMenuDeAbajo(telefono);
  const [menos, setMenos] = useGuardado(CLAVES_NUEVO.menos);
  useTeclado(telefono);
  const riel = useRef<HTMLElement>(null);
  const filtro = {
    vista: vista === "equipo" ? "equipo" : "dia",
    etiquetas: p.etiquetas,
    etiqueta: etiquetaFiltrada(p.filtros),
    estado: vista === "equipo" ? p.filtroEquipo : p.filtros.fechas.includes("late") ? ("atrasados" as const) : "",
    atrasadas: p.atrasadas,
    alEtiqueta: p.alFiltrar,
    alEstado: vista === "equipo" ? p.alFiltroEquipo : (f: FiltroEquipo) => p.alAtrasadas(f === "atrasados"),
  } as const;
  const pendienteDeVer = p.avisos.urge ? " r" : p.porRevisar ? " a" : p.sinLeer || p.avisos.n ? "" : null;
  const avisosDice = `Avisos${p.avisos.n ? `: ${p.avisos.n} ${p.avisos.n === 1 ? "nuevo" : "nuevos"}` : ""}`;
  return (
    <>
      <div className="n-foto" style={foto} aria-hidden="true" />
      <div className={`app n-win${p.panel ? " con-panel" : ""}${p.chatsAbiertos ? " con-chats" : ""}${p.oculta ? " oculta" : ""}${abajo.abierto ? " con-menu" : ""}`} inert={p.oculta} onScrollCapture={abajo.alDesplazar}>
        <div className="n-foto n-vid" style={foto} aria-hidden="true" />
        <div className="n-tinte" aria-hidden="true" />
        {a.anima ? <Detalles fondo={fondo.id} dentro /> : null}

        {telefono ? (
          <button
            type="button"
            className="n-abremenu"
            aria-label={`Menú${pendienteDeVer === null ? "" : ", hay novedades"}`}
            aria-expanded={abajo.abierto}
            onClick={() => {
              abajo.setAbierto(true);
              requestAnimationFrame(() => riel.current?.querySelector<HTMLElement>("[aria-current]")?.focus({ preventScroll: true }));
            }}
          >
            <Icono i="menu" />
            {pendienteDeVer === null ? null : <i className={`n-punto${pendienteDeVer}`} />}
          </button>
        ) : null}
        <nav className="n-riel" aria-label="Principal" ref={riel}>
          <button type="button" className="n-logo" aria-label="Ir al inicio" title="Inicio" onClick={p.alInicio}>
            <Isotipo />
          </button>
          <Pastilla de="[aria-current]" clave={vista} />
          <button type="button" className="n-uno" aria-current={vista === "dia" ? "page" : undefined} aria-label="Mi día" title="Mi día" onClick={() => p.alVista("dia")}>
            <Icono i="tablero" />
          </button>
          <button type="button" className="n-calendario" aria-current={vista === "calendario" ? "page" : undefined} aria-label="Calendario" title="Calendario" onClick={() => p.alVista("calendario")}>
            <Icono i="calendario" />
          </button>
          <button type="button" className="n-dos" aria-label={`Equipo${p.porRevisar ? `: ${p.porRevisar} por revisar` : ""}`} title="Equipo" aria-current={vista === "equipo" ? "page" : undefined} onClick={() => p.alVista("equipo")}>
            <Icono i="equipo" />
            {p.porRevisar ? <span className="n-num a">{p.porRevisar}</span> : null}
          </button>
          <button type="button" className="n-tres" aria-label={`Chats${p.sinLeer ? `: ${p.sinLeer} sin leer` : ""}`} title="Chats" aria-pressed={p.chatsAbiertos} onClick={p.alChats}>
            <Icono i="burbuja" />
            {p.sinLeer ? <span className="n-num">{p.sinLeer}</span> : null}
          </button>
          {telefono ? (
            <button type="button" className="n-cuatro" aria-label={avisosDice} title="Avisos" onClick={p.alAvisos}>
              <Icono i="campana" />
              {p.avisos.n ? <i className={`n-punto${p.avisos.urge ? " r" : ""}`} /> : null}
            </button>
          ) : (
            <>
              <button type="button" className="n-menos" aria-label={menos ? "Mostrar más" : "Mostrar menos"} title={menos ? "Mostrar más" : "Mostrar menos"} aria-expanded={!menos} aria-controls="n-otros" onClick={() => setMenos(menos ? "" : "1")}>
                <Icono i="abajo" />
              </button>
              <div className="n-otros" id="n-otros" inert={Boolean(menos)}>
                <div>
                  <button type="button" className="n-cuatro" aria-label="Buscar" title="Buscar" aria-haspopup="dialog" onClick={p.alBuscar}>
                    <Icono i="lupa" />
                  </button>
                </div>
              </div>
              <button type="button" className="n-luz" aria-label={a.tema === "claro" ? "Modo oscuro" : "Modo claro"} title={a.tema === "claro" ? "Modo oscuro" : "Modo claro"} onClick={a.alTema}>
                <Icono i={a.tema === "claro" ? "sol" : "luna"} />
              </button>
            </>
          )}
          <MenuYo yo={p.yo} apariencia={a} alInicio={p.alInicio} alConfigurar={p.alConfigurar} />
        </nav>

        {p.chats}
        <div className="n-esc" onClick={(e) => p.panel && !(e.target as Element).closest("button, .card, input") && p.alTocarFuera()}>
          <header>
            <h1 key={vista}>{vista === "dia" ? "Mi día" : vista === "equipo" ? "Equipo" : p.tituloCalendario}</h1>
            {vista === "calendario" ? p.mando : <BotonFiltro {...filtro} />}
            {vista === "dia" && !p.visita ? p.viene : null}
            {finAbajo ? null : p.fin}
            {telefono ? (
              <button type="button" className="n-x n-lupa" aria-label="Buscar" title="Buscar" aria-haspopup="dialog" onClick={p.alBuscar}>
                <Icono i="lupa" />
              </button>
            ) : null}
            {vista === "calendario" ? null : <PastillasFiltro {...filtro} />}
            {vista === "dia" ? p.visita : null}
            {telefono ? (
              vista === "calendario" ? null : <Puntos vista={vista} />
            ) : (
              <button type="button" className="n-x n-campana" aria-label={avisosDice} title="Avisos" onClick={p.alAvisos}>
                <Icono i="campana" />
                {p.avisos.n ? <i className={`n-punto${p.avisos.urge ? " r" : ""}`} /> : null}
              </button>
            )}
          </header>
          <main className={`n-tablero${volvio ? " vuelve" : ""}`} id="board" ref={tablero} hidden={vista !== "dia"} aria-label="Tablero" onPointerDown={p.alPresionar}>
            {p.columnas.map(({ c, lista }) => (
              <UnaColumna key={c.id} {...p} c={c} lista={lista} />
            ))}
          </main>
          {vista === "equipo" ? p.equipo : vista === "calendario" ? p.calendario : null}
        </div>
        {p.recuerdo}
        {finAbajo && vista === "dia" ? p.fin : null}
        {p.panel}
        <button type="button" className="n-fab" aria-label="Nuevo pendiente" title="Nuevo pendiente" onClick={p.alCrear}>
          <Icono i="mas" />
        </button>
      </div>
    </>
  );
}

function UnaColumna({ c, lista, ...p }: Omit<Props, "tablero"> & { c: Columna; lista: Ficha[] }) {
  const aqui = p.arrastre?.col === c.id ? p.arrastre : null;
  const hueco = aqui ? <div className="placeholder" style={{ height: aqui.alto }} aria-hidden="true" /> : null;
  const hecho = c.id === "done";
  return (
    <section className={`column n-col${aqui ? " is-target" : ""}`} id={`col-${c.id}`} data-col={c.id} aria-labelledby={`h-${c.id}`}>
      <div className="n-ct">
        <h2 id={`h-${c.id}`}>{c.nombre}</h2>
        <small className="count">{lista.length || ""}</small>
        {hecho && lista.length ? (
          <button type="button" className="n-x" aria-label="Archivar lo hecho" title="Archivar lo hecho" onClick={p.alArchivar}>
            <Icono i="caja" />
          </button>
        ) : null}
      </div>
      <div className="list n-lista" role="list">
          {lista.map((f) => {
            const aprueba = quienAprueba(f);
            return (
              <Fragment key={f.id}>
                {aqui && aqui.antesDe === f.id && f.id !== aqui.id ? hueco : null}
                <Tarjeta
                  ficha={f}
                  etiqueta={f.tagId ? p.porId.get(f.tagId) : undefined}
                  remitente={f.sentBy ? p.nombre(f.sentBy) : ""}
                  aprueba={aprueba ? p.nombre(aprueba) : ""}
                  conversacion={f.sentBy ? p.conversaciones[f.id] : undefined}
                  hoy={p.hoy}
                  esOrigen={p.arrastre?.id === f.id}
                  abierta={p.abierta === f.id}
                  alAbrir={p.alAbrir}
                  alPalomear={p.alPalomear}
                  alHacer={p.alHacer}
                  alTecla={p.alTecla}
                />
              </Fragment>
            );
          })}
          {aqui && aqui.antesDe === null ? hueco : null}
        {c.id === "doing" && p.enCeros && !lista.length && !aqui ? (
          <div className="n-ceros" role="listitem">
            <Dormido />
            Hoy ya quedó
          </div>
        ) : null}
        {hecho && p.archivadas ? (
          <div role="listitem">
            <button type="button" className="n-arch" onClick={p.alArchivo}>
              Archivo <small>{p.archivadas}</small>
              <Icono i="adelante" />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function MenuYo({ yo, apariencia: a, alInicio, alConfigurar }: { yo: Props["yo"]; apariencia: Apariencia; alInicio: () => void; alConfigurar: () => void }) {
  const { grupos, zona, hoy } = useMundo();
  const [ancla, setAncla] = useState<HTMLElement | null>(null);
  /** Por cuánto tiempo no molestar. */
  const [calmas, setCalmas] = useState<HTMLElement | null>(null);
  const telefono = useMedio("(max-width: 700px)");
  const calma = enCalma(grupos.lado, new Date().getTime()) ? grupos.lado.calmaHasta : null;
  return (
    <>
      <button
        type="button"
        className="n-yo"
        aria-label={`${yo.nombre}: fondo y configuración`}
        title={yo.nombre}
        aria-haspopup="menu"
        aria-expanded={ancla !== null}
        onClick={(e) => {
          const b = e.currentTarget;
          setCalmas(null);
          setAncla(ancla || calmas ? null : b);
        }}
      >
        <Cara nombre={yo.nombre} foto={yo.foto} vivo />
      </button>
      {ancla ? (
        <Menu
          ancla={ancla}
          nombre="Fondo y configuración"
          ancho
          alCerrar={() => setAncla(null)}
          cabeza={
            <>
              <div className="n-fondos" role="group" aria-label="Fondo">
                {FONDOS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={f.id === a.fondo}
                    aria-label={f.nombre}
                    title={f.nombre}
                    style={{ backgroundImage: `url("${rutaMini(f.id)}")` }}
                    onClick={() => a.alFondo(f.id)}
                  />
                ))}
              </div>
              <label className="n-ver">
                Cuánto se ve el fondo
                <input type="range" className="n-rango" min={0} max={100} value={a.ver} style={{ "--p": `${a.ver}%` } as CSSProperties} onChange={(e) => a.alVer(Number(e.target.value))} />
              </label>
              <div className="n-anima">
                <span id="n-anima">Animaciones de fondo</span>
                <button type="button" className="n-sw" role="switch" aria-checked={a.anima} aria-labelledby="n-anima" onClick={a.alAnima} />
              </div>
              <AjusteNotificaciones {...a.notificaciones} />
            </>
          }
          opciones={[
            ...(grupos.hay
              ? [
                  calma
                    ? { texto: `No molestar ${dichoHasta(calma, zona, hoy).toLowerCase()}`, puesta: true, alElegir: () => grupos.calmar(null) }
                    : { texto: "No molestar", alElegir: () => setCalmas(ancla) },
                ]
              : []),
            ...(telefono ? [{ texto: a.tema === "claro" ? "Modo oscuro" : "Modo claro", alElegir: a.alTema }, { texto: "Inicio", alElegir: alInicio }] : []),
            { texto: "Configuración", alElegir: alConfigurar },
          ]}
        />
      ) : null}
      {calmas ? <Menu ancla={calmas} nombre="No molestar" alCerrar={() => setCalmas(null)} opciones={CALMAS.map((c) => ({ texto: c.texto, alElegir: () => grupos.calmar(c.id) }))} /> : null}
    </>
  );
}
