"use client";

// El tablero (Fase 2 del backlog). Muestra cada cambio al instante con las reglas puras de
// src/lib/tablero/reglas.ts y lo guarda después en el repositorio: la base real (acciones de
// servidor) o la memoria (/prueba y pruebas). Lo que regresa el guardado manda.
//
// Deshacer (5 s): regresa las fichas tocadas a como estaban. Eliminar se aplaza hasta que el
// aviso se va, así «Deshacer» no tiene que volver a crear nada. El estatus y el avance no se
// deshacen (como en el prototipo): quedan en el historial.
//
// Fase 3: último estatus y avance (en la hoja), búsqueda y filtros con pastillas (no se guardan
// entre sesiones) y vista expandida o compacta (se guarda por usuario).

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react";
import { fechaCorta, fechaLarga, relojDe } from "@/lib/tablero/fechas";
import {
  alternarHecho,
  cambiarAvance,
  cambiarEstatus,
  coincide,
  combinar,
  crear,
  creadasPor,
  deColumna,
  deshacer,
  destinoConTeclado,
  editar,
  eliminar,
  hayFiltros,
  limpiarTitulo,
  mover,
  primeraDe,
  valoresPorFiltro,
  type ContextoFiltros,
  type Flecha,
} from "@/lib/tablero/reglas";
import { repositorioEnMemoria, type RepositorioTablero } from "@/lib/tablero/repositorio";
import { repositorioServidor } from "@/lib/tablero/repositorio-servidor";
import {
  COLUMNAS,
  columna,
  SIN_FILTROS,
  type ColumnaId,
  type EntradaHistorial,
  type Etiqueta,
  type Ficha,
  type Filtros,
  type Persona,
  type Resultado,
  type Vista,
} from "@/lib/tablero/tipos";
import { Cielo } from "../cielo/Cielo";
import { celebrar, type Punto } from "../cielo/confeti";
import { RelojDelDia } from "../cielo/RelojDelDia";
import { Aviso, type DatosAviso } from "./Aviso";
import { BarraFiltros } from "./BarraFiltros";
import { Columna } from "./Columna";
import { Compositor } from "./Compositor";
import { gruposDeFiltro } from "./gruposDeFiltro";
import { HojaFicha, type CierreHoja, type ValoresHoja } from "./HojaFicha";
import { HojaFiltros } from "./HojaFiltros";
import { IconoEnviados, IconoFiltros, IconoMas } from "./iconos";
import { useArrastre } from "./useArrastre";
import { movimientoReducido, useFlip } from "./useFlip";
import { BotonVista, MenuMas } from "./Vista";
import "./tablero.css";
import "./fase3.css";
import "./fase4.css";
import "./fase5.css";
import { Campana } from "./Campana";
import { destinoAviso, type Aviso as AvisoCampana } from "@/lib/tablero/avisos";
import { diaLocal, haceCuanto } from "@/lib/tiempo/tiempo";
import type { EnvioDePrueba, RecibidaDePrueba } from "@/lib/tablero/datos-de-prueba";
import { regresarRetirada, type Conversacion } from "@/lib/tablero/delegar";
import { repositorioDelegarEnMemoria, type RepositorioDelegar } from "@/lib/tablero/repositorio-delegar";
import { repositorioDelegarServidor } from "@/lib/tablero/repositorio-delegar-servidor";
import { HiloConversacion } from "./HiloConversacion";
import { PanelEnviados } from "./PanelEnviados";
import { useTiempoReal, type CambioEnVivo } from "./useTiempoReal";

const PISTA = "mi-dia-pista-arrastre";
const DURACION_AVISO = 5000;
const CURVA = "cubic-bezier(.2,.8,.2,1)";

/** Id de una ficha nueva. `randomUUID` solo existe en https o localhost; en http (un teléfono
    abriendo `pnpm dev` por la red local) se arma igual, versión 4, con getRandomValues. */
function nuevoId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

// La pista de arrastre se recuerda en este navegador (una comodidad, no un dato del usuario).
const sinSuscripcion = () => () => {};
function pistaYaVista(): boolean {
  try {
    return localStorage.getItem(PISTA) !== null;
  } catch {
    return false;
  }
}

export interface PropsTablero {
  /** «base»: guarda en Supabase con la sesión de quien entra. «memoria»: nada sale de la página. */
  modo: "base" | "memoria";
  fichasIniciales: Ficha[];
  etiquetas: Etiqueta[];
  /** La gente del equipo: «Enviado por» y buscar por remitente. */
  personas: Persona[];
  /** El id de quien entra (no sale en «Enviado por»). */
  yo: string;
  /** Vista guardada (users.view). */
  vistaInicial: Vista;
  /** Solo en memoria: el historial de cada ficha. */
  historialInicial?: Record<string, EntradaHistorial[]>;
  /** Zona horaria IANA del usuario. */
  zona: string;
  /** «Hoy» calculado en el servidor, para pintar igual antes de hidratar. */
  hoyInicial: string;
  /** Mensajes y toques de las fichas recibidas, leídos en el servidor (Fase 4). */
  conversacionesIniciales?: Record<string, Conversacion>;
  /** Solo en memoria: lo enviado y las conversaciones de las recibidas (Fase 4). */
  enviosIniciales?: EnvioDePrueba[];
  recibidasIniciales?: Record<string, RecibidaDePrueba>;
  /** Mis avisos sin ver, leídos en el servidor (Fase 5). En memoria van al repositorio. */
  avisosIniciales?: AvisoCampana[];
}

type Hoja = { tipo: "editar"; id: string } | { tipo: "crear"; col: ColumnaId };

interface BorradoPendiente {
  id: string;
  timer: number;
}

export function Tablero({
  modo,
  fichasIniciales,
  etiquetas,
  personas,
  yo,
  vistaInicial,
  historialInicial,
  zona,
  hoyInicial,
  conversacionesIniciales,
  enviosIniciales,
  recibidasIniciales,
  avisosIniciales,
}: PropsTablero) {
  const [fichas, setFichas] = useState<Ficha[]>(fichasIniciales);
  const fichasRef = useRef(fichas);
  const [hoy, setHoy] = useState(hoyInicial);
  const [hoja, setHoja] = useState<Hoja | null>(null);
  const [compositor, setCompositor] = useState<ColumnaId | null>(null);
  const [aviso, setAviso] = useState<DatosAviso | null>(null);
  const [avisoVisible, setAvisoVisible] = useState(false);
  const [anuncio, setAnuncio] = useState("");
  const pistaVista = useSyncExternalStore(sinSuscripcion, pistaYaVista, () => true);
  const [pistaOculta, setPistaOculta] = useState(false);
  const pista = !pistaVista && !pistaOculta;
  const [colActual, setColActual] = useState<ColumnaId | null>(null);
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS);
  const filtrosRef = useRef(filtros);
  filtrosRef.current = filtros;
  const [hojaFiltros, setHojaFiltros] = useState(false);
  const [vista, setVista] = useState<Vista>(vistaInicial);
  const alturasAntes = useRef<Map<HTMLElement, number> | null>(null);

  const tablero = useRef<HTMLElement>(null);
  const repo = useRef<RepositorioTablero | null>(null);
  if (repo.current === null) {
    repo.current = modo === "base" ? repositorioServidor : repositorioEnMemoria(fichasIniciales, zona, historialInicial);
  }
  const cola = useRef<Promise<unknown>>(Promise.resolve());
  const pendientes = useRef(new Map<string, number>());
  const borrado = useRef<BorradoPendiente | null>(null);
  const timerAviso = useRef(0);
  const enfocar = useRef<string | null>(null);
  const pulso = useRef<string | null>(null);
  const fiesta = useRef<{ id: string; grande: boolean; origen?: Punto } | null>(null);
  const prepararFlip = useFlip(tablero);

  // ── Delegar (Fase 4) ──
  const [repoDelegar] = useState<RepositorioDelegar>(() =>
    modo === "base"
      ? repositorioDelegarServidor
      : repositorioDelegarEnMemoria(yo, zona, enviosIniciales, recibidasIniciales, modo === "memoria" ? avisosIniciales : []),
  );
  const [conversaciones, setConversaciones] = useState<Record<string, Conversacion>>(conversacionesIniciales ?? {});
  const [panelEnviados, setPanelEnviados] = useState<{
    abierto: boolean;
    persona: string | null;
    estado?: "open" | "done";
    fila?: string | null;
  }>({ abierto: false, persona: null });
  // ── La campana (Fase 5) ──
  const [avisos, setAvisos] = useState<AvisoCampana[]>(avisosIniciales ?? []);
  const recargarAvisos = useCallback(async () => {
    try {
      setAvisos(await repoDelegar.avisos());
    } catch {
      // sin conexión: se quedan los que había
    }
  }, [repoDelegar]);
  /** Sube cuando llega algo en tiempo real: la conversación abierta y Enviados se vuelven a leer. */
  const [versionVivo, setVersionVivo] = useState(0);
  const recargarConversaciones = useCallback(async () => {
    const ids = fichasRef.current.filter((f) => f.sentBy).map((f) => f.id);
    if (!ids.length) return;
    try {
      const nuevas = await repoDelegar.conversaciones(ids);
      setConversaciones(nuevas);
    } catch {
      // sin conexión: se quedan los conteos que había
    }
  }, [repoDelegar]);

  const porId = useMemo(() => new Map(etiquetas.map((t) => [t.id, t])), [etiquetas]);
  const nombres = useMemo(() => new Map(personas.map((p) => [p.id, p.name])), [personas]);
  const nombre = useCallback((id: string) => nombres.get(id) ?? "", [nombres]);
  const grupos = useMemo(() => gruposDeFiltro(personas, yo, etiquetas), [personas, yo, etiquetas]);
  const reloj = useCallback(() => relojDe(zona), [zona]);

  // ── Filtros ──
  const contexto = useMemo<ContextoFiltros>(
    () => ({ hoy, etiqueta: (id) => porId.get(id)?.name ?? "", persona: nombre }),
    [hoy, porId, nombre],
  );
  const contextoRef = useRef(contexto);
  contextoRef.current = contexto;
  const filtrando = hayFiltros(filtros);
  /** Lo que se ve de una columna: con filtros, solo lo que pasa. */
  const visiblesDe = useCallback(
    (lista: readonly Ficha[], col: ColumnaId) => {
      const todas = deColumna(lista, col);
      const f = filtrosRef.current;
      return hayFiltros(f) ? todas.filter((x) => coincide(x, f, contextoRef.current)) : todas;
    },
    [],
  );
  const cambiarFiltros = useCallback(
    (f: Filtros) => {
      prepararFlip(280, true);
      setFiltros(f);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const limpiarFiltros = useCallback(() => cambiarFiltros(SIN_FILTROS), [cambiarFiltros]);

  // ── Estado de las fichas ──
  const ponerFichas = useCallback((nuevas: Ficha[]) => {
    fichasRef.current = nuevas;
    setFichas(nuevas);
  }, []);

  // Al llegar una ficha a Hecho (02 §12): confeti chico desde la palomita, o grande si ya no
  // queda ningún pendiente. Se dispara después de pintar; devuelve el aviso del tablero limpio.
  const alTerminar = useCallback((despues: Ficha[], id: string, origen?: Punto): string | null => {
    const limpio = !despues.some((f) => f.col !== "done");
    fiesta.current = { id, grande: limpio, origen };
    return limpio ? "Todo hecho. Tablero limpio." : null;
  }, []);

  const anunciar = useCallback((texto: string) => {
    setAnuncio("");
    setTimeout(() => setAnuncio(texto), 30);
  }, []);

  // ── Avisos ──
  const ocultarAviso = useCallback(() => {
    clearTimeout(timerAviso.current);
    setAvisoVisible(false);
  }, []);

  /** El borrado aplazado se manda cuando ya no se puede deshacer. */
  const confirmarBorrado = useCallback(() => {
    const b = borrado.current;
    if (!b) return;
    borrado.current = null;
    clearTimeout(b.timer);
    guardar([b.id], () => repo.current!.eliminar(b.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mostrarAviso = useCallback(
    (texto: string, boton?: DatosAviso["boton"]) => {
      confirmarBorrado();
      clearTimeout(timerAviso.current);
      setAviso({ n: Date.now(), texto, boton });
      setAvisoVisible(true);
      timerAviso.current = window.setTimeout(() => setAvisoVisible(false), DURACION_AVISO);
    },
    [confirmarBorrado],
  );

  // ── Guardar: en orden, uno por uno; si falla, se vuelve a cargar el tablero ──
  const recargar = useCallback(async () => {
    try {
      const desdeLaBase = await repo.current!.cargar();
      pendientes.current.clear();
      ponerFichas(desdeLaBase);
    } catch {
      // sin conexión: se queda lo que hay en pantalla
    }
    mostrarAviso("No se pudo guardar. Revisa tu conexión.");
  }, [ponerFichas, mostrarAviso]);

  const fusionar = useCallback(
    (guardadas: Ficha[]) => {
      const listas = guardadas.filter((g) => !pendientes.current.get(g.id));
      if (!listas.length) return;
      const porGuardada = new Map(listas.map((g) => [g.id, g]));
      ponerFichas(fichasRef.current.map((f) => porGuardada.get(f.id) ?? f));
    },
    [ponerFichas],
  );

  function guardar(ids: string[], operacion: () => Promise<Ficha[] | void>) {
    for (const id of ids) pendientes.current.set(id, (pendientes.current.get(id) ?? 0) + 1);
    cola.current = cola.current.then(async () => {
      let guardadas: Ficha[] | void = undefined;
      let fallo = false;
      try {
        guardadas = await operacion();
      } catch (error) {
        console.error(error);
        fallo = true;
      }
      for (const id of ids) {
        const n = (pendientes.current.get(id) ?? 1) - 1;
        if (n > 0) pendientes.current.set(id, n);
        else pendientes.current.delete(id);
      }
      if (fallo) await recargar();
      else if (guardadas) fusionar(guardadas);
    });
  }

  const idsDe = (r: Resultado) => [...new Set([...r.despues.map((f) => f.id), ...r.borradas, ...r.antes.map((f) => f.id)])];

  /** Deshacer la última operación: el tablero queda idéntico a antes. */
  const deshacerUltima = useCallback(
    (r: Resultado) => {
      prepararFlip(280, true);
      ponerFichas(deshacer(fichasRef.current, r));
      const borrar = creadasPor(r);
      const regresar = r.antes.filter((a) => !r.borradas.includes(a.id));
      if (borrar.length || regresar.length) guardar(idsDe(r), () => repo.current!.restaurar(regresar, borrar));
      anunciar("Cambio deshecho");
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ponerFichas, prepararFlip, anunciar],
  );

  /** Persistir un movimiento ya aplicado en pantalla. */
  function guardarMovimiento(r: Resultado, id: string) {
    const movida = r.despues.find((f) => f.id === id)!;
    const otras = r.despues.filter((f) => f.id !== id).map((f) => ({ id: f.id, position: f.position }));
    guardar(idsDe(r), () => repo.current!.mover(id, movida.col, movida.position, otras));
  }

  // ── Mover ──
  const moverFicha = useCallback(
    (
      id: string,
      col: ColumnaId,
      antesDe: string | null,
      op: { flip?: boolean; mensaje?: string; enfocar?: boolean; origen?: Punto } = {},
    ) => {
      const antes = fichasRef.current.find((f) => f.id === id);
      const r = mover(fichasRef.current, id, col, antesDe, reloj());
      if (!antes || !r) {
        if (op.enfocar) enfocar.current = id;
        return null;
      }
      if (op.flip !== false) prepararFlip(280, true);
      const cambioCol = antes.col !== col;
      if (cambioCol) pulso.current = id;
      if (op.enfocar) enfocar.current = id;
      ponerFichas(r.fichas);
      guardarMovimiento(r, id);
      // Cambiar de columna apaga «Urge» (la base lo hace con un trigger; aquí, para verlo al instante).
      if (cambioCol && antes.sentBy) {
        setConversaciones((c) => (c[id]?.urgePor ? { ...c, [id]: { ...c[id], urgePor: null, urgeSinVer: false } } : c));
        // «Te envió un pendiente» queda visto al moverla (en la base, un trigger; aquí, después de guardar).
        void cola.current.then(() => repoDelegar.alMover(id)).then(recargarAvisos);
      }
      const lista = deColumna(r.fichas, col);
      const titulo = r.despues.find((f) => f.id === id)!.title;
      anunciar(`${titulo}: ${columna(col).nombre}, posición ${lista.findIndex((f) => f.id === id) + 1} de ${lista.length}`);
      if (cambioCol) {
        const limpio = col === "done" ? alTerminar(r.fichas, id, op.origen) : null;
        const texto = limpio ?? op.mensaje ?? (col === "done" ? "Marcado como hecho" : `Movido a ${columna(col).nombre}`);
        mostrarAviso(texto, { etiqueta: "Deshacer", alHacer: () => deshacerUltima(r) });
      }
      return r;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reloj, prepararFlip, ponerFichas, anunciar, mostrarAviso, deshacerUltima, alTerminar],
  );

  const palomear = useCallback(
    (id: string, origen?: Punto) => {
      const ficha = fichasRef.current.find((f) => f.id === id);
      if (!ficha) return;
      const a = alternarHecho(fichasRef.current, id, reloj());
      if (!a) return;
      moverFicha(id, a.destino, primeraDe(fichasRef.current, a.destino, id), {
        mensaje: ficha.col === "done" ? `Regresó a ${columna(a.destino).nombre}` : "Marcado como hecho",
        origen,
      });
    },
    [reloj, moverFicha],
  );

  // ── Arrastre ──
  const ocultarPista = useCallback(() => {
    setPistaOculta(true);
    try {
      localStorage.setItem(PISTA, "1");
    } catch {
      // sin almacenamiento: la pista vuelve a salir la próxima vez
    }
  }, []);

  const { arrastre, alPresionar, suprimirClic, arrastrando } = useArrastre({
    tablero,
    prepararFlip,
    anunciar,
    alEmpezar: () => {
      setCompositor(null);
      ocultarAviso();
    },
    alSoltar: (id, col, antesDe, origen) => {
      const r = moverFicha(id, col, antesDe, { flip: false, enfocar: true, origen });
      if (r) ocultarPista();
    },
    alCancelar: (id) => {
      enfocar.current = id;
    },
  });

  // ── Teclado sobre una ficha: Enter o Espacio la abre; Mayús + flechas la mueve ──
  const alTecla = useCallback(
    (e: KeyboardEvent<HTMLElement>, id: string) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        abrirFicha(id);
        return;
      }
      if (!e.shiftKey || !e.key.startsWith("Arrow")) return;
      e.preventDefault();
      const ficha = fichasRef.current.find((f) => f.id === id);
      if (!ficha) return;
      const destino = destinoConTeclado((c) => visiblesDe(fichasRef.current, c), ficha, e.key as Flecha);
      if (!destino) return;
      moverFicha(id, destino.col, destino.antesDeId, { enfocar: true });
      if (destino.col !== ficha.col) irAColumna(destino.col);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [moverFicha, visiblesDe],
  );

  const alAbrir = useCallback(
    (id: string) => {
      if (suprimirClic()) return;
      abrirFicha(id);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [suprimirClic],
  );

  const alPalomear = useCallback(
    (id: string, origen: Punto) => {
      if (suprimirClic()) return;
      palomear(id, origen);
    },
    [suprimirClic, palomear],
  );

  // ── Crear ──
  // Lo nuevo hereda los filtros activos cuando son únicos (docs/02, sección 2); si aun así el
  // filtro lo oculta, el aviso lo dice y ofrece «Ver todo».
  function crearFicha(valores: Partial<ValoresHoja> & { title: string; col: ColumnaId }, rapido: boolean) {
    const { estatus, avance: _avance, ...datos } = valores;
    void _avance;
    const ahora = reloj();
    const r = crear(
      fichasRef.current,
      { id: nuevoId(), ...valoresPorFiltro(filtrosRef.current, ahora.hoy), ...datos },
      ahora,
    );
    if (!r) return;
    const nueva = r.despues[0];
    const conEstatus = estatus ? cambiarEstatus(nueva, estatus, ahora) : null;
    const pintada = conEstatus ? conEstatus.ficha : nueva;
    prepararFlip(280, true);
    pulso.current = nueva.id;
    if (!rapido) enfocar.current = nueva.id;
    ponerFichas(conEstatus ? r.fichas.map((f) => (f.id === nueva.id ? pintada : f)) : r.fichas);
    guardar([nueva.id], () => repo.current!.crear(nueva));
    if (conEstatus) guardar([nueva.id], () => repo.current!.estatus(nueva.id, pintada.statusText));
    tablero.current?.querySelector<HTMLElement>(`#col-${nueva.col} .list`)?.scrollTo({ top: 0 });
    anunciar(`Agregado a ${columna(nueva.col).nombre}: ${nueva.title}`);
    if (hayFiltros(filtrosRef.current) && !coincide(pintada, filtrosRef.current, contextoRef.current)) {
      mostrarAviso("Agregado, pero el filtro lo oculta", { etiqueta: "Ver todo", alHacer: limpiarFiltros });
      return;
    }
    if (!rapido) {
      irAColumna(nueva.col);
      mostrarAviso(`Agregado a ${columna(nueva.col).nombre}`, { etiqueta: "Deshacer", alHacer: () => deshacerUltima(r) });
    }
  }

  // ── Delegar: abrir una recibida, enviar, retirar y lo que llega en tiempo real (Fase 4) ──

  /** Abre la hoja. Si me la enviaron: deja de ser nueva y el toque queda visto («Urge» sigue). */
  function abrirFicha(id: string) {
    setHoja({ tipo: "editar", id });
    const f = fichasRef.current.find((x) => x.id === id);
    if (!f?.sentBy) return;
    if (f.isNew) ponerFichas(fichasRef.current.map((x) => (x.id === id ? { ...x, isNew: false } : x)));
    setConversaciones((c) => (c[id]?.urgeSinVer ? { ...c, [id]: { ...c[id], urgeSinVer: false } } : c));
    repoDelegar
      .abrir(id)
      .then(recargarAvisos)
      .catch(() => undefined);
  }

  /** Cada aviso es un atajo a su lugar (docs/04). */
  function elegirAviso(a: AvisoCampana) {
    const destino = destinoAviso(a);
    if (destino.tipo === "enviados") {
      setPanelEnviados({ abierto: true, persona: destino.persona, estado: destino.estado, fila: destino.conversacion ? a.fichaId : null });
      return;
    }
    const f = fichasRef.current.find((x) => x.id === a.fichaId);
    if (!f) {
      void recargarAvisos();
      return;
    }
    irAColumna(f.col);
    abrirFicha(a.fichaId);
  }

  function marcarTodoVisto() {
    setAvisos([]);
    repoDelegar
      .marcarTodoVisto()
      .catch(() => mostrarAviso("No se pudo guardar. Revisa tu conexión."))
      .finally(recargarAvisos);
  }

  function avisarEnviado(para: string, titulo: string) {
    anunciar(`Enviado a ${nombre(para)}: ${titulo}`);
    mostrarAviso(`Enviado a ${nombre(para)}`, { etiqueta: "Ver", alHacer: () => setPanelEnviados({ abierto: true, persona: para }) });
  }

  /** Enviar una ficha que ya está en mi tablero: deja mi tablero y llega al Recibidos del otro. */
  function enviarExistente(ficha: Ficha, v: ValoresHoja) {
    const id = ficha.id;
    const e = editar(fichasRef.current, id, { title: v.title, notes: v.notes, tagId: v.tagId, priority: v.priority, dueOn: v.dueOn });
    const nueva = e ? e.despues[0] : ficha;
    const estatus = v.estatus.replace(/\s+/g, " ").trim();
    prepararFlip(280, true);
    ponerFichas(fichasRef.current.filter((f) => f.id !== id));
    guardar([id], async () => {
      if (e) {
        await repo.current!.editar(id, { title: nueva.title, notes: nueva.notes, tagId: nueva.tagId, priority: nueva.priority, dueOn: nueva.dueOn });
      }
      if (estatus && estatus !== ficha.statusText) await repo.current!.estatus(id, estatus);
      await repoDelegar.enviar(nueva, v.para);
    });
    avisarEnviado(v.para, nueva.title);
  }

  /** Crear con «Para»: se crea y se envía; nunca aparece en mi tablero. */
  function enviarNueva(v: ValoresHoja) {
    const ahora = reloj();
    const r = crear([], { id: nuevoId(), col: "todo", title: v.title, notes: v.notes, tagId: v.tagId, priority: v.priority, dueOn: v.dueOn }, ahora);
    if (!r) return;
    const nueva = r.despues[0];
    const estatus = v.estatus.replace(/\s+/g, " ").trim();
    guardar([nueva.id], async () => {
      await repo.current!.crear(nueva);
      if (estatus) await repo.current!.estatus(nueva.id, estatus);
      await repoDelegar.enviar(nueva, v.para);
    });
    avisarEnviado(v.para, nueva.title);
  }

  /** Retirar desde Enviados: regresa arriba de mi Por hacer, sin remitente. */
  const retirarEnviada = useCallback(
    async (id: string) => {
      try {
        const [f] = await repoDelegar.retirar(id);
        if (!f) return false;
        prepararFlip(280, true);
        pulso.current = f.id;
        ponerFichas(regresarRetirada(fichasRef.current, f, reloj()));
        anunciar(`Regresó a tu Por hacer: ${f.title}`);
        mostrarAviso("Regresó a tu Por hacer");
        return true;
      } catch {
        mostrarAviso("No se pudo retirar: ya la acomodó o no hay conexión.");
        return false;
      }
    },
    [repoDelegar, prepararFlip, ponerFichas, reloj, anunciar, mostrarAviso],
  );

  const errorDelegar = useCallback((texto: string) => mostrarAviso(texto), [mostrarAviso]);

  /** Lo que llega en tiempo real: la ficha nueva en Recibidos, los mensajes y los toques. */
  const alCambioEnVivo = useCallback(
    (que: Set<CambioEnVivo>) => {
      if (que.has("fichas")) {
        cola.current = cola.current.then(async () => {
          if (arrastrando() || pendientes.current.size) return;
          try {
            const lista = await repo.current!.cargar();
            if (arrastrando() || pendientes.current.size) return;
            const borrada = borrado.current?.id;
            prepararFlip(280, true);
            ponerFichas(lista.filter((f) => f.id !== borrada));
          } catch {
            // sin conexión: se queda lo que hay
          }
        });
      }
      void cola.current.then(recargarConversaciones);
      void cola.current.then(recargarAvisos);
      setVersionVivo((v) => v + 1);
    },
    [arrastrando, prepararFlip, ponerFichas, recargarConversaciones, recargarAvisos],
  );
  useTiempoReal(modo === "base", yo, alCambioEnVivo);

  // Las conversaciones de las recibidas: al cargar en memoria, y cuando cambian las recibidas.
  const recibidasIds = fichas
    .filter((f) => f.sentBy)
    .map((f) => f.id)
    .join(",");
  const primeraVez = useRef(conversacionesIniciales !== undefined);
  useEffect(() => {
    if (primeraVez.current) {
      primeraVez.current = false;
      return;
    }
    void recargarConversaciones();
  }, [recibidasIds, recargarConversaciones]);

  // ── Hoja de la ficha ──
  function cerrarHoja(h: Hoja, cierre: CierreHoja) {
    setHoja(null);
    if (h.tipo === "crear") {
      if (cierre.tipo === "guardar" && limpiarTitulo(cierre.valores.title)) {
        if (cierre.valores.para) enviarNueva(cierre.valores);
        else crearFicha(cierre.valores, false);
      }
      return;
    }
    const id = h.id;
    const ficha = fichasRef.current.find((f) => f.id === id);
    if (!ficha) return;
    if (cierre.tipo === "eliminar") {
      const r = eliminar(fichasRef.current, id);
      if (!r) return;
      prepararFlip(280, true);
      ponerFichas(r.fichas);
      anunciar(`Pendiente eliminado: ${ficha.title}`);
      mostrarAviso("Pendiente eliminado", {
        etiqueta: "Deshacer",
        alHacer: () => {
          const b = borrado.current;
          if (b && b.id === id) {
            clearTimeout(b.timer);
            borrado.current = null;
          }
          prepararFlip(280, true);
          ponerFichas(deshacer(fichasRef.current, r));
          enfocar.current = id;
          anunciar("Cambio deshecho");
        },
      });
      // Después de mostrar el aviso (que confirma cualquier borrado anterior), se aplaza este.
      borrado.current = { id, timer: window.setTimeout(confirmarBorrado, DURACION_AVISO) };
      return;
    }
    if (cierre.tipo !== "guardar") return;
    const v = cierre.valores;
    if (v.para && !ficha.sentBy) {
      enviarExistente(ficha, v);
      return;
    }
    const ahora = reloj();

    // Estatus y avance primero: no se deshacen y quedan en el historial (docs/02, secciones 6 y 7).
    let actual = ficha;
    const ce = cambiarEstatus(actual, v.estatus, ahora);
    if (ce) actual = ce.ficha;
    const ca = cambiarAvance(actual, v.avance, ahora);
    if (ca) actual = ca.ficha;
    const conEstatusOAvance = fichasRef.current.map((f) => (f.id === id ? actual : f));
    if (ce) guardar([id], () => repo.current!.estatus(id, actual.statusText));
    if (ca) guardar([id], () => repo.current!.avance(id, actual.progress));
    const avanceGuardado = ca && actual.progress !== null ? actual.progress : null;

    const e = editar(conEstatusOAvance, id, {
      title: v.title,
      notes: v.notes,
      tagId: v.tagId,
      priority: v.priority,
      dueOn: v.dueOn,
    });
    const base = e ? e.fichas : conEstatusOAvance;
    // Llegar a 100% manda la ficha a Hecho, arriba, con «Deshacer».
    const destino: ColumnaId = ca?.aHecho ? "done" : v.col;
    const cambiaCol = destino !== ficha.col && destino !== "inbox";
    const m = cambiaCol ? mover(base, id, destino, primeraDe(base, destino, id), ahora) : null;
    if (!e && !m) {
      enfocar.current = id;
      if (ce || ca) {
        ponerFichas(conEstatusOAvance);
        if (ca) pulso.current = id;
        if (avanceGuardado !== null) mostrarAviso(`Avance: ${avanceGuardado}%`);
      }
      return;
    }
    const r = e && m ? combinar(e, m) : (e ?? m)!;
    prepararFlip(280, true);
    enfocar.current = id;
    if (m || ca) pulso.current = id;
    ponerFichas(r.fichas);
    if (e) {
      const nueva = e.despues[0];
      guardar([id], () =>
        repo.current!.editar(id, {
          title: nueva.title,
          notes: nueva.notes,
          tagId: nueva.tagId,
          priority: nueva.priority,
          dueOn: nueva.dueOn,
        }),
      );
    }
    if (m) {
      guardarMovimiento(m, id);
      irAColumna(destino);
      const limpio = destino === "done" ? alTerminar(r.fichas, id) : null;
      const texto = limpio ?? (destino === "done" ? "Marcado como hecho" : `Movido a ${columna(destino).nombre}`);
      mostrarAviso(texto, { etiqueta: "Deshacer", alHacer: () => deshacerUltima(r) });
    } else if (avanceGuardado !== null) {
      mostrarAviso(`Avance: ${avanceGuardado}%`);
    }
  }

  // ── Vista expandida o compacta: se guarda por usuario ──
  function alternarVista() {
    const nueva: Vista = vista === "full" ? "compact" : "full";
    if (!movimientoReducido()) {
      // Cada ficha a la vista anima su alto del anterior al nuevo (07, Tablero).
      const alturas = new Map<HTMLElement, number>();
      const alto = window.innerHeight;
      tablero.current?.querySelectorAll<HTMLElement>(".card").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom > -200 && r.top < alto + 600) alturas.set(el, r.height);
      });
      alturasAntes.current = alturas;
    }
    setVista(nueva);
    anunciar(nueva === "full" ? "Vista expandida" : "Vista compacta");
    cola.current = cola.current.then(async () => {
      try {
        await repo.current!.vista(nueva);
      } catch (error) {
        console.error(error);
        mostrarAviso("No se pudo guardar. Revisa tu conexión.");
      }
    });
  }

  useLayoutEffect(() => {
    const alturas = alturasAntes.current;
    const t = tablero.current;
    if (!alturas || !t) return;
    alturasAntes.current = null;
    t.classList.add("view-anim");
    const quitar = window.setTimeout(() => t.classList.remove("view-anim"), 380);
    alturas.forEach((antes, el) => {
      const despues = el.getBoundingClientRect().height;
      if (Math.abs(despues - antes) < 1) return;
      el.style.overflow = "hidden";
      el.animate([{ height: `${antes}px` }, { height: `${despues}px` }], { duration: 320, easing: CURVA }).onfinish = () => {
        el.style.overflow = "";
      };
    });
    return () => clearTimeout(quitar);
  }, [vista]);

  // ── Teléfono: una columna a la vez y el selector arriba ──
  function irAColumna(col: ColumnaId) {
    const t = tablero.current;
    const c = t?.querySelector<HTMLElement>(`#col-${col}`);
    if (!t || !c || t.scrollWidth <= t.clientWidth) return;
    t.scrollTo({ left: c.offsetLeft - (t.clientWidth - c.offsetWidth) / 2, behavior: movimientoReducido() ? "auto" : "smooth" });
  }

  const sincronizarSelector = useCallback(() => {
    const t = tablero.current;
    if (!t) return;
    const medio = t.scrollLeft + t.clientWidth / 2;
    let mejor: ColumnaId | null = null;
    let distancia = Infinity;
    t.querySelectorAll<HTMLElement>(".column:not(.is-hidden)").forEach((c) => {
      const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - medio);
      if (d < distancia) {
        distancia = d;
        mejor = c.dataset.col as ColumnaId;
      }
    });
    setColActual(mejor);
  }, []);

  // ── Efectos ──
  useEffect(() => {
    sincronizarSelector();
    const t = tablero.current;
    let raf = 0;
    const alDesplazar = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          sincronizarSelector();
        });
    };
    t?.addEventListener("scroll", alDesplazar, { passive: true });
    window.addEventListener("resize", alDesplazar);
    // «Hoy» cambia a medianoche del usuario.
    const reloj = window.setInterval(() => setHoy(relojDe(zona).hoy), 30_000);
    // Si se cierra la página con un borrado pendiente, se manda de una vez.
    const alOcultar = () => {
      if (document.visibilityState === "hidden") confirmarBorrado();
    };
    document.addEventListener("visibilitychange", alOcultar);
    window.addEventListener("pagehide", confirmarBorrado);
    return () => {
      t?.removeEventListener("scroll", alDesplazar);
      window.removeEventListener("resize", alDesplazar);
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", alOcultar);
      window.removeEventListener("pagehide", confirmarBorrado);
    };
  }, [zona, sincronizarSelector, confirmarBorrado]);

  // N crea uno nuevo (si no estás escribiendo ni hay una hoja abierta).
  useEffect(() => {
    const alTeclear = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "n" && e.key !== "N") return;
      if (e.metaKey || e.ctrlKey || e.altKey || arrastrando()) return;
      if (document.querySelector("dialog[open]")) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      e.preventDefault();
      setCompositor(null);
      setHoja({ tipo: "crear", col: "todo" });
    };
    document.addEventListener("keydown", alTeclear);
    return () => document.removeEventListener("keydown", alTeclear);
  }, [arrastrando]);

  // Después de pintar: foco en la ficha que se movió y pulso único al cambiar de estado.
  useLayoutEffect(() => {
    const t = tablero.current;
    if (!t) return;
    if (enfocar.current) {
      t.querySelector<HTMLElement>(`.card[data-id="${enfocar.current}"]`)?.focus({ preventScroll: true });
      enfocar.current = null;
    }
    if (pulso.current) {
      const el = t.querySelector<HTMLElement>(`.card[data-id="${pulso.current}"]`);
      pulso.current = null;
      if (el && !movimientoReducido()) {
        el.classList.remove("pulse");
        void el.offsetWidth;
        el.classList.add("pulse");
        setTimeout(() => el.classList.remove("pulse"), 900);
      }
    }
    if (fiesta.current) {
      const { id, grande } = fiesta.current;
      let { origen } = fiesta.current;
      fiesta.current = null;
      if (!origen && !grande) {
        const r = t.querySelector(`.card[data-id="${id}"]`)?.getBoundingClientRect();
        if (r && r.right > 0 && r.left < window.innerWidth && r.bottom > 0 && r.top < window.innerHeight)
          origen = { x: r.left + 22, y: r.top + 22 };
      }
      celebrar(grande, origen);
    }
  });

  // ── Pintar ──
  const visibles = COLUMNAS.filter((c) => c.id !== "inbox" || fichas.some((f) => f.col === "inbox"));
  const fichaAbierta = hoja?.tipo === "editar" ? fichas.find((f) => f.id === hoja.id) ?? null : null;
  const valoresHoja: ValoresHoja | null =
    hoja?.tipo === "crear"
      ? { title: "", notes: "", col: hoja.col, estatus: "", avance: null, para: "", ...valoresPorFiltro(filtros, hoy) }
      : fichaAbierta
        ? {
            title: fichaAbierta.title,
            notes: fichaAbierta.notes,
            col: fichaAbierta.col,
            priority: fichaAbierta.priority,
            dueOn: fichaAbierta.dueOn,
            tagId: fichaAbierta.tagId,
            estatus: "",
            avance: fichaAbierta.progress,
            para: "",
          }
        : null;
  const idAbierta = hoja?.tipo === "editar" ? hoja.id : null;
  const destinatarios = personas.filter((p) => p.id !== yo);
  const cargarHistorial = useCallback(
    () => (idAbierta ? repo.current!.historial(idAbierta) : Promise.resolve([])),
    [idAbierta],
  );
  const columnasVistas = COLUMNAS.map((c) => ({ c, todas: deColumna(fichas, c.id) })).map(({ c, todas }) => ({
    c,
    total: todas.length,
    lista: filtrando ? todas.filter((x) => coincide(x, filtros, contexto)) : todas,
  }));
  const totalFichas = fichas.length;
  const totalVisibles = columnasVistas.reduce((n, x) => n + x.lista.length, 0);

  return (
    <>
      <Cielo zona={zona} />
      <div className="app">
        <header className="top">
          <div>
            <p className="eyebrow">
              <span className="fecha-larga">{fechaLarga(hoy)}</span>
              <span className="fecha-corta">{fechaCorta(hoy)}</span>
            </p>
            <h1>Mi día</h1>
          </div>
          <div className="top-actions">
            <button
              className="icon-btn glass btn-filtros"
              type="button"
              aria-label="Filtros"
              aria-haspopup="dialog"
              onClick={() => setHojaFiltros(true)}
            >
              <IconoFiltros tam={16} />
              {filtrando ? <span className="badge" /> : null}
            </button>
            <button
              className="btn-ghost glass btn-enviados"
              type="button"
              aria-haspopup="dialog"
              aria-label="Enviados"
              onClick={() => setPanelEnviados({ abierto: true, persona: null })}
            >
              <IconoEnviados />
              <span className="lbl">Enviados</span>
            </button>
            <BotonVista vista={vista} alAlternar={alternarVista} />
            <Campana avisos={avisos} nombre={nombre} alElegir={elegirAviso} alMarcarTodo={marcarTodoVisto} />
            <MenuMas vista={vista} alAlternar={alternarVista} />
            <button
              className="btn-primary"
              type="button"
              aria-label="Nuevo pendiente"
              onClick={() => {
                setCompositor(null);
                setHoja({ tipo: "crear", col: "todo" });
              }}
            >
              <IconoMas tam={14} grosor={2} />
              <span className="lbl">Nuevo</span>
            </button>
          </div>
        </header>

        <BarraFiltros
          filtros={filtros}
          grupos={grupos}
          visibles={totalVisibles}
          total={totalFichas}
          alCambiar={cambiarFiltros}
          alLimpiar={limpiarFiltros}
          alAbrir={() => setHojaFiltros(true)}
        />

        <nav className="segments glass" aria-label="Ir a un estado">
          {visibles.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`tone-${c.tono}`}
              aria-current={colActual === c.id ? "true" : undefined}
              onClick={() => irAColumna(c.id)}
            >
              <i />
              <span>{c.corto}</span>
              <span className="n">{columnasVistas.find((x) => x.c.id === c.id)!.lista.length}</span>
            </button>
          ))}
        </nav>

        <main
          className={`board${vista === "compact" ? " compact" : ""}`}
          id="board"
          ref={tablero}
          aria-label="Tablero"
          onPointerDown={alPresionar}
        >
          {columnasVistas.map(({ c, lista, total }) => (
            <Columna
              key={c.id}
              col={c}
              fichas={lista}
              total={total}
              filtrando={filtrando}
              etiquetas={porId}
              nombre={nombre}
              conversaciones={conversaciones}
              hoy={hoy}
              arrastre={arrastre}
              compositor={
                compositor === c.id ? (
                  <Compositor
                    col={c.id}
                    alGuardar={(titulo) => crearFicha({ title: titulo, col: c.id }, true)}
                    alCerrar={(regresarFoco) => {
                      setCompositor(null);
                      if (regresarFoco) tablero.current?.querySelector<HTMLElement>(`[data-add="${c.id}"]`)?.focus();
                    }}
                  />
                ) : null
              }
              alAgregar={() => {
                if (suprimirClic()) return;
                if (compositor === c.id) {
                  document.getElementById(`composer-${c.id}`)?.focus();
                  return;
                }
                setCompositor(c.id);
              }}
              alAbrir={alAbrir}
              alPalomear={alPalomear}
              alTecla={alTecla}
            />
          ))}
        </main>

        <footer className="foot">
          <p className="hint" hidden={!pista}>
            <span className="mouse">Arrastra una ficha para cambiarla de estado. Teclado: Mayús + flechas mueve, N crea uno nuevo.</span>
            <span className="touch">Mantén presionada una ficha y arrástrala para cambiarla de estado.</span>
          </p>
          <RelojDelDia zona={zona} />
        </footer>
      </div>

      <Aviso aviso={aviso} visible={avisoVisible} alOcultar={ocultarAviso} />
      <div className="sr-only" aria-live="assertive">
        {anuncio}
      </div>

      {hoja && valoresHoja ? (
        <HojaFicha
          key={hoja.tipo === "editar" ? hoja.id : `nueva-${hoja.col}`}
          ficha={hoja.tipo === "editar" ? fichaAbierta : null}
          inicial={valoresHoja}
          etiquetas={etiquetas}
          zona={zona}
          hoy={hoy}
          cargarHistorial={hoja.tipo === "editar" ? cargarHistorial : undefined}
          destinatarios={destinatarios}
          deQuien={
            fichaAbierta?.sentBy
              ? `De ${nombre(fichaAbierta.sentBy)}${fichaAbierta.sentAt ? ` · ${haceCuanto(diaLocal(zona, new Date(fichaAbierta.sentAt)), hoy)}` : ""}`
              : undefined
          }
          urgePor={
            fichaAbierta?.sentBy && conversaciones[fichaAbierta.id]?.urgePor
              ? nombre(conversaciones[fichaAbierta.id].urgePor!).split(" ")[0]
              : undefined
          }
          conversacion={
            fichaAbierta?.sentBy ? (
              <HiloConversacion
                fichaId={fichaAbierta.id}
                titulo={fichaAbierta.title}
                otro={fichaAbierta.sentBy}
                yo={yo}
                nombre={nombre}
                zona={zona}
                hoy={hoy}
                repo={repoDelegar}
                version={versionVivo}
                alCambiar={() => {
                  void recargarConversaciones();
                  void recargarAvisos();
                }}
                alError={errorDelegar}
              />
            ) : undefined
          }
          alCerrar={(cierre) => cerrarHoja(hoja, cierre)}
        />
      ) : null}

      {panelEnviados.abierto ? (
        <PanelEnviados
          persona={panelEnviados.persona}
          estadoInicial={panelEnviados.estado}
          filaInicial={panelEnviados.fila ?? null}
          personas={destinatarios}
          yo={yo}
          zona={zona}
          hoy={hoy}
          repo={repoDelegar}
          version={versionVivo}
          refrescar={modo === "base"}
          alRetirar={retirarEnviada}
          alError={errorDelegar}
          alCambiar={() => void recargarAvisos()}
          alCerrar={() => setPanelEnviados({ abierto: false, persona: null })}
        />
      ) : null}

      {hojaFiltros ? (
        <HojaFiltros
          filtros={filtros}
          grupos={grupos}
          visibles={totalVisibles}
          total={totalFichas}
          alCambiar={cambiarFiltros}
          alLimpiar={limpiarFiltros}
          alCerrar={() => setHojaFiltros(false)}
        />
      ) : null}
    </>
  );
}
