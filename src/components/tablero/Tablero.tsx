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
//
// Fase 6: el día. Anillos (Hoy, Racha, Enviados), empezar y cerrar el día, la marca «Hoy» y el
// filtro «Mi plan de hoy», celebraciones del plan y la racha, y el modo concentración.

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent, type CSSProperties , type ReactNode } from "react";
import {
  PERFIL_INICIAL,
  TEXTO_NADA_QUE_ARCHIVAR,
  TEXTO_TECLADO,
  nombreEtiquetaNueva,
  porArchivarAMano,
  subtituloPerfil,
  textoArchivadas,
  textoArchivadasSolas,
  type Perfil,
  type ResultadoBusqueda,
} from "@/lib/tablero/configuracion";
import { fechaCorta, fechaLarga, momento, relojDe } from "@/lib/tablero/fechas";
import {
  alternarHecho,
  cambiarAvance,
  cambiarEstatus,
  coincide,
  coincideFecha,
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
  ponerHaciendo,
  seHace,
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
  type CambiosFicha,
} from "@/lib/tablero/tipos";
import { Cielo } from "../cielo/Cielo";
import { celebrar, type Punto } from "../cielo/confeti";
import { RelojDelDia } from "../cielo/RelojDelDia";
import { useMinutos } from "../cielo/useMinutos";
import {
  anilloHoy,
  comoVas,
  aplicarPlan,
  avisoPlanListo,
  avisoDeCorte,
  RITMO_ACTIVO,
  avisosEnConcentracion,
  calcularRacha,
  celebracion,
  consejos,
  contarDia,
  corteQueToca,
  estadoDelPie,
  planAlAdelantar,
  proponerDia,
  RESUMEN_ADELANTAR,
  resumenParaEmpezar,
  ritmo,
  SIN_DIA,
  TITULO_ADELANTAR,
  type Conteo,
  type DiaCerrado,
  type EstadoPie,
  type EstadoDia,
  type PlanDelDia,
  type Propuesta,
} from "@/lib/tablero/dia";
import { repositorioDiaEnMemoria, repositorioDiaServidor, type RepositorioDia } from "@/lib/tablero/repositorio-dia";
import { Anillos } from "./Anillos";
import { BotonDelDia, CerrarDia, EmpezarDia } from "./Rituales";
import { Aviso, type DatosAviso } from "./Aviso";
import { BarraFiltros } from "./BarraFiltros";
import { Columna } from "./Columna";
import { Compositor } from "./Compositor";
import { gruposDeFiltro } from "./gruposDeFiltro";
import { HojaFicha, type CierreHoja, type ValoresHoja } from "./HojaFicha";
import { HojaFiltros } from "./HojaFiltros";
import { IconoEnviados, IconoFiltros, IconoLupa, IconoMas } from "./iconos";
import { useArrastre } from "./useArrastre";
import { movimientoReducido, useFlip } from "./useFlip";
import { Palabras, TOQUE, URGE } from "./palabras";
import { Buscador } from "./Buscador";
import { hoyEnCeros } from "@/lib/tablero/nuevo";
import { vestirGlobos } from "@/lib/tablero/globos";
import { Configuracion, type SeccionConfig } from "./Configuracion";
import { ListaRepetidas } from "./ListaRepetidas";
import { BotonVista, MenuPerfil } from "./Vista";
import { Bienvenida, type ComoEntrar } from "./Bienvenida";
import { Fondo } from "./Fondo";
import { TituloColumna } from "./TituloColumna";
import { guardar as guardarEnEquipo, leerGuardado, useGuardado } from "./useGuardado";
import {
  acomodarFondo,
  fechaDeBienvenida,
  fotoDeHoy,
  leerFondo,
  leerFoto,
  lineasDeBienvenida,
  parteDelDia,
  siguienteFoto,
  tituloDeBienvenida,
} from "@/lib/tablero/bienvenida";
import "./tablero.css";
import "./fase3.css";
import "./fase4.css";
import "./fase5.css";
import "./fase6.css";
import "./fase8.css";
import "./paquete1.css";
import "./paquete2.css";
import "./pulido.css";
import "../nuevo/nuevo.css";
import "../nuevo/chats.css";
import "../nuevo/tu-chat.css";
import "../nuevo/visor.css";
import "../nuevo/ajustes.css";
import "../nuevo/grupos.css";
import "../nuevo/robots.css";
import { Crear } from "../nuevo/Crear";
import { estiloFoto, useEscena } from "../nuevo/Escena";
import { Inicio } from "../nuevo/Inicio";
import { Mesa, type Apariencia } from "../nuevo/Mesa";
import { Panel, type ControlPanel } from "../nuevo/Panel";
import { Buscar } from "../nuevo/Buscar";
import { Equipo } from "../nuevo/Equipo";
import { ListaChats } from "../nuevo/ListaChats";
import { TuChat } from "../nuevo/TuChat";
import { FinDeAno, MonitosFin, useFinDeAno } from "../nuevo/FinDeAno";
import { Fiesta, Recuerdo, useSorpresa, Visita } from "../nuevo/Sorpresa";
import { Calendario, LoQueViene, MandoCalendario, type Vistazo } from "../nuevo/Calendario";
import { hora as horaDelDia, mesDe, ocupadoAhora, queEs, ratosOcupados, semanaDe, tituloDe as tituloDelCalendario } from "@/lib/tablero/calendario";
import { useCalendario } from "./useCalendario";
import type { MisFechas } from "@/lib/tablero/sorpresas";
import { useGrupos } from "./useGrupos";
import { useRobots } from "./useRobots";
import { nombreEntero, type Robot } from "@/lib/tablero/robots";
import { useTuChat, type Guardando } from "./useTuChat";
import { articulo, COMO_ESTA, dichoHasta, dichoOcupado, enCalma, meEtiqueta, type Grupo, type Lado, type Ocupado } from "@/lib/tablero/grupos";
import { limpiarNota, pendienteDeNotas, pendientesDeChat, type PendienteDeChat, type Tema as TemaMio } from "@/lib/tablero/tu-chat";
import { DarCaras, type DeCara } from "../nuevo/iconos";
import { recogerNotificaciones, useNotificaciones } from "./useNotificaciones";
import { useNumerito } from "./useNumerito";
import { useQuienEsta } from "./useQuienEsta";
import { DarMundo, type MensajePorMandar, type Mundo, type Pagina } from "../nuevo/mundo";
import { prepararLiga } from "../nuevo/preparar";
import { PanelEnviada } from "../nuevo/PanelEnviada";
import { PanelElegir, PanelGrupo } from "../nuevo/Grupo";
import { PanelArchivo, PanelChat, PanelDestacados, PanelGuardada, PanelPendientes } from "../nuevo/PanelesChat";
import { PanelArchivos, PanelPersona } from "../nuevo/PanelPersona";
import { PanelJunta } from "../nuevo/PanelJunta";
import { PanelCopia } from "../nuevo/TarjetaEnMensaje";
import { conPendiente, conReaccion, enOrden, esReaccion, leidoPor, MOVIMIENTO_VACIO, puedoCambiar, ultimoVisto, type DatosDePersona, type FiltroEquipo, type Movimiento, type Reaccion, type VistoHasta } from "@/lib/tablero/chats";
import { PanelAvisos } from "../nuevo/PanelAvisos";
import { PanelFicha } from "../nuevo/PanelFicha";
import { cieloA } from "@/lib/cielo/cielo";
import { CLAVES_NUEVO, cuantoSeVe, etiquetaFiltrada, filtroAtrasados, filtroPorEtiqueta, fondoDe, temaDe, tonosDe, type DestinoInicio, type Tema, type VistaNueva } from "@/lib/tablero/nuevo";
import { buscarEtiquetaPorNombre, limpiarNombreEtiqueta, nuevaEtiqueta } from "@/lib/tablero/etiquetas";
import { reglaAGuardar, soloRegla, type Repeticion } from "@/lib/tablero/repetir";
import { Campana } from "./Campana";
import { destinoAviso, marcarLeidos, separarAvisos, sinMensajes, TEXTO_YA_NO_ESTA, type Aviso as AvisoCampana } from "@/lib/tablero/avisos";
import { saludo } from "@/lib/tiempo/tiempo";
import type { EnvioDePrueba, RecibidaDePrueba } from "@/lib/tablero/datos-de-prueba";
import { seAbre, textoDeArchivo, type Archivo, type ArchivoListo, type ArchivoSubido, type LigaLista } from "@/lib/tablero/adjuntos";
import { aplicarPendiente, enEspera, esperaVistoBueno, meToca, puedoDarToque, regresarRetirada, SIN_CONVERSACION, TEXTO_DE_VOZ, type CambiosEnviada, type Conversacion, type Enviado, type MensajeNuevo, type PendienteEnviado } from "@/lib/tablero/delegar";
import { repositorioDelegarEnMemoria, type RepositorioDelegar, type RepositorioDelegarEnMemoria } from "@/lib/tablero/repositorio-delegar";
import { repositorioDelegarServidor } from "@/lib/tablero/repositorio-delegar-servidor";
import { HiloConversacion } from "./HiloConversacion";
import { PanelEnviados } from "./PanelEnviados";
import { useTiempoReal, type CambioEnVivo } from "./useTiempoReal";
import { Conversaciones } from "./Conversaciones";
import { fichasQueMeTocan, type Hilo } from "@/lib/tablero/hilos";
import { comoServidor, esFallaDeRed, esperarConexion } from "@/lib/tablero/sin-conexion";
import { VERSION_LOCAL, alQuedarVieja, debeRecargarPorVersion, versionDelServidor } from "@/lib/tablero/version";

const PISTA = "mi-dia-pista-arrastre";

// ¿Hay red? Para el aviso «Sin conexión» (en el servidor se supone que sí).
function suscribirRed(avisar: () => void) {
  window.addEventListener("online", avisar);
  window.addEventListener("offline", avisar);
  return () => {
    window.removeEventListener("online", avisar);
    window.removeEventListener("offline", avisar);
  };
}
const DURACION_AVISO = 5000;
const CURVA = "cubic-bezier(.2,.8,.2,1)";

/** Id de una ficha nueva. `randomUUID` solo existe en https o localhost; en http (un teléfono
    abriendo `pnpm dev` por la red local) se arma igual, versión 4, con getRandomValues. */
const VALORES_VACIOS: ValoresHoja = { title: "", notes: "", col: "todo", dueOn: null, tagId: null, estatus: "", avance: null, para: "", vistoBueno: false, repetir: null };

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
/** Los cortes de ritmo que hoy ya se dijeron (en este equipo). */
function cortesAvisados(yo: string, hoy: string): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(`mi-dia:cortes:${yo}`) ?? "null") as { dia?: string; hechos?: number[] } | null;
    return v && v.dia === hoy && Array.isArray(v.hechos) ? v.hechos : [];
  } catch {
    return [];
  }
}

function recordarCortes(yo: string, hoy: string, hechos: number[]) {
  try {
    localStorage.setItem(`mi-dia:cortes:${yo}`, JSON.stringify({ dia: hoy, hechos }));
  } catch {
    // Sin almacenamiento: se dirá otra vez al recargar.
  }
}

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
  /** Mis reglas de repetición (paquete 1, punto 6). */
  repeticiones?: Repeticion[];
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
  /** Solo en memoria: mensajes que no son de una ficha (docs/02 §35). */
  directosIniciales?: Movimiento[];
  /** En /prueba: cómo se presenta cada quien. */
  genteInicial?: Record<string, DatosDePersona>;
  temasIniciales?: TemaMio[];
  /** Solo en memoria: con qué calendarios abre. */
  calendarioInicial?: "sin" | "conectada" | "falla";
  /** Solo en memoria: grupos y quién está en junta. Sin esto no se ofrecen (docs/02, sección 57). */
  /** Los robots de ejemplo (docs/02, sección 61). En la app real se leen de la base. */
  robotsIniciales?: Robot[];
  gruposIniciales?: { grupos: Grupo[]; lado: Lado; ocupados: Record<string, Ocupado> } | null;
  /** Mis avisos, nuevos y ya leídos, traídos en el servidor (Fase 5). En memoria van al repositorio. */
  avisosIniciales?: AvisoCampana[];
  /** El plan de hoy, el último día cerrado y los días con actividad (Fase 6). */
  diaInicial?: EstadoDia;
  /** Lo que mandé, para el anillo de Enviados (Fase 6). En memoria sale del repositorio. */
  enviadosIniciales?: Enviado[];
  /** Mi puesto, estado, foto y días de archivo (paquete 1, punto 12). */
  perfil?: Perfil;
  /** Lo que tengo en el archivo (paquete 1, punto 13). */
  archivoInicial?: Ficha[];
  /** Abre con el home de bienvenida (paquete 2). En `/prueba`, solo con `?home`. */
  bienvenida?: boolean;
  /** La mitad pública de la llave de las notificaciones; sin ella no se ofrecen. */
  llaveNotificaciones?: string | null;
  /** Mi cumpleaños y el día que entré (docs/02, sección 55). */
  misFechas?: MisFechas | null;
  /** Con qué día se decide si toca fin de año; sin él, hoy. `/prueba` manda el suyo o nada. */
  diaDelFin?: string | null;
  /** Deja ver «Empezar mi día» en el pie y en el menú. Oculto mientras se pule (decisión 183); en `/prueba`, con `?empezar`. */
  empezar?: boolean;
  /** El diseño nuevo (docs/02, sección 34). El anterior sigue en `?antes` mientras se asienta. */
  nuevo?: boolean;
}

/** En este equipo, no en la cuenta: la foto del día y cuánto se nota la columna (paquete 2). */
const CLAVE_FOTO = "mi-dia:fondo";
const CLAVE_FONDO = "mi-dia:fondo-columna";

function Escena({ fondo, tema, ver, noche }: { fondo: string; tema: Tema; ver: number; noche: boolean }) {
  useEscena(fondo, tema, ver, noche);
  return null;
}

type Hoja = { tipo: "editar"; id: string } | { tipo: "crear"; col: ColumnaId; para?: string; con?: { title: string; notes: string }; /** Las que siguen: una por persona. */ fila?: { fichas: readonly PendienteDeChat[]; i: number } };

type Ritual =
  | { tipo: "empezar"; propuesta: Propuesta; saludo: string; resumen: string; adelantar?: boolean }
  | { tipo: "cerrar"; titulo: string; conteo: Conteo; delPlan: Ficha[]; consejos: string[]; racha: number };

interface BorradoPendiente {
  id: string;
  timer: number;
  /** Lo que se manda cuando ya no se puede deshacer; sin esto, se borra la ficha `id` de mi tablero. */
  hacer?: () => void;
}

export function Tablero({
  modo,
  fichasIniciales,
  etiquetas: etiquetasIniciales,
  repeticiones: repeticionesIniciales,
  personas,
  yo,
  vistaInicial,
  historialInicial,
  zona,
  hoyInicial,
  conversacionesIniciales,
  enviosIniciales,
  recibidasIniciales,
  directosIniciales,
  genteInicial,
  temasIniciales,
  calendarioInicial,
  gruposIniciales,
  robotsIniciales,
  avisosIniciales,
  diaInicial,
  enviadosIniciales,
  perfil: perfilInicial,
  archivoInicial,
  bienvenida: conBienvenida = false,
  empezar: conEmpezar = false,
  nuevo = false,
  llaveNotificaciones = null,
  misFechas = null,
  diaDelFin,
}: PropsTablero) {
  const [fichas, setFichas] = useState<Ficha[]>(fichasIniciales);
  // Configuración, archivo y buscador (paquete 1, puntos 12 y 13).
  const [perfil, setPerfil] = useState<Perfil>(perfilInicial ?? PERFIL_INICIAL);
  const [archivo, setArchivo] = useState<Ficha[]>(archivoInicial ?? []);
  const archivoRef = useRef(archivo);
  const [config, setConfig] = useState<{ seccion?: SeccionConfig; robot?: string } | null>(null);
  const [buscador, setBuscador] = useState<"todo" | "archivo" | null>(null);
  const [listaRepetidas, setListaRepetidas] = useState(false);
  // Mis etiquetas (paquete 1, punto 5): son mías y se crean desde la ficha, al escribirlas.
  const [etiquetas, setEtiquetas] = useState<Etiqueta[]>(etiquetasIniciales);
  const etiquetasRef = useRef(etiquetas);
  // Lo que se repite (punto 6): las reglas son mías; la ficha solo dice de cuál es (recId).
  const [repeticiones, setRepeticiones] = useState<Repeticion[]>(repeticionesIniciales ?? []);
  const repeticionesRef = useRef(repeticiones);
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
    repo.current = modo === "base" ? repositorioServidor : comoServidor(repositorioEnMemoria(fichasIniciales, zona, historialInicial, archivoInicial));
  }
  const cola = useRef<Promise<unknown>>(Promise.resolve());
  const pendientes = useRef(new Map<string, number>());
  const borrado = useRef<BorradoPendiente | null>(null);
  const timerAviso = useRef(0);
  const enfocar = useRef<string | null>(null);
  const pulso = useRef<string | null>(null);
  const fiesta = useRef<{ id: string; grande: boolean; origen?: Punto } | null>(null);
  const prepararFlip = useFlip(tablero);

  // ── El día (Fase 6) ──
  const [plan, setPlan] = useState<PlanDelDia | null>((diaInicial ?? SIN_DIA).plan);
  const planRef = useRef(plan);
  const [anterior, setAnterior] = useState<DiaCerrado | null>((diaInicial ?? SIN_DIA).anterior);
  const [actividad, setActividad] = useState<ReadonlySet<string>>(() => new Set((diaInicial ?? SIN_DIA).actividad));
  const actividadRef = useRef(actividad);
  const [ritual, setRitual] = useState<Ritual | null>(null);
  const [concentrado, setConcentrado] = useState(false);
  const [repoDia] = useState<RepositorioDia>(() =>
    modo === "base" ? repositorioDiaServidor : comoServidor(repositorioDiaEnMemoria(() => repo.current!)),
  );
  const ponerPlan = useCallback((p: PlanDelDia | null) => {
    planRef.current = p;
    setPlan(p);
  }, []);
  const minutos = useMinutos(zona);

  // ── La bienvenida y el fondo (paquete 2) ──
  const [enHome, setEnHome] = useState(conBienvenida);
  const enHomeRef = useRef(conBienvenida);
  /** Las fichas están volando a su lugar (1.3 s después de salir del home). */
  const [entrando, setEntrando] = useState(false);
  /** Hoy ya había entrado cuando abrió la página: «Qué bueno que regresas». */
  const [yaEntroHoy] = useState(() => {
    const p = (diaInicial ?? SIN_DIA).plan;
    return Boolean(p && p.dia === hoyInicial && (p.abierto || p.empezado));
  });
  // Una foto por día; la que se elige a mano se queda por hoy. Se guarda leyendo el equipo
  // directo: al hidratar, lo guardado todavía no llega al render.
  const [fotoGuardada] = useGuardado(CLAVE_FOTO);
  const foto = fotoDeHoy(leerFoto(fotoGuardada), hoy);
  useEffect(() => {
    guardarEnEquipo(CLAVE_FOTO, JSON.stringify(fotoDeHoy(leerFoto(leerGuardado(CLAVE_FOTO)), hoy)));
  }, [hoy]);
  const cambiarFoto = useCallback(() => {
    guardarEnEquipo(CLAVE_FOTO, JSON.stringify(siguienteFoto(fotoDeHoy(leerFoto(leerGuardado(CLAVE_FOTO)), hoy))));
  }, [hoy]);
  const [fondoGuardado, guardarFondo] = useGuardado(CLAVE_FONDO);
  const fondoColumna = leerFondo(fondoGuardado);
  // ── El diseño nuevo ──
  const [nFondo, ponerNFondo] = useGuardado(CLAVES_NUEVO.fondo);
  const [nTema, ponerNTema] = useGuardado(CLAVES_NUEVO.tema);
  const [nVer, ponerNVer] = useGuardado(CLAVES_NUEVO.ver);
  const [nAnima, ponerNAnima] = useGuardado(CLAVES_NUEVO.anima);
  /** Lo que enseña el panel de la derecha; lo de abajo de la pila es a donde se regresa. */
  const [pila, setPila] = useState<Pagina[]>([]);
  const pilaRef = useRef(pila);
  const controlPanel = useRef<ControlPanel | null>(null);
  const ponerPila = useCallback((p: Pagina[]) => {
    pilaRef.current = p;
    setPila(p);
  }, []);
  const ir = useCallback(
    (p: Pagina, encima = false) => {
      const cima = pilaRef.current.at(-1);
      if (cima && cima.k === p.k && cima.id === p.id) {
        // Tocar otra vez lo que ya está abierto lo cierra, salvo que se pida algo más de ahí.
        if (p.falta || p.mensaje) ponerPila([...pilaRef.current.slice(0, -1), p]);
        else controlPanel.current?.cerrar();
        return;
      }
      controlPanel.current?.antes();
      ponerPila(encima ? [...pilaRef.current, p] : [p]);
    },
    [ponerPila],
  );
  const [vistaNueva, setVistaNueva] = useState<VistaNueva>("dia");
  /** Qué se ve del calendario; sin tocarlo, la semana de hoy. */
  const [vistazo, setVistazo] = useState<Vistazo | null>(null);
  const [chatsAbiertos, setChatsAbiertos] = useState(false);
  const chatsAbiertosRef = useRef(chatsAbiertos);
  useEffect(() => {
    chatsAbiertosRef.current = chatsAbiertos;
  }, [chatsAbiertos]);
  const [filtroEquipo, setFiltroEquipo] = useState<FiltroEquipo>("");
  const [traer, setTraer] = useState<{ persona: string; n: number } | null>(null);

  // ── Delegar (Fase 4) ──
  const [repoDelegar] = useState<RepositorioDelegar>(() =>
    modo === "base"
      ? repositorioDelegarServidor
      : comoServidor(repositorioDelegarEnMemoria(yo, zona, enviosIniciales, recibidasIniciales, modo === "memoria" ? avisosIniciales : [], directosIniciales, genteInicial, temasIniciales, calendarioInicial, gruposIniciales)),
  );
  const [conversaciones, setConversaciones] = useState<Record<string, Conversacion>>(conversacionesIniciales ?? {});
  const [panelEnviados, setPanelEnviados] = useState<{
    abierto: boolean;
    persona: string | null;
    estado?: "open" | "done";
    fila?: string | null;
    /** Desde el home: «Te toca» abre desplegada. */
    teToca?: boolean;
  }>({ abierto: false, persona: null });
  // ── La campana (Fase 5) ──
  const [avisos, setAvisos] = useState<AvisoCampana[]>(avisosIniciales ?? []);
  const [enviados, setEnviados] = useState<Enviado[]>(enviadosIniciales ?? []);
  const recargarEnviados = useCallback(async () => {
    try {
      setEnviados(await repoDelegar.enviados());
    } catch {
      // sin conexión: se queda lo que había
    }
  }, [repoDelegar]);
  const recargarAvisos = useCallback(async () => {
    try {
      setAvisos(await repoDelegar.avisos());
    } catch {
      // sin conexión: se quedan los que había
    }
  }, [repoDelegar]);
  // ── Conversaciones (docs/02, sección 30): las que me tocan y las que esperan a la otra persona ──
  const [hilos, setHilos] = useState<Hilo[]>([]);
  const recargarHilos = useCallback(async () => {
    try {
      setHilos(await repoDelegar.hilos());
    } catch {
      // sin conexión (o la base todavía sin la función): se queda lo que había
    }
  }, [repoDelegar]);
  // ── Un chat por persona (docs/02, sección 35) ──
  const [chat, setChat] = useState<Movimiento[] | null>(null);
  const [vistos, setVistos] = useState<VistoHasta[]>([]);
  const [copias, setCopias] = useState<Record<string, string[]>>({});
  const [temas, setTemas] = useState<TemaMio[]>([]);
  const guardandoNotas = useRef<Guardando>({ fila: Promise.resolve(), v: 0 });
  /** Los que acabo de eliminar: ya no se ven aunque el aviso todavía deje deshacer. */
  const [quitados, setQuitados] = useState<ReadonlySet<string>>(new Set());
  /** Lo que acabo de escribir y todavía no confirma la base. */
  const [enCamino, setEnCamino] = useState<Movimiento[]>([]);
  /** Lo que subí desde aquí se sigue viendo de la copia local: no parpadea al llegar el mensaje. */
  const [locales, setLocales] = useState<ReadonlyMap<string, Pick<Archivo, "url" | "chica">>>(new Map());
  const lecturaChat = useRef({ leyendo: false, otra: false, llegaron: [] as string[] });
  const otraLectura = useRef<() => Promise<void>>(async () => undefined);
  const recargarChat = useCallback(
    async (llego?: string) => {
      const l = lecturaChat.current;
      if (llego) l.llegaron.push(llego);
      // Ya se está leyendo: al terminar se lee una vez más, no una por cada quien que lo pidió.
      if (l.leyendo) {
        l.otra = true;
        return;
      }
      l.leyendo = true;
      try {
        do {
          l.otra = false;
          const llegaron = l.llegaron.splice(0);
          try {
            const g = guardandoNotas.current;
            const v = g.v;
            await g.fila;
            const leido = await repoDelegar.chat();
            // Cambié algo de mi chat mientras se leía: esto ya es viejo, se lee otra vez.
            if (g.v !== v) {
              l.llegaron.push(...llegaron);
              l.otra = true;
              continue;
            }
            setChat(leido);
          } catch {
            // sin conexión: se queda lo que había
          }
          if (llegaron.length) setEnCamino((x) => x.filter((m) => !llegaron.includes(m.id)));
        } while (l.otra);
        setVistos(await repoDelegar.vistos());
        setCopias(await repoDelegar.copias());
        const v = guardandoNotas.current.v;
        await guardandoNotas.current.fila;
        const suyos = await repoDelegar.temas();
        if (guardandoNotas.current.v === v) setTemas(suyos);
        else l.otra = true;
      } catch {
        // sin conexión: se quedan los que había
      } finally {
        l.leyendo = false;
        // Pidieron leer mientras se veían los «Visto».
        if (l.otra) void otraLectura.current();
      }
    },
    [repoDelegar],
  );
  useEffect(() => {
    otraLectura.current = recargarChat;
  }, [recargarChat]);
  /** La que acabo de aprobar enseña «Quedó» un momento. */
  const [recien, setRecien] = useState<string | null>(null);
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
  const enPlan = useMemo(() => new Set(plan && plan.dia === hoy && plan.empezado ? plan.fichas : []), [plan, hoy]);
  // Los números del día van sobre todo el tablero, nunca sobre lo filtrado (02 §9).
  const conteo = useMemo(() => contarDia(fichas, plan, hoy), [fichas, plan, hoy]);
  const racha = useMemo(() => calcularRacha(actividad, hoy), [actividad, hoy]);
  const contexto = useMemo<ContextoFiltros>(
    () => ({ hoy, etiqueta: (id) => porId.get(id)?.name ?? "", persona: nombre, enPlan: (id) => enPlan.has(id) }),
    [hoy, porId, nombre, enPlan],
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

  // Al terminar algo o subir un avance (02 §12): confeti chico desde la palomita; grande si se
  // cumple el plan, se limpia el tablero o la racha llega a 5. Terminar o avanzar hoy ya no cuenta
  // para la racha (decisión 149). Se dispara después de pintar; devuelve el aviso de las grandes.
  const festejar = useCallback(
    (previas: readonly Ficha[], despues: readonly Ficha[], id: string, origen: Punto | undefined, termino: boolean): string | null => {
      const dia = relojDe(zona).hoy;
      const p = planRef.current;
      // La racha ya no se mueve aquí: solo cuenta el día que se cierra (decisión 149).
      const racha = calcularRacha(actividadRef.current, dia).dias;
      const c = celebracion(
        { conteo: contarDia(previas, p, dia), racha },
        { conteo: contarDia(despues, p, dia), racha },
        termino,
      );
      if (!c) return null;
      fiesta.current = { id, grande: c.grande, origen };
      return c.grande ? c.texto : null;
    },
    [zona],
  );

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
    if (b.hacer) b.hacer();
    else guardar([b.id], () => repo.current!.eliminar(b.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Se publicó otra versión mientras la página estaba abierta (decisión 116): ya no se guarda nada. */
  const paginaVieja = useRef(false);

  const mostrarAviso = useCallback(
    (texto: string, boton?: DatosAviso["boton"], abrir?: () => void) => {
      // Con la página vieja, el único aviso es el de la recarga (no «Revisa tu conexión»).
      if (paginaVieja.current) return;
      confirmarBorrado();
      clearTimeout(timerAviso.current);
      setAviso({ n: Date.now(), texto, boton, abrir });
      setAvisoVisible(true);
      timerAviso.current = window.setTimeout(() => setAvisoVisible(false), DURACION_AVISO);
    },
    [confirmarBorrado],
  );

  // ── Sin conexión (Fase 8): lo que no llegó por falta de red espera y se vuelve a mandar ──
  const enLinea = useSyncExternalStore(suscribirRed, () => navigator.onLine, () => true);
  const [esperandoRed, setEsperandoRed] = useState(false);
  /** Cambios en la cola que aún no se guardan (para avisar antes de cerrar la página). */
  const porGuardar = useRef(0);
  const conReintento = useCallback(
    async <T,>(operacion: () => Promise<T>): Promise<T> => {
      let espero = false;
      for (;;) {
        try {
          const r = await operacion();
          if (espero) {
            setEsperandoRed(false);
            mostrarAviso("Volvió la conexión. Ya se guardó lo pendiente.");
          }
          return r;
        } catch (error) {
          if (!esFallaDeRed(error)) throw error;
          if (!espero) {
            espero = true;
            setEsperandoRed(true);
          }
          await esperarConexion();
        }
      }
    },
    [mostrarAviso],
  );

  // ── Guardar: en orden, uno por uno; si la base lo rechaza, se vuelve a cargar el tablero ──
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
    porGuardar.current += 1;
    cola.current = cola.current.then(async () => {
      let guardadas: Ficha[] | void = undefined;
      let fallo = false;
      try {
        guardadas = await conReintento(operacion);
      } catch (error) {
        console.error(error);
        fallo = true;
      }
      porGuardar.current -= 1;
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
      op: { flip?: boolean; mensaje?: string; enfocar?: boolean; origen?: Punto; alDeshacer?: () => void } = {},
    ) => {
      const previas = fichasRef.current;
      const antes = previas.find((f) => f.id === id);
      const r = mover(previas, id, col, antesDe, reloj());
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
        const grande = col === "done" ? festejar(previas, r.fichas, id, op.origen, true) : null;
        const texto = grande ?? op.mensaje ?? (col === "done" ? "Marcado como hecho" : `Movido a ${columna(col).nombre}`);
        mostrarAviso(texto, {
          etiqueta: "Deshacer",
          alHacer: () => {
            deshacerUltima(r);
            op.alDeshacer?.();
          },
        });
      }
      return r;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reloj, prepararFlip, ponerFichas, anunciar, mostrarAviso, deshacerUltima, festejar],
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

  /** «Pedir visto bueno» (docs/02 §30): lo que cerré queda «En espera» hasta que quien lo envió responda. */
  function pedirVistoBueno(id: string, a?: string) {
    const ficha = fichasRef.current.find((f) => f.id === id);
    // Lo que me enviaron lo aprueba quien lo envió; lo mío, a quien yo elija (docs/02 §33).
    const quien = ficha?.sentBy ?? a;
    if (!ficha || !quien || ficha.col !== "done") return;
    const pedido = { pideOk: true, okAt: null, ...(ficha.sentBy ? {} : { okBy: quien }) };
    ponerFichas(fichasRef.current.map((f) => (f.id === id ? { ...f, ...pedido } : f)));
    guardar([id], async () => {
      await repoDelegar.pedirOk(id, ficha.sentBy ? undefined : quien);
      // En memoria la ficha vive en el repositorio del tablero: ahí también queda pedido.
      if (modo !== "base") return repo.current!.editar(id, pedido as CambiosFicha);
    });
    const texto = `Visto bueno pedido a ${nombre(quien).split(" ")[0] || "quien la envió"}`;
    anunciar(texto);
    mostrarAviso(texto);
  }

  // Estable, para no repintar todas las tarjetas: siempre llama a la versión vigente.
  const pedirOkVigente = useRef(pedirVistoBueno);
  useEffect(() => {
    pedirOkVigente.current = pedirVistoBueno;
  });
  const alPedirOk = useCallback((id: string) => pedirOkVigente.current(id), []);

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

  /** «Ya lo estoy haciendo»: se prende o se apaga, solo en Hoy. */
  const alHacer = useCallback(
    (id: string) => {
      const ficha = fichasRef.current.find((f) => f.id === id);
      const nueva = ficha && ponerHaciendo(ficha, !seHace(ficha), reloj());
      if (!nueva) return;
      ponerFichas(fichasRef.current.map((f) => (f.id === id ? nueva : f)));
      guardar([id], () => repo.current!.hacer(id, seHace(nueva)));
      anunciar(seHace(nueva) ? `Empezaste ${nueva.title}` : `Pausaste ${nueva.title}`);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reloj, ponerFichas, anunciar],
  );

  /**
   * Avance desde la tarjeta (paquete 1, punto 9): se arrastra la barra sin abrir la ficha. Al
   * soltar en 100 pasa a Hecho con confeti desde el cursor o el dedo; «Deshacer» la regresa a su
   * columna con el porcentaje que tenía.
   */
  const avanzarDesdeTarjeta = useCallback(
    (id: string, valor: number, origen: Punto) => {
      const previas = fichasRef.current;
      const ficha = previas.find((f) => f.id === id);
      if (!ficha || ficha.col === "done") return;
      const ca = cambiarAvance(ficha, valor, reloj());
      if (!ca) return;
      const nuevo = ca.ficha.progress;
      const conAvance = previas.map((f) => (f.id === id ? ca.ficha : f));
      const regresarAvance = () => {
        ponerFichas(
          fichasRef.current.map((f) =>
            f.id === id
              ? { ...f, progress: ficha.progress, progressOn: ficha.progressOn, progressFrom: ficha.progressFrom, progressFromOn: ficha.progressFromOn }
              : f,
          ),
        );
        guardar([id], () => repo.current!.avance(id, ficha.progress));
      };
      ponerFichas(conAvance);
      guardar([id], () => repo.current!.avance(id, nuevo));
      if (ca.aHecho) {
        moverFicha(id, "done", primeraDe(conAvance, "done", id), { origen, alDeshacer: regresarAvance });
        return;
      }
      anunciar(`${ficha.title}: avance ${nuevo}%`);
      const grande = festejar(previas, conAvance, id, origen, false);
      mostrarAviso(grande ?? `Avance ${nuevo}%`, {
        etiqueta: "Deshacer",
        alHacer: () => {
          regresarAvance();
          anunciar("Cambio deshecho");
        },
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reloj, ponerFichas, moverFicha, anunciar, festejar, mostrarAviso],
  );

  // ── Mi etiqueta ──
  /** Crea una etiqueta mía (o regresa la que ya tengo con ese nombre). Se pinta antes de guardarse. */
  function crearEtiqueta(nombre: string): Etiqueta {
    const r = nuevaEtiqueta(etiquetasRef.current, nombre, nuevoId());
    if (!r) throw new Error("La etiqueta necesita un nombre");
    if (!r.creada) return r.etiqueta;
    etiquetasRef.current = [...etiquetasRef.current, r.etiqueta];
    setEtiquetas(etiquetasRef.current);
    // En la misma fila de guardado: llega a la base antes que la ficha que la usa.
    guardar([], () => repo.current!.crearEtiqueta(r.etiqueta));
    return r.etiqueta;
  }

  const ponerEtiquetas = (lista: Etiqueta[]) => {
    etiquetasRef.current = lista;
    setEtiquetas(lista);
  };

  /** Configuración: cambia nombre, color o icono. Falso si el nombre queda vacío o ya lo tengo. */
  function editarEtiqueta(entrada: Etiqueta): boolean {
    const name = limpiarNombreEtiqueta(entrada.name);
    const igual = buscarEtiquetaPorNombre(etiquetasRef.current, name);
    if (!name || (igual && igual.id !== entrada.id)) return false;
    const etiqueta = { ...entrada, name };
    ponerEtiquetas(etiquetasRef.current.map((t) => (t.id === etiqueta.id ? etiqueta : t)));
    guardar([], () => repo.current!.editarEtiqueta(etiqueta));
    return true;
  }

  /**
   * Configuración: elimina una etiqueta mía, con «Deshacer». Las fichas que la traían se quedan
   * sin etiqueta. Se manda a la base cuando el aviso ya no se puede deshacer.
   */
  function eliminarEtiqueta(id: string) {
    const etiqueta = etiquetasRef.current.find((t) => t.id === id);
    if (!etiqueta) return;
    const lugar = etiquetasRef.current.indexOf(etiqueta);
    const conElla = new Set(fichasRef.current.filter((f) => f.tagId === id).map((f) => f.id));
    const delArchivo = new Set(archivoRef.current.filter((f) => f.tagId === id).map((f) => f.id));
    const filtradas = filtros.etiquetas.includes(id);
    ponerEtiquetas(etiquetasRef.current.filter((t) => t.id !== id));
    ponerFichas(fichasRef.current.map((f) => (f.tagId === id ? { ...f, tagId: null } : f)));
    ponerArchivo(archivoRef.current.map((f) => (f.tagId === id ? { ...f, tagId: null } : f)));
    if (filtradas) cambiarFiltros({ ...filtros, etiquetas: filtros.etiquetas.filter((x) => x !== id) });
    mostrarAviso(`Etiqueta «${etiqueta.name}» eliminada`, {
      etiqueta: "Deshacer",
      alHacer: () => {
        const b = borrado.current;
        if (b && b.id === id) {
          clearTimeout(b.timer);
          borrado.current = null;
        }
        const lista = [...etiquetasRef.current];
        lista.splice(lugar, 0, etiqueta);
        ponerEtiquetas(lista);
        ponerFichas(fichasRef.current.map((f) => (conElla.has(f.id) ? { ...f, tagId: id } : f)));
        ponerArchivo(archivoRef.current.map((f) => (delArchivo.has(f.id) ? { ...f, tagId: id } : f)));
        anunciar("Cambio deshecho");
      },
    });
    borrado.current = {
      id,
      timer: window.setTimeout(confirmarBorrado, DURACION_AVISO),
      hacer: () => guardar([], () => repo.current!.eliminarEtiqueta(id)),
    };
  }

  // ── Perfil y archivo (paquete 1, puntos 12 y 13) ──
  const ponerArchivo = (lista: Ficha[]) => {
    archivoRef.current = lista;
    setArchivo(lista);
  };

  /** Pasa estas fichas del tablero al archivo (en pantalla). */
  function alArchivo(ids: readonly string[]) {
    const idas = fichasRef.current.filter((f) => ids.includes(f.id));
    if (!idas.length) return;
    prepararFlip(280, true);
    ponerFichas(fichasRef.current.filter((f) => !ids.includes(f.id)));
    ponerArchivo([...idas, ...archivoRef.current.filter((f) => !ids.includes(f.id))]);
  }

  /** Regresa estas fichas del archivo a Hecho (en pantalla). */
  function delArchivoAHecho(ids: readonly string[]) {
    const vuelven = archivoRef.current.filter((f) => ids.includes(f.id));
    if (!vuelven.length) return;
    prepararFlip(280, true);
    ponerArchivo(archivoRef.current.filter((f) => !ids.includes(f.id)));
    ponerFichas([...fichasRef.current.filter((f) => !ids.includes(f.id)), ...vuelven]);
  }

  /** Guarda lo que cambió de mi perfil. Si cambian los días de archivo, archiva lo que ya toca. */
  function guardarPerfil(cambios: Partial<Perfil>) {
    // El día en que empieza a contar el estado lo guarda la base; aquí se enseña igual.
    setPerfil((p) => ({ ...p, ...cambios, ...(cambios.status !== undefined ? { statusOn: reloj().hoy } : {}) }));
    cola.current = cola.current.then(async () => {
      try {
        await conReintento(() => repo.current!.perfil(cambios));
        if (cambios.archiveDays === undefined) return;
        const ids = await conReintento(() => repo.current!.archivar("solas"));
        if (!ids.length) return;
        alArchivo(ids);
        mostrarAviso(textoArchivadasSolas(ids.length));
      } catch (error) {
        console.error(error);
        mostrarAviso("No se pudo guardar. Revisa tu conexión.");
      }
    });
  }

  /** La caja de la columna Hecho: archiva todo menos lo cerrado hoy, con «Deshacer». */
  function archivarHecho() {
    const ids = porArchivarAMano(fichasRef.current, reloj().hoy).map((f) => f.id);
    if (!ids.length) {
      mostrarAviso(TEXTO_NADA_QUE_ARCHIVAR);
      return;
    }
    alArchivo(ids);
    guardar([], async () => {
      await repo.current!.archivar(ids);
    });
    anunciar(textoArchivadas(ids.length));
    mostrarAviso(textoArchivadas(ids.length), {
      etiqueta: "Deshacer",
      alHacer: () => {
        delArchivoAHecho(ids);
        guardar([], async () => {
          await repo.current!.desarchivar(ids);
        });
        anunciar("Cambio deshecho");
      },
    });
  }

  /** Archivar una sola, desde su panel. */
  function archivarUna(ficha: Ficha) {
    const id = ficha.id;
    alArchivo([id]);
    guardar([], async () => {
      await repo.current!.archivar([id]);
    });
    anunciar("Archivado");
    mostrarAviso("Archivado", {
      etiqueta: "Deshacer",
      alHacer: () => {
        delArchivoAHecho([id]);
        guardar([], async () => {
          await repo.current!.desarchivar([id]);
        });
      },
    });
  }

  /** Tocar un resultado del buscador: la ficha, lo enviado o, si es del archivo, de vuelta a Hecho. */
  function regresarDelArchivo(ficha: Ficha) {
    const id = ficha.id;
    delArchivoAHecho([id]);
    guardar([], async () => {
      await repo.current!.desarchivar([id]);
    });
    enfocar.current = id;
    anunciar(`Regresó a Hecho: ${ficha.title}`);
    mostrarAviso("Regresó a Hecho", {
      etiqueta: "Deshacer",
      alHacer: () => {
        alArchivo([id]);
        guardar([], async () => {
          await repo.current!.archivar([id]);
        });
        anunciar("Cambio deshecho");
      },
    });
  }

  function elegirResultado(r: ResultadoBusqueda) {
    if (r.tipo === "archivo") {
      regresarDelArchivo(r.ficha);
      return;
    }
    if (r.tipo === "enviada") {
      setPanelEnviados({ abierto: true, persona: r.enviado.para, estado: r.enviado.col === "done" ? "done" : "open", fila: r.enviado.id });
      return;
    }
    irAColumna(r.ficha.col);
    abrirFicha(r.ficha.id);
  }

  // ── Repetir ──
  const ponerRepeticiones = (lista: Repeticion[]) => {
    repeticionesRef.current = lista;
    setRepeticiones(lista);
  };

  /** La lista de Configuración: deja de repetir una regla, con «Deshacer». Las fichas se quedan. */
  function dejarDeRepetir(idRegla: string) {
    const regla = repeticionesRef.current.find((r) => r.id === idRegla);
    if (!regla) return;
    const lugar = repeticionesRef.current.indexOf(regla);
    const ligadas = new Set(fichasRef.current.filter((f) => f.recId === idRegla).map((f) => f.id));
    ponerRepeticiones(repeticionesRef.current.filter((r) => r.id !== idRegla));
    ponerFichas(fichasRef.current.map((f) => (f.recId === idRegla ? { ...f, recId: null } : f)));
    mostrarAviso(`«${regla.title}» ya no se repite`, {
      etiqueta: "Deshacer",
      alHacer: () => {
        const b = borrado.current;
        if (b && b.id === idRegla) {
          clearTimeout(b.timer);
          borrado.current = null;
        }
        const lista = [...repeticionesRef.current];
        lista.splice(lugar, 0, regla);
        ponerRepeticiones(lista);
        ponerFichas(fichasRef.current.map((f) => (ligadas.has(f.id) ? { ...f, recId: idRegla } : f)));
        anunciar("Cambio deshecho");
      },
    });
    borrado.current = {
      id: idRegla,
      timer: window.setTimeout(confirmarBorrado, DURACION_AVISO),
      hacer: () => guardar([], () => repo.current!.dejarDeRepetir(idRegla)),
    };
  }

  /**
   * Lo que dice «Repetir» al cerrar la ficha: crea o actualiza su regla (con el título, las notas
   * y la etiqueta de la ficha) o, con «No se repite», la borra. Se pinta antes de guardarse.
   */
  function aplicarRepetir(id: string, v: ValoresHoja) {
    const actualId = fichasRef.current.find((f) => f.id === id)?.recId ?? null;
    const anterior = actualId ? (repeticionesRef.current.find((r) => r.id === actualId) ?? null) : null;
    const regla = reglaAGuardar(anterior, v.repetir);
    if (!regla) {
      if (!actualId) return;
      ponerRepeticiones(repeticionesRef.current.filter((r) => r.id !== actualId));
      ponerFichas(fichasRef.current.map((f) => (f.recId === actualId ? { ...f, recId: null } : f)));
      guardar([id], () => repo.current!.repetir(id, null));
      return;
    }
    const title = limpiarTitulo(v.title) || anterior?.title || "";
    if (!title) return;
    const rep: Repeticion = { ...regla, id: actualId ?? nuevoId(), title, notes: v.notes.trim(), tagId: v.tagId, lastOn: anterior?.lastOn ?? reloj().hoy };
    if (anterior && JSON.stringify(anterior) === JSON.stringify({ ...anterior, ...rep })) return;
    ponerRepeticiones(anterior ? repeticionesRef.current.map((r) => (r.id === rep.id ? rep : r)) : [...repeticionesRef.current, rep]);
    if (!actualId) ponerFichas(fichasRef.current.map((f) => (f.id === id ? { ...f, recId: rep.id } : f)));
    // Con el id pendiente: lo que regrese un guardado anterior de esta ficha no pisa su regla.
    guardar([id], () => repo.current!.repetir(id, rep));
  }

  // Al cambiar de día con la página abierta: se crean las fichas de las reglas que tocan hoy.
  const diaRevisado = useRef(hoyInicial);
  useEffect(() => {
    if (diaRevisado.current === hoy) return;
    diaRevisado.current = hoy;
    cola.current = cola.current.then(async () => {
      try {
        const r = await repo.current!.crearRepetidas();
        if (!r) return;
        ponerRepeticiones(r.repeticiones);
        const nuevas = r.fichas.filter((n) => !fichasRef.current.some((f) => f.id === n.id));
        if (!nuevas.length) return;
        prepararFlip(280, true);
        ponerFichas([...nuevas, ...fichasRef.current]);
      } catch {
        // Sin conexión: se crean al abrir la app la próxima vez.
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoy]);

  // ── Crear ──
  // Lo nuevo hereda los filtros activos cuando son únicos (docs/02, sección 2); si aun así el
  // filtro lo oculta, el aviso lo dice y ofrece «Ver todo».
  function crearFicha(valores: Partial<ValoresHoja> & { title: string; col: ColumnaId }, rapido: boolean, archivos: readonly ArchivoListo[] = []) {
    const { estatus, avance: _avance, repetir: _repetir, para: _para, ...datos } = valores;
    void _avance;
    void _repetir;
    void _para;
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
    adjuntarNueva(nueva.id, archivos);
    if (conEstatus) guardar([nueva.id], () => repo.current!.estatus(nueva.id, pintada.statusText));
    if (valores.repetir) aplicarRepetir(nueva.id, { ...VALORES_VACIOS, ...valores, tagId: nueva.tagId, dueOn: nueva.dueOn });
    tablero.current?.querySelector<HTMLElement>(`#col-${nueva.col} .list`)?.scrollTo({ top: 0 });
    anunciar(`Agregado a ${columna(nueva.col).nombre}: ${nueva.title}`);
    if (hayFiltros(filtrosRef.current) && !coincide(pintada, filtrosRef.current, contextoRef.current)) {
      mostrarAviso("Agregado, pero el filtro lo oculta", { etiqueta: "Ver todo", alHacer: limpiarFiltros });
      return;
    }
    if (!rapido) {
      irAColumna(nueva.col);
      mostrarAviso(`Agregado a ${columna(nueva.col).nombre}`, {
        etiqueta: "Deshacer",
        alHacer: () => {
          // Deshacer también se lleva la regla que nació con la ficha.
          if (valores.repetir) aplicarRepetir(nueva.id, { ...VALORES_VACIOS, title: nueva.title });
          deshacerUltima(r);
        },
      });
    }
  }

  // ── Delegar: abrir una recibida, enviar, retirar y lo que llega en tiempo real (Fase 4) ──

  /** Abre la hoja. Si me la enviaron: deja de ser nueva y el toque queda visto («Urge» sigue). */
  function abrirFicha(id: string, encima = false, mas: Partial<Pagina> = {}) {
    if (nuevo) ir({ k: "ficha", id, ...mas }, encima);
    else setHoja({ tipo: "editar", id });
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
  function elegirAviso(a: AvisoCampana, encima = false) {
    const destino = destinoAviso(a);
    // Un cambio de columna en algo de mi tablero (me lo regresaron) abre la ficha, no Enviados.
    const esMia = a.tipo === "status" && fichasRef.current.some((x) => x.id === a.fichaId);
    if (nuevo && destino.tipo === "enviados" && !esMia) {
      const esta = enviados.some((e) => e.id === a.fichaId);
      ir(esta ? { k: "enviada", id: a.fichaId } : { k: "lista", id: destino.persona }, encima);
      return;
    }
    if (destino.tipo === "enviados" && !esMia) {
      setPanelEnviados({ abierto: true, persona: destino.persona, estado: destino.estado, fila: destino.fila ? a.fichaId : null });
      return;
    }
    const f = fichasRef.current.find((x) => x.id === a.fichaId);
    if (!f) {
      mostrarAviso(TEXTO_YA_NO_ESTA);
      void recargarAvisos();
      return;
    }
    irAColumna(f.col);
    abrirFicha(a.fichaId, encima);
  }

  function marcarTodoVisto() {
    setAvisos(marcarLeidos);
    repoDelegar
      .marcarTodoVisto()
      .catch(() => mostrarAviso("No se pudo guardar. Revisa tu conexión."))
      .finally(recargarAvisos);
  }

  function avisarEnviado(para: string, titulo: string, id: string) {
    void cola.current.then(recargarEnviados);
    if (nuevo) {
      const quien = nombre(para).split(" ")[0];
      setTraer((x) => ({ persona: para, n: (x?.n ?? 0) + 1 }));
      setFiltroEquipo("");
      anunciar(`Se lo pediste a ${quien}: ${titulo}`);
      mostrarAviso(`Se lo pediste a ${quien}`, { etiqueta: "Ver", alHacer: () => ir({ k: "enviada", id }) });
      return;
    }
    anunciar(`Enviado a ${nombre(para)}: ${titulo}`);
    mostrarAviso(`Enviado a ${nombre(para)}`, { etiqueta: "Ver", alHacer: () => setPanelEnviados({ abierto: true, persona: para }) });
  }

  /** Ya se envió: si una copia falla, el pendiente ya llegó y se dice. */
  async function mandarCopias(id: string, v: ValoresHoja) {
    for (const quien of v.para ? (v.copia ?? []) : []) {
      await repoDelegar.copiar(id, quien, true).catch(() => mostrarAviso(`No se le pudo avisar a ${nombre(quien).split(" ")[0]}`));
    }
  }

  /** Enviar una ficha que ya está en mi tablero: deja mi tablero y llega al Recibidos del otro. */
  function enviarExistente(ficha: Ficha, v: ValoresHoja) {
    const id = ficha.id;
    const e = editar(fichasRef.current, id, { title: v.title, notes: v.notes, tagId: v.tagId, dueOn: v.dueOn });
    const nueva = e ? e.despues[0] : ficha;
    const estatus = v.estatus.replace(/\s+/g, " ").trim();
    prepararFlip(280, true);
    ponerFichas(fichasRef.current.filter((f) => f.id !== id));
    // Si estaba en mi plan del día, sale del plan (02 §3; en la base lo hace enviar_ficha).
    const p = planRef.current;
    if (p?.fichas.includes(id)) ponerPlan({ ...p, fichas: p.fichas.filter((x) => x !== id) });
    guardar([id], async () => {
      if (e) {
        await repo.current!.editar(id, { title: nueva.title, notes: nueva.notes, tagId: nueva.tagId, dueOn: nueva.dueOn });
      }
      if (estatus && estatus !== ficha.statusText) await repo.current!.estatus(id, estatus);
      await repoDelegar.enviar(nueva, v.para, v.vistoBueno);
      await mandarCopias(nueva.id, v);
    });
    avisarEnviado(v.para, nueva.title, nueva.id);
  }

  /** Crear con «Para»: se crea y se envía; nunca aparece en mi tablero. */
  /**
   * Los archivos de una ficha recién creada: suben desde ya y se le pegan cuando existe. No la detienen:
   * si uno falla, la ficha ya está y se dice cuál faltó.
   */
  function adjuntarNueva(id: string, archivos: readonly ArchivoListo[]) {
    if (!archivos.length) return;
    const subidas = archivos.map((a) => subirListo(a).catch(() => null));
    // Mientras sube, la página no se recarga por versión.
    porGuardar.current += 1;
    void cola.current.then(async () => {
      for (const [i, a] of archivos.entries()) {
        try {
          const subido = await subidas[i];
          if (!subido) throw new Error("No subió");
          await repoDelegar.adjuntar(id, subido);
          setArchivosNuevos((n) => n + 1);
        } catch {
          mostrarAviso(`No se pudo adjuntar «${a.nombre}». Ábrela y súbelo otra vez.`);
        }
      }
      porGuardar.current -= 1;
    });
  }

  function enviarNueva(v: ValoresHoja, archivos: readonly ArchivoListo[] = []) {
    const ahora = reloj();
    // Mi etiqueta se queda conmigo (para encontrarla en Enviados); a la otra persona no le llega.
    const r = crear([], { id: nuevoId(), col: "todo", title: v.title, notes: v.notes, tagId: v.tagId, dueOn: v.dueOn }, ahora);
    if (!r) return;
    const nueva = r.despues[0];
    guardar([nueva.id], async () => {
      await repo.current!.crear(nueva);
      await repoDelegar.enviar(nueva, v.para, v.vistoBueno);
      await mandarCopias(nueva.id, v);
    });
    adjuntarNueva(nueva.id, archivos);
    // La regla es mía aunque la ficha se vaya: la próxima vez nace en mi Hoy.
    if (v.repetir) aplicarRepetir(nueva.id, v);
    avisarEnviado(v.para, nueva.title, nueva.id);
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
        void recargarEnviados();
        anunciar(`Regresó a tu Por hacer: ${f.title}`);
        mostrarAviso("Regresó a tu Por hacer");
        return true;
      } catch {
        mostrarAviso("No se pudo retirar: ya la acomodó o no hay conexión.");
        return false;
      }
    },
    [repoDelegar, prepararFlip, ponerFichas, reloj, anunciar, mostrarAviso, recargarEnviados],
  );

  const errorDelegar = useCallback((texto: string) => mostrarAviso(texto), [mostrarAviso]);

  // Conversaciones: se leen al abrir y cada vez que cambian los mensajes de lo recibido o lo enviado.
  const clavesRecibidas = fichas
    .filter((f) => f.sentBy)
    .map((f) => `${f.id}:${f.title}:${f.col === "done"}:${f.okAt ?? ""}`)
    .join("|");
  useEffect(() => {
    (repoDelegar as Partial<RepositorioDelegarEnMemoria>).conFichas?.(fichasRef.current);
    let vigente = true;
    // El chat primero: las lecturas van en fila y es lo que se está esperando.
    if (nuevo) void cola.current.then(() => recargarChat());
    repoDelegar
      .hilos()
      .then((lista) => vigente && setHilos(lista))
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [repoDelegar, clavesRecibidas, conversaciones, enviados, nuevo, recargarChat]);
  // La tarjeta de una recibida cuya conversación me toca lleva «Te toca».
  const conversacionesConTurno = useMemo(() => {
    const tocan = fichasQueMeTocan(hilos);
    if (!tocan.size) return conversaciones;
    const salida = { ...conversaciones };
    for (const id of tocan) salida[id] = { ...(salida[id] ?? SIN_CONVERSACION), teToca: true };
    return salida;
  }, [conversaciones, hilos]);
  /** «No necesita respuesta»: sale de «Te toca» al instante; vuelve si escriben otra vez. */
  const despacharHilo = useCallback(
    (h: Hilo) => {
      setHilos((lista) => lista.filter((x) => x.fichaId !== h.fichaId));
      anunciar("Conversación despachada");
      repoDelegar
        .despachar(h.fichaId)
        .catch(() => mostrarAviso("No se pudo guardar. Revisa tu conexión."))
        .finally(() => {
          void recargarHilos();
          void recargarConversaciones();
          void recargarAvisos();
          void recargarEnviados();
        });
    },
    [repoDelegar, anunciar, mostrarAviso, recargarHilos, recargarConversaciones, recargarAvisos, recargarEnviados],
  );

  // ── Enviados: visto bueno y eliminar (paquete 1, puntos 7 y 8) ──
  // Las tres se pintan al instante y se mandan cuando el aviso ya no se puede deshacer (igual que
  // el borrado de una ficha propia): así «Deshacer» no tiene que reconstruir nada en el tablero
  // de la otra persona.
  const [pendienteEnviado, setPendienteEnviado] = useState<PendienteEnviado | null>(null);
  /** La operación ya se guardó: el panel la suelta en cuanto vuelve a leer la lista. */
  const pendienteGuardado = useRef(false);
  const aplazarEnviada = useCallback(
    (p: PendienteEnviado, texto: string, operacion: () => Promise<void>) => {
      mostrarAviso(texto, {
        etiqueta: "Deshacer",
        alHacer: () => {
          const b = borrado.current;
          if (b && b.id === p.id) {
            clearTimeout(b.timer);
            borrado.current = null;
          }
          setPendienteEnviado(null);
          void recargarAvisos();
          anunciar("Cambio deshecho");
        },
      });
      anunciar(texto);
      pendienteGuardado.current = false;
      setPendienteEnviado(p);
      // El aviso de «falta tu visto bueno» (o cualquiera de esa ficha, si se elimina) ya no aplica.
      setAvisos((lista) => lista.filter((a) => a.fichaId !== p.id || (p.tipo !== "eliminar" && a.tipo !== "done")));
      borrado.current = {
        id: p.id,
        timer: window.setTimeout(confirmarBorrado, DURACION_AVISO),
        hacer: () => {
          operacion()
            .then(() => {
              pendienteGuardado.current = true;
            })
            .catch(() => {
              setPendienteEnviado((actual) => (actual?.id === p.id ? null : actual));
              mostrarAviso("No se pudo guardar. Revisa tu conexión.");
            })
            .finally(() => {
              void recargarAvisos();
              void recargarEnviados().then(() => {
                // Ya se guardó y la lista ya lo trae: lo aplazado se suelta.
                if (!nuevo || !pendienteGuardado.current) return;
                setPendienteEnviado((actual) => (actual?.id === p.id ? null : actual));
              });
              setVersionVivo((v) => v + 1);
            });
        },
      };
    },
    [mostrarAviso, anunciar, confirmarBorrado, recargarAvisos, recargarEnviados, nuevo],
  );
  const primerNombreDe = useCallback((id: string) => nombre(id).split(" ")[0] ?? "", [nombre]);
  const eliminarEnviada = useCallback(
    (e: Enviado) => aplazarEnviada({ id: e.id, tipo: "eliminar" }, `Eliminado del tablero de ${primerNombreDe(e.para)}`, () => repoDelegar.eliminarEnviada(e.id)),
    [aplazarEnviada, primerNombreDe, repoDelegar],
  );
  const darVistoBueno = useCallback(
    (e: Enviado) => aplazarEnviada({ id: e.id, tipo: "ok" }, nuevo ? `Quedó. ${primerNombreDe(e.para)} ya lo sabe` : "Visto bueno dado", () => repoDelegar.vistoBueno(e.id)),
    [aplazarEnviada, repoDelegar, nuevo, primerNombreDe],
  );
  const regresarEnviada = useCallback(
    (e: Enviado, motivo: string) =>
      aplazarEnviada({ id: e.id, tipo: "regresar", motivo }, nuevo ? `Se lo regresaste a ${primerNombreDe(e.para)}` : `Regresó a Hoy de ${primerNombreDe(e.para)}`, () => repoDelegar.regresar(e.id, motivo)),
    [aplazarEnviada, primerNombreDe, repoDelegar, nuevo],
  );
  /** El panel volvió a leer la lista: si lo aplazado ya se guardó, la lista ya lo trae. */
  const alLeerEnviados = useCallback(() => {
    void recargarAvisos();
    if (!pendienteGuardado.current) return;
    pendienteGuardado.current = false;
    setPendienteEnviado(null);
  }, [recargarAvisos]);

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
      void cola.current.then(recargarEnviados);
      setVersionVivo((v) => v + 1);
    },
    [arrastrando, prepararFlip, ponerFichas, recargarConversaciones, recargarAvisos, recargarEnviados],
  );
  const alMensajeEnVivo = useCallback(() => {
    if (nuevo) void recargarChat();
  }, [nuevo, recargarChat]);
  useTiempoReal(modo === "base", yo, alMensajeEnVivo, alCambioEnVivo);
  // En /prueba, la prueba hace de la otra persona.
  useEffect(() => {
    if (modo !== "memoria") return;
    const llega = (e: Event) => {
      const { otro, texto } = (e as CustomEvent<{ otro: string; texto: string }>).detail;
      (repoDelegar as RepositorioDelegarEnMemoria).llegaDe(otro, texto);
    };
    window.addEventListener("prueba:escribe", llega);
    return () => window.removeEventListener("prueba:escribe", llega);
  }, [modo, repoDelegar]);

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
  /** De varias personas salen varias fichas: se abre la que toca, con las demás detrás. */
  function abrirDeFila(fila: { fichas: readonly PendienteDeChat[]; i: number }) {
    const x = fila.fichas[fila.i];
    setHoja(x ? { tipo: "crear", col: "todo", para: x.para, con: { title: x.title, notes: x.notes }, fila } : null);
  }

  function cerrarHoja(h: Hoja, cierre: CierreHoja, archivos: readonly ArchivoListo[] = []) {
    setHoja(null);
    if (h.tipo === "crear") {
      if (cierre.tipo === "guardar" && limpiarTitulo(cierre.valores.title)) {
        if (cierre.valores.para) enviarNueva(cierre.valores, archivos);
        else crearFicha(cierre.valores, false, archivos);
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
    if (cierre.tipo === "guardar") guardarFicha(id, cierre.valores);
  }

  /** Guarda lo que cambió de una ficha. `enVivo`: el panel sigue abierto, así que no se mueve el foco. */
  function guardarFicha(id: string, v: ValoresHoja, enVivo = false) {
    const previas = fichasRef.current;
    let ficha = previas.find((f) => f.id === id);
    if (!ficha) return;
    // «Repetir» primero y aparte: no depende de que algo más haya cambiado.
    aplicarRepetir(id, v);
    ficha = fichasRef.current.find((f) => f.id === id) ?? ficha;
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
      dueOn: v.dueOn,
    });
    const base = e ? e.fichas : conEstatusOAvance;
    // Llegar a 100% manda la ficha a Hecho, arriba, con «Deshacer».
    const destino: ColumnaId = ca?.aHecho ? "done" : v.col;
    const cambiaCol = destino !== ficha.col && destino !== "inbox";
    const m = cambiaCol ? mover(base, id, destino, primeraDe(base, destino, id), ahora) : null;
    if (!e && !m) {
      if (!enVivo) enfocar.current = id;
      if (ce || ca) {
        ponerFichas(conEstatusOAvance);
        if (ca) pulso.current = id;
        const grande = ca ? festejar(previas, conEstatusOAvance, id, undefined, false) : null;
        if (grande) mostrarAviso(grande);
        else if (avanceGuardado !== null) mostrarAviso(`Avance: ${avanceGuardado}%`);
      }
      return;
    }
    const r = e && m ? combinar(e, m) : (e ?? m)!;
    prepararFlip(280, true);
    if (!enVivo) enfocar.current = id;
    if (m || ca) pulso.current = id;
    ponerFichas(r.fichas);
    if (e) {
      const nueva = e.despues[0];
      guardar([id], () =>
        repo.current!.editar(id, {
          title: nueva.title,
          notes: nueva.notes,
          tagId: nueva.tagId,
          dueOn: nueva.dueOn,
        }),
      );
    }
    if (m) {
      guardarMovimiento(m, id);
      irAColumna(destino);
      const grande =
        destino === "done" ? festejar(previas, r.fichas, id, undefined, true) : ca ? festejar(previas, r.fichas, id, undefined, false) : null;
      const texto = grande ?? (destino === "done" ? "Marcado como hecho" : `Movido a ${columna(destino).nombre}`);
      mostrarAviso(texto, { etiqueta: "Deshacer", alHacer: () => deshacerUltima(r) });
    } else {
      const grande = ca ? festejar(previas, r.fichas, id, undefined, false) : null;
      if (grande) mostrarAviso(grande);
      else if (avanceGuardado !== null) mostrarAviso(`Avance: ${avanceGuardado}%`);
    }
  }

  // ── El día: empezar, cerrar y concentración (Fase 6) ──
  const primerNombre = nombre(yo).split(" ")[0] ?? "";

  function abrirEmpezar() {
    const ahora = reloj();
    const propuesta = proponerDia(
      fichasRef.current,
      { hoy: ahora.hoy, zona, dejadas: new Set(anterior?.dejadas ?? []), nombre },
      anterior,
    );
    setCompositor(null);
    setRitual({
      tipo: "empezar",
      propuesta,
      saludo: `${saludo(zona, new Date())}${primerNombre ? `, ${primerNombre}` : ""}`,
      resumen: resumenParaEmpezar(propuesta, anterior, ahora.hoy),
    });
  }

  /** «Plan cumplido · adelantar algo»: el diálogo de empezar, para agregar al día ya empezado. */
  function abrirAdelantar() {
    if (!planRef.current?.empezado) return;
    const ahora = reloj();
    const propuesta = proponerDia(fichasRef.current, { hoy: ahora.hoy, zona, dejadas: new Set(), nombre }, anterior, true);
    setCompositor(null);
    setRitual({ tipo: "empezar", propuesta, saludo: TITULO_ADELANTAR, resumen: RESUMEN_ADELANTAR, adelantar: true });
  }

  function abrirCerrar() {
    const p = planRef.current;
    if (!p) return;
    const ahora = reloj();
    const c = contarDia(fichasRef.current, p, ahora.hoy);
    const porId = new Map(fichasRef.current.map((f) => [f.id, f]));
    setCompositor(null);
    setRitual({
      tipo: "cerrar",
      titulo: `Así te fue hoy${primerNombre ? `, ${primerNombre}` : ""}`,
      conteo: c,
      // En el orden del tablero: la base no guarda el orden en que se eligieron (decisión 102).
      delPlan: p.fichas
        .map((id) => porId.get(id))
        .filter((f): f is Ficha => Boolean(f))
        .sort((x, y) => COLUMNAS.findIndex((c) => c.id === x.col) - COLUMNAS.findIndex((c) => c.id === y.col) || x.position - y.position),
      consejos: consejos(fichasRef.current, c, { hoy: ahora.hoy, zona, racha: racha.dias, enviados, nombre }),
      // Al cerrar, hoy ya cuenta para la racha.
      racha: calcularRacha(new Set([...actividadRef.current, ahora.hoy]), ahora.hoy).dias,
    });
  }

  /** «Empezar mi día con N»: el tablero se acomoda al instante y la base hace lo mismo. */
  function empezarElDia(elegidas: string[], adelantar = false) {
    const ahora = reloj();
    const antes = new Map(fichasRef.current.map((f) => [f.id, f]));
    const r = aplicarPlan(fichasRef.current, elegidas, ahora.hoy);
    const cambiadas = r.fichas.filter((f) => {
      const a = antes.get(f.id)!;
      return a.col !== f.col || a.position !== f.position || a.sinceOn !== f.sinceOn || a.isNew !== f.isNew;
    });
    const planAntes = planRef.current;
    // Al adelantar, lo que ya se cerró o está en revisión se queda en la cuenta del día.
    const delPlan = adelantar && planAntes ? planAlAdelantar(planAntes.fichas, elegidas, fichasRef.current) : elegidas;
    prepararFlip(280, true);
    ponerFichas(r.fichas);
    ponerPlan({ dia: ahora.hoy, abierto: true, empezado: true, cerrado: false, fichas: delPlan, planeadas: null, cerradas: null });
    setAnterior((a) => (a ? { ...a, dejadas: [] } : a));
    // Lo recibido que brincó a Hoy cambió de columna: «Urge» se apaga y «te envió» queda visto.
    for (const f of cambiadas) {
      if (!f.sentBy || antes.get(f.id)!.col === f.col) continue;
      setConversaciones((c) => (c[f.id]?.urgePor ? { ...c, [f.id]: { ...c[f.id], urgePor: null, urgeSinVer: false } } : c));
      void cola.current.then(() => repoDelegar.alMover(f.id)).then(recargarAvisos);
    }
    guardar(
      cambiadas.map((f) => f.id),
      async () => {
        try {
          if (adelantar) await repoDia.adelantar(elegidas, cambiadas);
          else await repoDia.empezar(elegidas, cambiadas);
        } catch (error) {
          ponerPlan(planAntes);
          throw error;
        }
      },
    );
    anunciar(`Plan listo: ${delPlan.length} para hoy`);
    mostrarAviso(avisoPlanListo(delPlan.length, r.regresaron));
  }

  /** «Cerrar el día»: lo de «Mañana» sale primero mañana; se guarda el resumen. */
  function cerrarElDia(manana: string[]) {
    const p = planRef.current;
    if (!p) return;
    const ahora = reloj();
    const c = contarDia(fichasRef.current, p, ahora.hoy);
    const anteriorAntes = anterior;
    ponerPlan({ ...p, cerrado: true, planeadas: c.planeadas, cerradas: c.cerradas });
    // Cerrar el día es lo que cuenta para la racha (decisión 149).
    if (!actividadRef.current.has(p.dia)) {
      actividadRef.current = new Set([...actividadRef.current, p.dia]);
      setActividad(actividadRef.current);
    }
    setAnterior({ dia: ahora.hoy, planeadas: c.planeadas, cerradas: c.cerradas, dejadas: manana });
    cola.current = cola.current.then(async () => {
      try {
        await conReintento(() => repoDia.cerrar(manana));
      } catch (error) {
        console.error(error);
        ponerPlan(p);
        setAnterior(anteriorAntes);
        mostrarAviso("No se pudo cerrar el día. Revisa tu conexión.");
      }
    });
    if (c.planeadas && c.cerradas >= c.planeadas) fiesta.current = { id: "", grande: true };
    anunciar("Día cerrado");
    mostrarAviso("Día cerrado. Descansa.");
  }

  const concentrar = useCallback(
    (si: boolean) => {
      setConcentrado(si);
      setCompositor(null);
      if (si && tablero.current) tablero.current.scrollLeft = 0;
      anunciar(si ? "Modo concentración: solo tu día. Solo los toques pasan por la campana." : "Saliste de concentración.");
    },
    [anunciar],
  );

  // Salir del home (paquete 2): queda anotado que hoy ya entraste, el tablero llega con su
  // animación y, si se entró por «esperan tu visto bueno», se abre Enviados. «Empezar mi día»
  // ya no sale en el home (ajustes del 6 dic): queda en el pie y en el menú.
  function entrarAlTablero(como: ComoEntrar) {
    enHomeRef.current = false;
    setEnHome(false);
    const dia = relojDe(zona).hoy;
    const p = planRef.current;
    if (!(p && p.dia === dia && (p.abierto || p.empezado))) {
      ponerPlan(
        p && p.dia === dia
          ? { ...p, abierto: true }
          : { dia, abierto: true, empezado: false, cerrado: false, fichas: [], planeadas: null, cerradas: null },
      );
      void repoDia.posponer().catch(() => undefined);
    }
    const quieto = movimientoReducido();
    if (!quieto) {
      // Las fichas que quedan debajo del borde de su columna no vuelan: aparecen al final.
      const fuera: HTMLElement[] = [];
      tablero.current?.querySelectorAll<HTMLElement>(".list").forEach((lista) => {
        const limite = lista.scrollTop + lista.clientHeight;
        lista.querySelectorAll<HTMLElement>(".card").forEach((c) => {
          if (c.offsetTop + c.offsetHeight > limite + 2) {
            c.classList.add("off");
            fuera.push(c);
          }
        });
      });
      setEntrando(true);
      window.setTimeout(() => {
        setEntrando(false);
        fuera.forEach((c) => {
          c.classList.remove("off");
          c.classList.add("late");
        });
        window.setTimeout(() => fuera.forEach((c) => c.classList.remove("late")), 500);
      }, 1300);
    }
    if (como === "enviados" && !nuevo) {
      window.setTimeout(() => setPanelEnviados({ abierto: true, persona: null, estado: "open", teToca: true }), quieto ? 0 : 700);
    }
  }

  // iPhone: al salir el teclado Safari desplaza la página, y al cerrarlo a veces no la regresa
  // (el encabezado quedaba cortado y ya no se podía subir). La página nunca se desplaza: cuando
  // ya no se está escribiendo, se regresa arriba a mano.
  useEffect(() => {
    let espera = 0;
    const regresar = () => {
      window.clearTimeout(espera);
      espera = window.setTimeout(() => {
        const a = document.activeElement;
        if (a instanceof HTMLElement && a.matches("input, textarea, [contenteditable='true']")) return;
        if (window.scrollY || window.scrollX) window.scrollTo(0, 0);
        if (document.body.scrollTop) document.body.scrollTop = 0;
      }, 80);
    };
    const vista = window.visualViewport;
    document.addEventListener("focusout", regresar);
    vista?.addEventListener("resize", regresar);
    return () => {
      window.clearTimeout(espera);
      document.removeEventListener("focusout", regresar);
      vista?.removeEventListener("resize", regresar);
    };
  }, []);

  // Concentración: solo la columna Hoy (CSS en html.focus). Esc sale si no hay nada abierto.
  useEffect(() => {
    const raiz = document.documentElement;
    raiz.classList.toggle("focus", concentrado);
    if (!concentrado) return;
    const alTeclear = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || arrastrando()) return;
      // Con la campana, el menú o una hoja abierta, Esc cierra eso primero.
      if (document.querySelector("dialog[open], .menu-wrap .menu, .campana-wrap .menu")) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      concentrar(false);
    };
    document.addEventListener("keydown", alTeclear);
    return () => {
      document.removeEventListener("keydown", alTeclear);
      raiz.classList.remove("focus");
    };
  }, [concentrado, concentrar, arrastrando]);

  // Lo que mandé, para el anillo: al cargar (en memoria) y con cada cambio en vivo.
  const enviadosDelServidor = useRef(enviadosIniciales !== undefined);
  useEffect(() => {
    if (enviadosDelServidor.current) {
      enviadosDelServidor.current = false;
      return;
    }
    void recargarEnviados();
  }, [recargarEnviados]);

  // Sin conexión: avisar antes de cerrar la página si algo no se ha guardado; al volver la red,
  // leer otra vez el tablero (lo que llegó en vivo mientras tanto se perdió).
  useEffect(() => {
    const alSalir = (e: BeforeUnloadEvent) => {
      if (porGuardar.current > 0 && !paginaVieja.current) e.preventDefault();
    };
    const alVolver = () => {
      if (modo === "base") window.setTimeout(() => alCambioEnVivo(new Set(["fichas"])), 1000);
    };
    window.addEventListener("beforeunload", alSalir);
    window.addEventListener("online", alVolver);
    return () => {
      window.removeEventListener("beforeunload", alSalir);
      window.removeEventListener("online", alVolver);
    };
  }, [modo, alCambioEnVivo]);

  // ── Versión nueva (decisión 116): cada publicación cambia las acciones de servidor ──
  // Si una llamada falla porque esta página quedó vieja, no se guardó: se dice y se recarga.
  useEffect(
    () =>
      alQuedarVieja(() => {
        if (paginaVieja.current) return;
        paginaVieja.current = true;
        clearTimeout(timerAviso.current);
        setAviso({ n: Date.now(), texto: "Se publicó una versión nueva de Mi día y tu último cambio no se guardó. Recargando…" });
        setAvisoVisible(true);
        window.setTimeout(() => window.location.reload(), 2500);
      }),
    [],
  );
  // Para que casi nunca pase: al volver a la pestaña y cada 5 minutos se pregunta la versión y, si
  // ya hay otra y no estás a la mitad de algo, la página se recarga antes de que cambies algo.
  const ocupado = useRef(false);
  useEffect(() => {
    ocupado.current = Boolean(hoja || compositor || ritual || hojaFiltros || panelEnviados.abierto || concentrado || pila.length);
  }, [hoja, compositor, ritual, hojaFiltros, panelEnviados.abierto, concentrado, pila.length]);

  // Ritmo (paquete 1, punto 14): a las 12:00 y a las 15:00 se dice cómo vas, una vez cada uno.
  // Con un diálogo abierto se espera a que cierre. Lo ya dicho se recuerda en este equipo.
  const hayDialogo = Boolean(hoja || compositor || ritual || hojaFiltros || panelEnviados.abierto || config || buscador || listaRepetidas);
  useEffect(() => {
    const p = planRef.current;
    if (!RITMO_ACTIVO || minutos === null || hayDialogo || !p || p.dia !== hoy || !p.empezado || p.cerrado) return;
    const avisados = cortesAvisados(yo, hoy);
    const corte = corteQueToca(minutos, avisados);
    if (!corte) return;
    recordarCortes(yo, hoy, [...avisados, corte.minuto]);
    const texto = avisoDeCorte(corte.nombre, contarDia(fichasRef.current, p, hoy), false, minutos);
    if (texto) mostrarAviso(texto);
  }, [minutos, hayDialogo, hoy, yo, plan, mostrarAviso]);
  useEffect(() => {
    if (modo !== "base" || VERSION_LOCAL === "local") return;
    let revisando = false;
    const revisar = async () => {
      if (revisando || paginaVieja.current || document.visibilityState !== "visible") return;
      revisando = true;
      const servidor = await versionDelServidor();
      revisando = false;
      const enCurso = ocupado.current || porGuardar.current > 0 || pendientes.current.size > 0 || arrastrando();
      if (debeRecargarPorVersion({ local: VERSION_LOCAL, servidor, ocupado: enCurso })) window.location.reload();
    };
    const alVolverALaPestana = () => void revisar();
    document.addEventListener("visibilitychange", alVolverALaPestana);
    window.addEventListener("focus", alVolverALaPestana);
    const cadaRato = window.setInterval(alVolverALaPestana, 5 * 60_000);
    return () => {
      document.removeEventListener("visibilitychange", alVolverALaPestana);
      window.removeEventListener("focus", alVolverALaPestana);
      clearInterval(cadaRato);
    };
  }, [modo, arrastrando]);

  // ── Vista expandida o compacta: se guarda por usuario ──
  function alternarVista() {
    ponerVista(vista === "full" ? "compact" : "full");
  }

  function ponerVista(nueva: Vista) {
    if (nueva === vista) return;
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
        await conReintento(() => repo.current!.vista(nueva));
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
    // En teléfono la columna se alinea a la izquierda, bajo el título (decisión 168); si no, al centro.
    const alInicio = getComputedStyle(t).scrollSnapType !== "none";
    t.scrollTo({ left: alInicio ? c.offsetLeft - (nuevo ? 18 : 16) : c.offsetLeft - (t.clientWidth - c.offsetWidth) / 2, behavior: movimientoReducido() ? "auto" : "smooth" });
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

  // Atajos (paquete 1, punto 13): N nuevo · F o ⌘K buscar · E cambia de vista. Solo si no estás
  // escribiendo, arrastrando ni hay una hoja abierta.
  const alternarVistaRef = useRef(alternarVista);
  useEffect(() => {
    alternarVistaRef.current = alternarVista;
  });
  // Esc sin nada abierto regresa al inicio (decisión 184). Se mira antes que nadie (captura):
  // si el mismo Esc va a cerrar una hoja, un menú o una lista, aquí todavía se ven abiertos.
  // En concentración, Esc sale de ella; a media arrastrada, la cancela.
  // La flecha del menú (.n-menos) y la de mis temas (.n-dobla) no cuentan: están desplegadas casi
  // siempre y no tapan nada.
  useEffect(() => {
    const alTeclear = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || enHomeRef.current || arrastrando()) return;
      if (document.documentElement.classList.contains("focus")) return;
      if (document.querySelector('dialog[open], .menu-wrap .menu, .campana-wrap .menu, [role="menu"], [role="listbox"], .app [aria-expanded="true"]:not(.n-menos, .n-dobla)')) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      e.preventDefault();
      if (chatsAbiertosRef.current) return setChatsAbiertos(false);
      enHomeRef.current = true;
      setEnHome(true);
    };
    document.addEventListener("keydown", alTeclear, true);
    return () => document.removeEventListener("keydown", alTeclear, true);
  }, [arrastrando]);
  useEffect(() => {
    const alTeclear = (e: globalThis.KeyboardEvent) => {
      // Con el home encima, el tablero no escucha atajos.
      if (enHomeRef.current) return;
      const k = (e.key || "").toLowerCase();
      const hayDialogo = () => document.querySelector("dialog[open]") !== null;
      if ((e.metaKey || e.ctrlKey) && k === "k" && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        if (!hayDialogo()) setBuscador("todo");
        return;
      }
      if (k !== "n" && k !== "f" && k !== "e") return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || arrastrando()) return;
      if (hayDialogo()) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      e.preventDefault();
      if (k === "f") setBuscador("todo");
      else if (k === "e") {
        // El diseño nuevo tiene una sola vista.
        if (!nuevo) alternarVistaRef.current();
      }
      else {
        setCompositor(null);
        const cima = pilaRef.current.at(-1);
        setHoja({ tipo: "crear", col: "todo", para: cima?.k === "chat" && cima.id !== yo && nombre(cima.id) ? cima.id : undefined });
      }
    };
    document.addEventListener("keydown", alTeclear);
    return () => document.removeEventListener("keydown", alTeclear);
  }, [arrastrando, nuevo, yo, nombre]);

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
  const reglaDe = (recId: string | null) => {
    const r = recId ? repeticiones.find((x) => x.id === recId) : undefined;
    return r ? soloRegla(r) : null;
  };
  const visibles = COLUMNAS.filter((c) => c.id !== "inbox" || fichas.some((f) => f.col === "inbox"));
  const cima = pila.at(-1);
  const idAbierta = nuevo ? (cima?.k === "ficha" ? cima.id : null) : hoja?.tipo === "editar" ? hoja.id : null;
  const fichaAbierta = idAbierta ? fichas.find((f) => f.id === idAbierta) ?? null : null;
  const valoresHoja: ValoresHoja | null =
    hoja?.tipo === "crear"
      ? { ...VALORES_VACIOS, col: hoja.col, ...valoresPorFiltro(filtros, hoy), ...(hoja.para ? { para: hoja.para } : {}), ...hoja.con }
      : fichaAbierta
        ? {
            title: fichaAbierta.title,
            notes: fichaAbierta.notes,
            col: fichaAbierta.col,
            dueOn: fichaAbierta.dueOn,
            tagId: fichaAbierta.tagId,
            estatus: "",
            avance: fichaAbierta.progress,
            para: "",
            vistoBueno: false,
            repetir: reglaDe(fichaAbierta.recId),
          }
        : null;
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
  // Los mensajes viven en Conversaciones, no en la campana (decisión 197).
  const { nuevos: avisosNuevos, leidos: avisosLeidos } = separarAvisos(sinMensajes(avisos));
  const campana = avisosEnConcentracion(avisosNuevos, concentrado);
  const anillo = anilloHoy(conteo);
  // «Empezar mi día» no se ofrece mientras se pule (decisión 183): el reloj queda solo.
  const pieDelDia = estadoDelPie(plan, hoy, conteo, minutos ?? 0);
  const pie: EstadoPie = pieDelDia.tipo === "empezar" && !conEmpezar ? { tipo: "reloj" } : pieDelDia;
  const planCerrado = Boolean(plan && plan.dia === hoy && plan.cerrado);
  const atras = RITMO_ACTIVO && minutos !== null && Boolean(ritmo(conteo, planCerrado, minutos)?.atras);
  const anilloEnviados = {
    resueltos: enviados.filter((e) => e.col === "done").length,
    total: enviados.length,
    novedades: avisosNuevos.filter((a) => destinoAviso(a).tipo === "enviados").length,
  };

  // ── El diseño nuevo: lo mismo, pintado de otra forma ──
  const fondoNuevo = fondoDe(nFondo);
  const sorpresa = useSorpresa(nuevo ? misFechas : null, hoy, primerNombre);
  const [abriendo, setAbriendo] = useState(false);
  const fin = useFinDeAno(nuevo ? (diaDelFin === undefined ? hoy : diaDelFin) : null, Boolean(misFechas?.nina), zona);
  const temaNuevo = temaDe(nTema);
  const animado = nAnima !== "0";
  const nochePlena = minutos !== null && cieloA(minutos).noche;
  const alCambiarHilos = () => {
    void recargarConversaciones();
    void recargarAvisos();
    void recargarEnviados();
    void recargarHilos();
  };
  const verPendienteDeHilo = (h: Hilo) => {
    if (!h.enviada) return abrirFicha(h.fichaId);
    const hecho = enviados.find((e) => e.id === h.fichaId)?.col === "done";
    setPanelEnviados({ abierto: true, persona: h.otro, estado: hecho ? "done" : "open", fila: h.fichaId });
  };
  const chats = (
    <Conversaciones
      hilos={hilos}
      yo={yo}
      nombre={nombre}
      zona={zona}
      hoy={hoy}
      repo={repoDelegar}
      version={versionVivo}
      alCambiar={alCambiarHilos}
      alDespachar={despacharHilo}
      alVerPendiente={verPendienteDeHilo}
      alError={errorDelegar}
    />
  );
  const hiloDeLaFicha = fichaAbierta?.sentBy ? (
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
  ) : undefined;
  const enviadosAhora = useMemo(() => (nuevo ? aplicarPendiente(enviados, pendienteEnviado, hoy, new Date().toISOString()) : enviados), [nuevo, enviados, pendienteEnviado, hoy]);
  const chatAhora = useMemo(
    () => enOrden(conPendiente([...(chat ?? []).filter((m) => !quitados.has(m.id)).map((m) => (m.archivo && locales.has(m.id) ? { ...m, archivo: { ...m.archivo, ...locales.get(m.id) } } : m)), ...enCamino], pendienteEnviado, enviados.find((e) => e.id === pendienteEnviado?.id), yo, new Date().toISOString())),
    [chat, quitados, enCamino, locales, pendienteEnviado, enviados, yo],
  );
  const robots = useRobots({ yo, iniciales: robotsIniciales, repo: nuevo ? repoDelegar.robots : undefined, nuevoId, avisar: mostrarAviso, recargarChat });
  const misGrupos = useGrupos({ yo, repo: nuevo ? repoDelegar.grupos : undefined, zona, nuevoId, avisar: mostrarAviso, recargarChat });
  // Lo silenciado no suma al número, salvo que ahí me etiqueten.
  const paraMi = (m: Movimiento) => {
    const g = misGrupos.grupo(m.otro);
    return g !== null && meEtiqueta(m, g, yo, nombre);
  };
  // Entré a un grupo, o le pasó algo: se vuelve a leer quién está y cómo se llama.
  const ultimoHecho = useMemo(() => (chat ?? []).filter((m) => m.tipo === "grupo").reduce((u, m) => (m.at > u ? m.at : u), ""), [chat]);
  const refrescarGrupos = misGrupos.refrescar;
  const refrescarRobots = robots.refrescar;
  useEffect(() => {
    if (!ultimoHecho) return;
    refrescarGrupos();
    refrescarRobots();
  }, [ultimoHecho, refrescarGrupos, refrescarRobots]);
  const sinLeer = chatAhora.filter((m) => m.sinLeer && (!misGrupos.lado.callados.includes(m.otro) || paraMi(m)));
  /** En la tarjeta, el punto es «tiene un mensaje que no he leído». */
  const conversacionesNuevas = useMemo(() => {
    if (!chat) return conversaciones;
    const n = new Map<string, number>();
    for (const m of chat) if (m.sinLeer && m.fichaId) n.set(m.fichaId, (n.get(m.fichaId) ?? 0) + 1);
    const salida: Record<string, Conversacion> = {};
    for (const id of new Set([...Object.keys(conversaciones), ...n.keys()])) salida[id] = { ...(conversaciones[id] ?? SIN_CONVERSACION), noLeidos: n.get(id) ?? 0 };
    return salida;
  }, [chat, conversaciones]);

  // Lo que está abierto se da por leído, si la pestaña está a la vista.
  const kAbierta = cima?.k;
  const idCima = cima?.id;
  const grupoAbierto = kAbierta === "chat" && idCima !== undefined && misGrupos.grupo(idCima) !== null;
  useEffect(() => {
    if (!nuevo || !chat || !idCima || !(kAbierta === "chat" || kAbierta === "ficha" || kAbierta === "enviada")) return;
    const leer = () => {
      if (document.visibilityState !== "visible") return;
      const suyos = chat.filter((m) => m.sinLeer && (kAbierta === "chat" ? m.otro : m.fichaId) === idCima);
      if (!suyos.length) return;
      const ids = new Set(suyos.map((m) => m.id));
      setChat((l) => l && l.map((m) => (ids.has(m.id) ? { ...m, sinLeer: false } : m)));
      const g = grupoAbierto ? repoDelegar.grupos : undefined;
      (g ? g.leido(idCima) : repoDelegar.leerChat(suyos[0].otro, kAbierta === "chat" ? null : idCima))
        .then(recargarConversaciones)
        .catch(() => undefined);
    };
    leer();
    document.addEventListener("visibilitychange", leer);
    return () => document.removeEventListener("visibilitychange", leer);
  }, [nuevo, chat, kAbierta, idCima, grupoAbierto, repoDelegar, recargarConversaciones]);
  // «Visto»: que la otra persona lea no llega en tiempo real; se pregunta mientras lo estoy viendo.
  const enPlatica = chatAhora.filter((m) => m.tipo === "mensaje" && (kAbierta === "chat" ? m.otro : m.fichaId) === idCima);
  const miUltimo = enPlatica.findLast((m) => m.autor === yo);
  const leyeron = grupoAbierto ? leidoPor(enPlatica, yo, vistos) : null;
  const sinVer = nuevo && Boolean(idCima) && idCima !== yo && (grupoAbierto ? miUltimo !== undefined && (leyeron?.id !== miUltimo.id || leyeron.faltan.length > 0) : enPlatica.at(-1)?.autor === yo && ultimoVisto(enPlatica, yo, vistos) !== enPlatica.at(-1)?.id);
  useEffect(() => {
    if (!sinVer) return;
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") repoDelegar.vistos().then(setVistos).catch(() => undefined);
    }, 12_000);
    return () => clearInterval(t);
  }, [sinVer, repoDelegar]);
  // Ver Equipo da por vistos sus avisos (docs/04).
  useEffect(() => {
    if (!nuevo || vistaNueva !== "equipo") return;
    repoDelegar
      .marcarVistos(enviados.map((e) => ({ id: e.id, col: e.col })))
      .then(recargarAvisos)
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al entrar
  }, [nuevo, vistaNueva]);

  // Lo que subí y ya nadie usa se borra de Storage un rato después de abrir, sin estorbar.
  useEffect(() => {
    if (!nuevo) return;
    const t = window.setTimeout(() => repoDelegar.limpiarArchivos().catch(() => undefined), 20_000);
    return () => clearTimeout(t);
  }, [nuevo, repoDelegar]);

  // El audio de cada nota se pide una vez.
  const audios = useRef(new Map<string, string>());
  const audioDe = async (id: string) => {
    const ya = audios.current.get(id);
    if (ya) return ya;
    const { mime, audio } = await repoDelegar.audioDeVoz(id);
    const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(audio), (c) => c.charCodeAt(0))], { type: mime }));
    audios.current.set(id, url);
    return url;
  };

  const subirListo = async (a: ArchivoListo, alAvanzar?: (de0a1: number) => void): Promise<ArchivoSubido> => {
    const [ruta, miniatura] = await Promise.all([
      repoDelegar.subir(a.blob, seAbre(a) ? a.mime : "application/octet-stream", alAvanzar),
      a.mini ? repoDelegar.subir(a.mini, a.mini.type).catch(() => null) : null,
    ]);
    return { ruta, miniatura, nombre: a.nombre, mime: a.mime, ancho: a.ancho, alto: a.alto };
  };
  const [ligas] = useState(() => new Map<string, Promise<LigaLista | null>>());
  const verLiga = useCallback(
    (url: string) => {
      const ya = ligas.get(url);
      if (ya) return ya;
      const p = repoDelegar
        .verLiga(url)
        .then((l) => (l ? prepararLiga(l) : null))
        .catch(() => {
          ligas.delete(url);
          return null;
        });
      ligas.set(url, p);
      return p;
    },
    [ligas, repoDelegar],
  );
  /** Sube al pegarse un archivo a una ficha recién creada: si ya la abrí, se vuelve a leer. */
  const [archivosNuevos, setArchivosNuevos] = useState(0);
  const archivosDe = useCallback(
    (id: string) => {
      void archivosNuevos;
      return repoDelegar.archivosDeFicha(id);
    },
    [repoDelegar, archivosNuevos],
  );
  const escribir = async (otro: string, m: MensajePorMandar): Promise<boolean> => {
    const id = `tmp-${nuevoId()}`;
    const original = m.respondeA ? chatAhora.find((x) => x.id === m.respondeA) : undefined;
    const fichaId = m.fichaId ?? original?.fichaId ?? null;
    const titulo = fichaId ? (fichas.find((f) => f.id === fichaId)?.title ?? enviados.find((e) => e.id === fichaId)?.title ?? original?.titulo ?? "") : "";
    const a = m.archivo;
    const local = a ? { url: URL.createObjectURL(a.blob), chica: a.mini ? URL.createObjectURL(a.mini) : null } : null;
    setEnCamino((l) => [
      ...l,
      { ...MOVIMIENTO_VACIO, id, tipo: "mensaje", otro, autor: yo, fichaId, titulo, texto: m.nota ? TEXTO_DE_VOZ : (otro === yo ? limpiarNota(m.texto ?? "") : m.texto) || (a ? textoDeArchivo(a) : ""), at: new Date().toISOString(), respondeA: m.respondeA ?? null, voz: m.nota?.segundos ?? null, ...(m.tema ? { tema: m.tema } : {}),
        ...(a && local ? { archivo: { id, nombre: a.nombre, mime: a.mime, bytes: a.blob.size, ancho: a.ancho, alto: a.alto, ...local, avance: 0 } } : {}) },
    ]);
    try {
      const [archivo, liga] = await Promise.all([
        a ? subirListo(a, (avance) => setEnCamino((l) => l.map((x) => (x.id === id && x.archivo ? { ...x, archivo: { ...x.archivo, avance } } : x)))) : undefined,
        m.liga?.then(async (l) => l && { url: l.url, titulo: l.titulo, descripcion: l.descripcion, miniatura: l.mini ? await repoDelegar.subir(l.mini, l.mini.type).catch(() => null) : null }),
      ]);
      await m.tras;
      const enGrupo = misGrupos.grupo(otro) ? repoDelegar.grupos : undefined;
      if (enGrupo) await misGrupos.listo();
      const mensaje: MensajeNuevo = { texto: m.texto, nota: m.nota, respondeA: m.respondeA, fichaId, tema: m.tema, ...(archivo ? { archivo } : {}), ...(liga ? { liga } : {}) };
      const llego = await (enGrupo ? enGrupo.escribir(otro, mensaje) : repoDelegar.escribirle(otro, mensaje));
      if (local) setLocales((l) => new Map(l).set(llego.id, local));
      void recargarChat(id);
      return true;
    } catch {
      setEnCamino((l) => l.filter((x) => x.id !== id));
      mostrarAviso(a ? `No se pudo mandar «${a.nombre}». Revisa tu conexión.` : "No se pudo mandar. Revisa tu conexión.");
      return false;
    }
  };
  const noSePudoCambiar = (m: Movimiento) => (puedoCambiar(m, yo, new Date().getTime()) ? "No se pudo guardar. Revisa tu conexión." : "Ya pasaron 15 minutos: ese mensaje se queda como está.");
  const guardarEnviada = (operacion: () => Promise<void>, falla = "No se pudo guardar. Revisa tu conexión.") => {
    cola.current = cola.current.then(async () => {
      try {
        await conReintento(operacion);
      } catch {
        mostrarAviso(falla);
      }
      void recargarEnviados();
    });
  };

  const [gente, setGente] = useState<Record<string, DatosDePersona>>({});
  const refrescarGente = useCallback(() => void repoDelegar.gente().then(setGente, () => undefined), [repoDelegar]);
  useEffect(() => {
    if (!nuevo) return;
    refrescarGente();
    // Fotos y estados pudieron cambiar mientras no se veía.
    const alVolver = () => document.visibilityState === "visible" && refrescarGente();
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
  }, [nuevo, refrescarGente]);
  const archivosDeFichas = useCallback((ids: string[]) => repoDelegar.archivosDeFichas(ids), [repoDelegar]);
  const { aqui, otros: enMiDia } = useQuienEsta(nuevo, repoDelegar.quienEsta);
  const ocupadoDe = useCallback(
    (id: string) => {
      void minutos;
      const o = misGrupos.ocupados[id];
      return o && Date.parse(o.hasta) > Date.now() ? dichoOcupado(o, zona) : "";
    },
    [misGrupos.ocupados, zona, minutos],
  );
  const caras = useMemo(() => {
    const tonos = tonosDe(personas.map((p) => p.id));
    return new Map(personas.map((p) => [p.name, { tono: tonos.get(p.id)!, foto: p.id === yo ? undefined : (gente[p.id]?.foto ?? undefined), aqui: p.id === yo ? aqui : enMiDia.includes(p.id), ocupado: p.id === yo ? undefined : ocupadoDe(p.id) || undefined, estado: (p.id === yo ? perfil.status : gente[p.id]?.estado) || undefined }]));
  }, [personas, gente, yo, aqui, enMiDia, ocupadoDe, perfil.status]);

  const cerrarPanel = () => {
    if (idAbierta) enfocar.current = idAbierta;
    ponerPila([]);
  };
  const alAtras = () => {
    controlPanel.current?.antes();
    ponerPila(pilaRef.current.slice(0, -1));
  };
  const cambiarVista = (v: VistaNueva) => {
    if (window.innerWidth <= 700) setChatsAbiertos(false);
    if (v === vistaNueva) return;
    ponerPila([]);
    setFiltroEquipo("");
    setVistazo(null);
    setVistaNueva(v);
  };
  const irAFicha = (id: string, encima = false, mas: Partial<Pagina> = {}) => {
    if (fichas.some((f) => f.id === id)) abrirFicha(id, encima, mas);
    else if (enviados.some((e) => e.id === id)) ir({ k: "enviada", id, ...mas }, encima);
    else if (archivo.some((f) => f.id === id)) ir({ k: "guardada", id }, encima);
    else mostrarAviso(TEXTO_YA_NO_ESTA);
  };
  // ── Notificaciones del sistema (docs/02, sección 42) ──
  /** Lo que tocaron en una notificación y todavía no llega al tablero. */
  const [porAbrir, setPorAbrir] = useState<string | null>(null);
  const estaAqui = (id: string) => fichas.some((f) => f.id === id) || enviados.some((e) => e.id === id) || archivo.some((f) => f.id === id);
  const notificaciones = useNotificaciones({
    llave: nuevo ? llaveNotificaciones : null,
    recibir: repoDelegar.recibirNotificaciones,
    olvidar: repoDelegar.olvidarEquipo,
    viendo: (d) => {
      const p = enHomeRef.current ? undefined : pilaRef.current.at(-1);
      return p !== undefined && p.id === d.id && (d.tipo === "chat" ? p.k === "chat" : p.k === "ficha" || p.k === "enviada");
    },
    abrir: (d) => {
      if (enHomeRef.current) entrarAlTablero("tablero");
      const p = pilaRef.current.at(-1);
      if (d.tipo === "chat") {
        // Un grupo puede tardar un momento en llegar: su página se abre sola cuando está.
        if ((personas.some((x) => x.id === d.id) || misGrupos.hay) && !(p?.k === "chat" && p.id === d.id)) ir({ k: "chat", id: d.id });
      } else if (p?.id !== d.id) setPorAbrir(d.id);
    },
    alFallar: () => mostrarAviso("No se pudo. Inténtalo de nuevo."),
    leerHorario: repoDelegar.miHorario,
    guardarHorario: repoDelegar.ponerHorario,
  });
  // El mismo número que enseñan Chats y Avisos, en el icono de la app. Mientras no llega el chat, no se toca.
  useNumerito(nuevo && chat ? sinLeer.length + avisosNuevos.length : null);
  const irAPorAbrir = useRef<(id: string) => void>(() => undefined);
  useEffect(() => {
    irAPorAbrir.current = (id) => {
      setPorAbrir(null);
      irAFicha(id);
    };
  });
  const yaLlego = porAbrir !== null && estaAqui(porAbrir);
  useEffect(() => {
    if (!porAbrir) return;
    // Recién enviada, puede tardar un momento en llegar; si no llega, lo dice.
    const t = window.setTimeout(() => irAPorAbrir.current(porAbrir), yaLlego ? 0 : 6000);
    return () => clearTimeout(t);
  }, [porAbrir, yaLlego]);
  const marcaAbierta = !enHome && cima && (cima.k === "chat" ? `chat:${cima.id}` : cima.k === "ficha" || cima.k === "enviada" ? `ficha:${cima.id}` : null);
  useEffect(() => {
    if (marcaAbierta) recogerNotificaciones(marcaAbierta);
  }, [marcaAbierta]);

  // ── Tu chat (docs/02, sección 53) ──
  const eliminarNotas = (ids: readonly string[]) => {
    const clave = ids.join();
    const poner = (fuera: boolean) =>
      setQuitados((antes) => {
        const s = new Set(antes);
        for (const id of ids) if (fuera) s.add(id);
        else s.delete(id);
        return s;
      });
    const conArchivo = chatAhora.some((m) => ids.includes(m.id) && (m.archivo || m.liga));
    mostrarAviso(ids.length === 1 ? "Mensaje eliminado" : `${ids.length} mensajes eliminados`, {
      etiqueta: "Deshacer",
      alHacer: () => {
        if (borrado.current?.id === clave) {
          clearTimeout(borrado.current.timer);
          borrado.current = null;
        }
        poner(false);
      },
    });
    poner(true);
    borrado.current = {
      id: clave,
      timer: window.setTimeout(confirmarBorrado, DURACION_AVISO),
      hacer: () => {
        repoDelegar.eliminarNotas([...ids]).then(
          () => {
            void recargarChat();
            if (conArchivo) repoDelegar.limpiarArchivos().catch(() => undefined);
          },
          () => {
            poner(false);
            mostrarAviso("No se pudo eliminar. Revisa tu conexión.");
          },
        );
      },
    };
  };
  const notasAPendiente = (ids: readonly string[]) => {
    const suyas = chatAhora.filter((m) => ids.includes(m.id));
    const id = nuevoId();
    const r = crear(fichasRef.current, { id, col: "todo", ...pendienteDeNotas(suyas) }, reloj());
    if (!r) return;
    const poner = (pendiente: string | null) => setChat((l) => l && l.map((m) => (ids.includes(m.id) ? { ...m, pendiente } : m)));
    prepararFlip(280, true);
    pulso.current = id;
    ponerFichas(r.fichas);
    poner(id);
    guardar([id], () => repo.current!.crear(r.despues[0]));
    const g = guardandoNotas.current;
    g.v += 1;
    // Cuando la ficha ya existe: las fotos y archivos van con ella.
    g.fila = Promise.all([g.fila, cola.current])
      .then(() => (fichasRef.current.some((f) => f.id === id) ? repoDelegar.notasAPendiente([...ids], id) : undefined))
      .then(() => setArchivosNuevos((n) => n + 1))
      .catch(() => {
        mostrarAviso("El pendiente quedó, pero no se pudieron adjuntar sus archivos.");
        void recargarChat();
      });
    const voces = suyas.filter((m) => m.voz !== null);
    if (voces.length)
      void Promise.all(
        voces.map(async (m): Promise<ArchivoListo> => {
          const { mime, audio } = await repoDelegar.audioDeVoz(m.id);
          return { blob: new Blob([Uint8Array.from(atob(audio), (c) => c.charCodeAt(0))], { type: mime }), mini: null, nombre: `Nota de voz.${{ "audio/mp4": "m4a", "audio/ogg": "ogg" }[mime] ?? "webm"}`, mime, ancho: null, alto: null };
        }),
      ).then(
        (archivos) => adjuntarNueva(id, archivos),
        () => mostrarAviso("El pendiente quedó, pero no se pudo adjuntar la nota de voz."),
      );
    mostrarAviso(
      "Quedó en Por hacer",
      {
        etiqueta: "Deshacer",
        alHacer: () => {
          poner(null);
          deshacerUltima(r);
        },
      },
      () => abrirFicha(id, true),
    );
  };
  const tuyo = useTuChat({
    yo,
    repo: repoDelegar,
    chat: chatAhora,
    temas,
    setChat,
    setTemas,
    enFila: (operacion) => {
      const g = guardandoNotas.current;
      g.v += 1;
      g.fila = g.fila.then(operacion).catch(() => {
        mostrarAviso("No se pudo guardar. Revisa tu conexión.");
        void recargarChat();
      });
    },
    nuevoId,
    avisar: mostrarAviso,
    eliminar: eliminarNotas,
    hacerPendiente: notasAPendiente,
  });

  const mirando: Vistazo = vistazo ?? { z: "semana", dia: hoy };
  const diasVistos = mirando.z === "mes" ? mesDe(mirando.dia) : semanaDe(mirando.dia);
  const cal = useCalendario(nuevo, repoDelegar, mostrarAviso, hoy, diasVistos[0], diasVistos.at(-1)!);
  // Mi propio punto también se pone rojo: en una junta o en el rato que aparté.
  // Solo cuenta mi calendario principal: en los demás puede haber juntas de otras personas.
  const ratos = useMemo(() => {
    const mios = new Set(cal.conexion?.calendarios.filter((c) => c.principal).map((c) => c.id));
    return ratosOcupados(cal.juntas.filter((e) => mios.has(e.cal ?? "")), cal.bloques, hoy);
  }, [cal.conexion, cal.juntas, cal.bloques, hoy]);
  const mio = misGrupos.hay && minutos !== null ? ocupadoAhora(ratos, minutos) : null;
  // Mi equipo ve de qué hora a qué hora, nada más. Hasta que se sabe qué hay, no se manda.
  const ratosPorMandar = nuevo && cal.seSabe(hoy) ? JSON.stringify(ratos) : null;
  const grupoRepo = repoDelegar.grupos;
  useEffect(() => {
    if (!grupoRepo || ratosPorMandar === null) return;
    grupoRepo.ponerOcupado(hoy, JSON.parse(ratosPorMandar)).catch(() => undefined);
  }, [grupoRepo, ratosPorMandar, hoy]);
  const calmaHasta = misGrupos.hay && minutos !== null && enCalma(misGrupos.lado, Date.now()) ? misGrupos.lado.calmaHasta : null;
  // La junta dice más que el no molestar, y ese más que un rato apartado.
  const mioDice =
    mio?.que === "junta" || (mio && !calmaHasta)
      ? `${COMO_ESTA[mio.que]} hasta ${articulo(horaDelDia(mio.hasta))}`
      : calmaHasta
        ? `${COMO_ESTA.calma} ${dichoHasta(calmaHasta, zona, hoy).toLowerCase()}`
        : "";
  const carasConmigo = useMemo(() => {
    if (!mioDice) return caras;
    const n = nombre(yo);
    return new Map(caras).set(n, { ...caras.get(n)!, ocupado: mioDice });
  }, [caras, mioDice, nombre, yo]);
  const conRobots = useMemo(() => {
    const m = new Map<string, DeCara>(carasConmigo);
    for (const r of robots.robots) m.set(nombreEntero(r), { tono: 0, robot: r.pinta });
    return m;
  }, [carasConmigo, robots.robots]);
  const nombreDe = (id: string) => {
    const r = robots.robot(id);
    return r ? nombreEntero(r) : nombre(id) || (misGrupos.grupo(id)?.nombre ?? "");
  };
  // De regreso de Google (docs/02, sección 54): se abre el calendario y se dice cómo salió.
  const alRegresarDeGoogle = useRef<(como: string) => void>(() => undefined);
  useEffect(() => {
    alRegresarDeGoogle.current = (como) => {
      if (enHomeRef.current) entrarAlTablero("tablero");
      cambiarVista("calendario");
      mostrarAviso(como === "listo" ? "Calendario conectado" : como === "falta" ? "Faltó marcar los permisos. Inténtalo de nuevo." : "No se conectó el calendario");
    };
  });
  useEffect(() => {
    const url = new URL(window.location.href);
    const como = url.searchParams.get("calendario");
    if (!nuevo || !como) return;
    const t = window.setTimeout(() => {
      url.searchParams.delete("calendario");
      window.history.replaceState(window.history.state, "", url);
      alRegresarDeGoogle.current(como);
    });
    return () => clearTimeout(t);
  }, [nuevo]);

  const apariencia: Apariencia = {
    fondo: fondoNuevo.id,
    tema: temaNuevo,
    ver: cuantoSeVe(nVer),
    anima: animado,
    alFondo: ponerNFondo,
    alTema: () => ponerNTema(temaNuevo === "claro" ? "oscuro" : "claro"),
    alVer: (v) => ponerNVer(String(v)),
    alAnima: () => ponerNAnima(animado ? "0" : "1"),
  };
  const mundo: Mundo = {
    yo,
    ahora: minutos ?? 0,
    cal,
    miFoto: perfil.photo,
    tuyo,
    globos: vestirGlobos(perfil.bubbles, temaNuevo),
    zona,
    hoy,
    minutos,
    personas: destinatarios,
    nombre: nombreDe,
    corto: (id) => misGrupos.grupo(id)?.nombre ?? primerNombreDe(id),
    grupos: misGrupos,
    robots,
    configurarRobot: (robot) => setConfig({ seccion: "robots", robot }),
    miMonito: perfil.monito,
    ocupado: (id) => (id === yo ? (carasConmigo.get(nombre(yo))?.ocupado ?? "") : ocupadoDe(id)),
    hacerPendiente: (l) => {
      // Quien lo escribió ya sale puesto. Si ya no está en el equipo, queda para mí.
      const fichas = pendientesDeChat(l, yo, (id) => nombreDe(id).split(" ")[0]).map((x) => (destinatarios.some((p) => p.id === x.para) ? x : { ...x, para: "" }));
      abrirDeFila({ fichas, i: 0 });
    },
    salirDelGrupo: (g) => {
      ponerPila([]);
      mostrarAviso(`Saliste de ${g.nombre}`, {
        etiqueta: "Deshacer",
        alHacer: () => {
          if (borrado.current?.id === g.id) {
            clearTimeout(borrado.current.timer);
            borrado.current = null;
          }
          misGrupos.regresar(g);
        },
      });
      misGrupos.quitar(g);
      borrado.current = { id: g.id, timer: window.setTimeout(confirmarBorrado, DURACION_AVISO), hacer: () => misGrupos.confirmarSalida(g) };
    },
    etiquetas,
    porId,
    chat: chatAhora,
    vistos,
    copias,
    copiar: (id, quien, si) => {
      const poner = (x: boolean) => setCopias((c) => ({ ...c, [id]: x ? [...(c[id] ?? []), quien] : (c[id] ?? []).filter((y) => y !== quien) }));
      poner(si);
      repoDelegar.copiar(id, quien, si).then(
        () => recargarChat(),
        () => {
          poner(!si);
          mostrarAviso("No se pudo guardar. Revisa tu conexión.");
        },
      );
    },
    verDia: (dia) => {
      if (window.innerWidth <= 700) setChatsAbiertos(false);
      ponerPila([]);
      setFiltroEquipo("");
      setVistaNueva("calendario");
      setVistazo({ z: vistazo?.z ?? "semana", dia });
    },
    enviados: enviadosAhora,
    fichas,
    archivo,
    recien,
    porRevisar: new Set(enviadosAhora.filter(esperaVistoBueno).map((e) => e.id)),
    pila,
    ir,
    volverA: (p) => {
      const abajo = pilaRef.current.at(-2);
      if (abajo?.k === p.k && abajo.id === p.id) alAtras();
      else ir(p, true);
    },
    enEsta: (c) => {
      const p = pilaRef.current.at(-1);
      if (p) ponerPila([...pilaRef.current.slice(0, -1), { ...p, ...c }]);
    },
    irAMensaje: (m, encima) => {
      const salto = { mensaje: m.id, n: (cima?.n ?? 0) + 1 };
      const enSuFicha = m.fichaId && (fichas.some((f) => f.id === m.fichaId) || enviados.some((e) => e.id === m.fichaId && !e.pedida));
      if (enSuFicha) irAFicha(m.fichaId!, encima, salto);
      else ir({ k: "chat", id: m.otro, ...salto }, encima);
    },
    irAFicha,
    aprobar: (e) => {
      setRecien(e.id);
      window.setTimeout(() => setRecien((x) => (x === e.id ? null : x)), 1500);
      darVistoBueno(e);
    },
    regresar: regresarEnviada,
    editar: (e: Enviado, c: CambiosEnviada) => {
      setEnviados((l) => l.map((x) => (x.id === e.id ? { ...x, ...c } : x)));
      guardarEnviada(() => repoDelegar.editarEnviada(e.id, c));
    },
    urge: (e) => {
      if (!puedoDarToque(e, hoy)) return mostrarAviso(URGE.yaHoy);
      setEnviados((l) => l.map((x) => (x.id === e.id ? { ...x, toqueDia: hoy } : x)));
      mostrarAviso(`${primerNombreDe(e.para)} ya sabe que urge`);
      guardarEnviada(() => repoDelegar.toque(e.id), URGE.falla);
    },
    retirar: (e) => {
      void retirarEnviada(e.id).then((si) => si && ponerPila([]));
    },
    eliminar: (e) => {
      ponerPila([]);
      eliminarEnviada(e);
    },
    pedir: (para) => setHoja({ tipo: "crear", col: "todo", para }),
    crearEtiqueta,
    escribir,
    verLiga,
    archivosDe,
    adjuntar: async (id, a, alAvanzar) => repoDelegar.adjuntar(id, await subirListo(a, alAvanzar)),
    quitarArchivo: (id) => repoDelegar.quitarArchivo(id),
    archivosDeFichas,
    gente,
    refrescarGente,
    estaAqui: (id) => enMiDia.includes(id),
    ultimaVez: (id) => repoDelegar.ultimaVez(id),
    reaccionar: (m, r) => {
      const poner = (v: Reaccion | null) => setChat((l) => l && l.map((x) => (x.id === m.id ? conReaccion(x, yo, v) : x)));
      const antes = m.reacciones?.[yo];
      poner(r);
      repoDelegar.reaccionar(m.id, r).catch(() => {
        poner(esReaccion(antes) ? antes : null);
        mostrarAviso("No se pudo guardar. Revisa tu conexión.");
      });
    },
    destacar: (m) => {
      const si = !m.destacado;
      const poner = (v: boolean) => setChat((l) => l && l.map((x) => (x.id === m.id ? { ...x, destacado: v } : x)));
      poner(si);
      repoDelegar.destacar(m.id, si).catch(() => {
        poner(!si);
        mostrarAviso("No se pudo guardar. Revisa tu conexión.");
      });
    },
    corregir: (m, texto) => {
      if (texto === m.texto) return;
      const poner = (c: Partial<Movimiento>) => setChat((l) => l && l.map((x) => (x.id === m.id ? { ...x, ...c } : x)));
      if (m.otro === yo) {
        // En la fila de mi chat: lo que se palomea mientras tanto no lo pisa.
        tuyo.corregir(m, texto);
        return;
      }
      poner({ texto, editado: true });
      repoDelegar.editarMensaje(m.id, texto).then(
        () => recargarChat(),
        () => {
          poner({ texto: m.texto, editado: m.editado });
          mostrarAviso(noSePudoCambiar(m));
        },
      );
    },
    borrarMensaje: (m) => {
      const poner = (fuera: boolean) =>
        setQuitados((antes) => {
          const s = new Set(antes);
          if (fuera) s.add(m.id);
          else s.delete(m.id);
          return s;
        });
      mostrarAviso("Mensaje eliminado", {
        etiqueta: "Deshacer",
        alHacer: () => {
          if (borrado.current?.id === m.id) {
            clearTimeout(borrado.current.timer);
            borrado.current = null;
          }
          poner(false);
        },
      });
      poner(true);
      borrado.current = {
        id: m.id,
        timer: window.setTimeout(confirmarBorrado, DURACION_AVISO),
        hacer: () => {
          repoDelegar.eliminarMensaje(m.id).then(
            () => {
              void recargarChat();
              void recargarConversaciones();
              // Su archivo ya no lo usa nadie.
              if (m.archivo || m.liga) repoDelegar.limpiarArchivos().catch(() => undefined);
            },
            () => {
              poner(false);
              mostrarAviso(noSePudoCambiar(m));
            },
          );
        },
      };
    },
    sacarDelArchivo: (f) => {
      if (cima?.k === "guardada") {
        if (pila.length > 1) alAtras();
        else ponerPila([]);
      }
      regresarDelArchivo(f);
    },
    audioDe,
    alError: errorDelegar,
  };
  const entrarNuevo = (a: DestinoInicio) => {
    if (a === "equipo") {
      cambiarVista("equipo");
      setFiltroEquipo("revisar");
    }
    if (a === "chats") setChatsAbiertos(true);
    entrarAlTablero("tablero");
  };
  const paginaDe = (p: Pagina | undefined): { nombre: string; desde: string; que: ReactNode } | null => {
    if (!p) return null;
    if (p.k === "chat" && p.id === yo) return { nombre: "Tu chat", desde: "Tu chat", que: <TuChat /> };
    if (p.k === "tema") {
      const t = temas.find((x) => x.id === p.id);
      return t ? { nombre: `Tema ${t.nombre}`, desde: t.nombre, que: <TuChat tema={t} /> } : null;
    }
    if (p.k === "nuevo-grupo") return { nombre: "Nuevo grupo", desde: "Nuevo grupo", que: <PanelElegir /> };
    const g = misGrupos.grupo(p.id);
    if (g) {
      const que = { chat: <PanelChat otro={p.id} />, grupo: <PanelGrupo g={g} />, agregar: <PanelElegir g={g} /> }[p.k as string];
      if (que) return { nombre: g.nombre, desde: g.nombre, que };
    }
    if (p.k === "grupo" || p.k === "agregar" || (p.k === "chat" && !nombre(p.id))) return null;
    if (p.k === "chat") return { nombre: `Chat con ${nombre(p.id)}`, desde: primerNombreDe(p.id), que: <PanelChat otro={p.id} /> };
    if (p.k === "lista") return { nombre: `Pendientes con ${primerNombreDe(p.id)}`, desde: "Pendientes", que: <PanelPendientes otro={p.id} /> };
    if (p.k === "destacados") return { nombre: "Destacados", desde: "Destacados", que: <PanelDestacados otro={p.id} /> };
    if (p.k === "persona") return { nombre: `Perfil de ${nombre(p.id)}`, desde: primerNombreDe(p.id), que: <PanelPersona otro={p.id} /> };
    if (p.k === "archivos") return { nombre: "Fotos y archivos", desde: "Fotos y archivos", que: <PanelArchivos otro={p.id} /> };
    if (p.k === "junta") {
      const e = cal.juntas.find((x) => x.id === p.id);
      return e ? { nombre: queEs(e), desde: queEs(e), que: <PanelJunta e={e} /> } : null;
    }
    if (p.k === "copia") {
      const m = chatAhora.find((x) => x.id === p.id);
      return m?.copia ? { nombre: "Pendiente", desde: "Pendiente", que: <PanelCopia c={m.copia} de={m.autor} /> } : null;
    }
    if (p.k === "archivo") return { nombre: "Archivo", desde: "Archivo", que: <PanelArchivo /> };
    if (p.k === "guardada") {
      const f = archivo.find((x) => x.id === p.id);
      return f ? { nombre: "Pendiente", desde: "Pendiente", que: <PanelGuardada f={f} /> } : null;
    }
    if (p.k === "enviada") {
      const e = enviadosAhora.find((x) => x.id === p.id);
      return e ? { nombre: "Pendiente", desde: "Pendiente", que: <PanelEnviada e={e} falta={Boolean(p.falta)} /> } : null;
    }
    if (p.k === "avisos")
      return {
        nombre: "Avisos",
        desde: "Avisos",
        que: (
          <PanelAvisos
            nuevos={avisosNuevos}
            leidos={avisosLeidos}
            nombre={nombre}
            cuando={(at) => momento(at, zona, hoy)}
            alElegir={(a) => elegirAviso(a, true)}
            alMarcarTodo={marcarTodoVisto}
          />
        ),
      };
    if (!fichaAbierta || !valoresHoja) return null;
    const f = fichaAbierta;
    return {
      nombre: "Pendiente",
      desde: "Pendiente",
      que: (
        <PanelFicha
          ficha={f}
          etiquetas={etiquetas}
          personas={destinatarios}
          remitente={f.sentBy ? nombre(f.sentBy) : ""}
          aprueba={f.sentBy ? nombre(f.sentBy) : f.okBy ? nombre(f.okBy) : ""}
          repetir={valoresHoja.repetir}
          zona={zona}
          hoy={hoy}
          minutos={minutos}
          cargarHistorial={cargarHistorial}
          alCambiar={(cambios) => {
            if (cambios.para) ponerPila([]);
            guardarFicha(f.id, { ...valoresHoja, ...cambios }, true);
          }}
          alMover={(col) => moverFicha(f.id, col, primeraDe(fichasRef.current, col, f.id))}
          alHacer={() => alHacer(f.id)}
          alCrearEtiqueta={crearEtiqueta}
          alArchivar={
            f.col === "done" && !enEspera(f)
              ? () => {
                  ponerPila([]);
                  archivarUna(f);
                }
              : undefined
          }
          alEliminar={() => {
            ponerPila([]);
            cerrarHoja({ tipo: "editar", id: f.id }, { tipo: "eliminar" });
          }}
        />
      ),
    };
  };
  const pagina = nuevo ? paginaDe(cima) : null;
  const panelNuevo =
    pagina && cima ? (
      <Panel
        key="panel"
        nombre={pagina.nombre}
        clave={`${cima.k}-${cima.id}`}
        de={cima}
        nivel={pila.length}
        desde={paginaDe(pila.at(-2))?.desde ?? ""}
        controlRef={controlPanel}
        alCerrar={cerrarPanel}
        alAtras={alAtras}
      >
        {pagina.que}
      </Panel>
    ) : null;

  return (
    <Palabras.Provider value={nuevo ? URGE : TOQUE}>
      {nuevo ? (
        <DarCaras value={conRobots}>
        <DarMundo value={mundo}>
          <Escena fondo={fondoNuevo.id} tema={temaNuevo} ver={cuantoSeVe(nVer)} noche={nochePlena} />
          <Mesa
            // Recibidos solo sale si hay algo (docs/02 §36).
            columnas={columnasVistas.filter(({ c, lista }) => c.id !== "inbox" || lista.length)}
            tablero={tablero}
            arrastre={arrastre}
            etiquetas={etiquetas}
            porId={porId}
            nombre={nombre}
            conversaciones={conversacionesNuevas}
            hoy={hoy}
            filtros={filtros}
            abierta={idAbierta}
            yo={{ nombre: nombre(yo), foto: perfil.photo, estado: perfil.status }}
            apariencia={apariencia}
            noche={nochePlena}
            porRevisar={mundo.porRevisar.size}
            avisos={{ n: avisosNuevos.length, urge: avisosNuevos.some((a) => a.tipo === "nudge") }}
            archivadas={archivo.length}
            enCeros={hoyEnCeros(fichas, hoy)}
            visita={sorpresa.paso === "llega" ? <Visita e={sorpresa} alAbrir={() => setAbriendo(true)} /> : null}
            recuerdo={<Recuerdo e={sorpresa} alAbrir={() => setAbriendo(true)} />}
            fin={sorpresa.paso === "llega" ? null : <MonitosFin e={fin} />}
            finInvita={!fin.visto}
            oculta={enHome}
            vista={vistaNueva}
            calendario={<Calendario v={mirando} alCambiar={setVistazo} />}
            tituloCalendario={tituloDelCalendario(mirando.z, mirando.dia, hoy)}
            mando={<MandoCalendario v={mirando} alCambiar={setVistazo} />}
            viene={<LoQueViene alAbrir={() => cambiarVista("calendario")} />}
            equipo={<Equipo etiqueta={etiquetaFiltrada(filtros)} filtro={filtroEquipo} traer={traer} />}
            filtroEquipo={filtroEquipo}
            alFiltroEquipo={setFiltroEquipo}
            chats={<ListaChats abierta={chatsAbiertos} alCerrar={() => setChatsAbiertos(false)} />}
            chatsAbiertos={chatsAbiertos}
            sinLeer={sinLeer.length}
            panel={panelNuevo}
            alPresionar={alPresionar}
            alAbrir={alAbrir}
            alPalomear={alPalomear}
            alHacer={alHacer}
            alTecla={alTecla}
            alFiltrar={(id) => cambiarFiltros(filtroPorEtiqueta(id, filtros))}
            atrasadas={fichas.filter((f) => coincideFecha(f, "late", contexto)).length}
            alAtrasadas={(si) => cambiarFiltros(filtroAtrasados(si, filtros))}
            alCrear={() =>
              setHoja({ tipo: "crear", col: colActual === "doing" && window.innerWidth <= 700 && vistaNueva === "dia" ? "doing" : "todo", para: cima?.k === "chat" && cima.id !== yo && nombre(cima.id) ? cima.id : undefined })
            }
            alInicio={() => {
              ponerPila([]);
              setChatsAbiertos(false);
              enHomeRef.current = true;
              setEnHome(true);
            }}
            alVista={cambiarVista}
            alChats={() => setChatsAbiertos(!chatsAbiertos)}
            alBuscar={() => setBuscador("todo")}
            alAvisos={() => ir({ k: "avisos", id: "" })}
            alArchivar={archivarHecho}
            alArchivo={() => ir({ k: "archivo", id: "" })}
            alConfigurar={(seccion) => setConfig({ seccion })}
            alTocarFuera={() => controlPanel.current?.cerrar()}
          />
          {enHome ? (
            <Inicio
              fecha={fechaDeBienvenida(fechaLarga(hoy))}
              titulo={minutos === null ? "" : tituloDeBienvenida(saludo(zona, new Date()), primerNombre, yaEntroHoy)}
              cuentas={{
                hoy: fichas.filter((f) => f.col === "doing").length,
                revisar: mundo.porRevisar.size,
                mensajes: sinLeer.length,
              }}
              fondo={fondoNuevo.id}
              anima={animado}
              fin={<MonitosFin e={fin} enInicio />}
              alEntrar={entrarNuevo}
            />
          ) : null}
          {abriendo ? (
            <Fiesta
              e={sorpresa}
              foto={estiloFoto(fondoNuevo, nochePlena)}
              alCerrar={() => {
                setAbriendo(false);
                sorpresa.poner("queda");
              }}
            />
          ) : null}
          {fin.abierto ? (
            <FinDeAno
              e={fin}
              alCerrar={() => {
                fin.cerrar();
                if (enHome) entrarNuevo("tablero");
              }}
            />
          ) : null}
          {hoja?.tipo === "crear" && valoresHoja ? (
            <Crear
              key={hoja.fila?.i ?? 0}
              inicial={valoresHoja}
              fila={hoja.fila ? { va: hoja.fila.i + 1, son: hoja.fila.fichas.length } : undefined}
              etiquetas={etiquetas}
              personas={destinatarios}
              hoy={hoy}
              alCrearEtiqueta={crearEtiqueta}
              alGuardar={(valores, archivos) => {
                cerrarHoja(hoja, { tipo: "guardar", valores }, archivos);
                if (hoja.fila) abrirDeFila({ ...hoja.fila, i: hoja.fila.i + 1 });
              }}
              alSaltar={() => hoja.fila && abrirDeFila({ ...hoja.fila, i: hoja.fila.i + 1 })}
              alCerrar={() => setHoja(null)}
            />
          ) : null}
          {buscador ? (
            <Buscar
              alCerrar={() => setBuscador(null)}
              alPersona={(id) => {
                setBuscador(null);
                if (!(cima?.k === "chat" && cima.id === id)) ir({ k: "chat", id });
              }}
              alFicha={(id, donde) => {
                setBuscador(null);
                if (donde !== "archivo") setVistaNueva(donde);
                if (cima?.id === id) return;
                if (donde === "dia") {
                  const col = fichas.find((f) => f.id === id)?.col;
                  if (col) requestAnimationFrame(() => irAColumna(col));
                }
                irAFicha(id);
              }}
            />
          ) : null}
        </DarMundo>
        </DarCaras>
      ) : (
        <>
      <Cielo zona={zona} />
      <Fondo indice={foto.indice} parte={minutos === null ? null : parteDelDia(minutos)} nitida={enHome} />
      {enHome ? (
        <Bienvenida
          fecha={fechaDeBienvenida(fechaLarga(hoy))}
          titulo={minutos === null ? "" : tituloDeBienvenida(saludo(zona, new Date()), primerNombre, yaEntroHoy)}
          lineas={lineasDeBienvenida({
            vistoBueno: enviados.filter(esperaVistoBueno).length,
            recibidos: fichas.filter((f) => f.col === "inbox").length,
            paraHoy: fichas.filter((f) => f.col === "doing").length,
          })}
          alEntrar={entrarAlTablero}
          alCambiarFondo={cambiarFoto}
        />
      ) : null}
      <div
        className={`app${enHome ? " tras-home" : ""}${entrando ? " rise" : ""}`}
        inert={enHome}
        style={{ "--colfill": fondoColumna / 100 } as CSSProperties}
      >
        <header className="top">
          <div>
            <p className="eyebrow">
              <span className="fecha-larga">{fechaLarga(hoy)}</span>
              <span className="fecha-corta">Mi día · {fechaCorta(hoy)}</span>
            </p>
            <h1>Mi día</h1>
            <TituloColumna
              columnas={(concentrado ? visibles.filter((c) => c.id === "doing") : visibles).map((c) => ({
                ...c,
                n: columnasVistas.find((x) => x.c.id === c.id)!.lista.length,
              }))}
              actual={colActual}
              enviados={{ texto: `${anilloEnviados.resueltos}/${anilloEnviados.total}`, novedades: anilloEnviados.novedades > 0 }}
              alIr={irAColumna}
              alEnviados={() => setPanelEnviados({ abierto: true, persona: null })}
              alArchivar={archivarHecho}
            />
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
              {enviados.some(meToca) ? <span className="badge" /> : null}
            </button>
            <BotonVista vista={vista} alAlternar={alternarVista} />
            {chats}
            <Campana
              avisos={campana.visibles}
              leidos={avisosLeidos}
              cuando={(at) => momento(at, zona, hoy)}
              esperan={campana.esperan}
              concentrado={concentrado}
              nombre={nombre}
              alElegir={elegirAviso}
              alMarcarTodo={marcarTodoVisto}
            />
            <MenuPerfil
              vista={vista}
              alVista={ponerVista}
              nombre={nombre(yo)}
              subtitulo={subtituloPerfil(perfil)}
              foto={perfil.photo}
              alConfiguracion={() => setConfig({})}
              comoVas={comoVas(conteo, racha.dias)}
              dia={
                pie.tipo === "empezar"
                  ? { texto: "Empezar mi día", alAbrir: abrirEmpezar }
                  : pie.tipo === "adelantar"
                    ? { texto: "Plan cumplido · adelantar algo", alAbrir: abrirAdelantar }
                    : pie.tipo === "cerrar"
                      ? { texto: "Cerrar mi día", alAbrir: abrirCerrar }
                      : null
              }
              alBuscar={() => setHojaFiltros(true)}
            />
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

        <Anillos
          hoy={anillo}
          racha={racha}
          enviados={anilloEnviados}
          concentrado={concentrado}
          atras={atras}
          alConcentrar={() => concentrar(!concentrado)}
          alAbrirEnviados={() => setPanelEnviados({ abierto: true, persona: null })}
        />

        <BarraFiltros
          filtros={filtros}
          grupos={grupos}
          visibles={totalVisibles}
          total={totalFichas}
          alCambiar={cambiarFiltros}
          alLimpiar={limpiarFiltros}
          alAbrir={() => setHojaFiltros(true)}
        />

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
              conversaciones={conversacionesConTurno}
              enPlan={enPlan}
              hoy={hoy}
              arrastre={arrastre}
              alArchivar={c.id === "done" ? archivarHecho : undefined}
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
              alPedirOk={alPedirOk}
              alAvanzar={avanzarDesdeTarjeta}
              alTecla={alTecla}
            />
          ))}
        </main>

        {/* Teléfono: un solo «+» flotante. Crea en Hoy si estás viendo Hoy; si no, en Por hacer. */}
        <button
          className="btn-primary fab"
          type="button"
          aria-label="Nuevo pendiente"
          onClick={() => {
            setCompositor(null);
            setHoja({ tipo: "crear", col: colActual === "doing" ? "doing" : "todo" });
          }}
        >
          <IconoMas tam={18} grosor={1.8} />
        </button>

        {/* Teléfono: la lupa, abajo a la izquierda, abre el buscador a pantalla completa (decisión 171). */}
        <button className="icon-btn glass fab-buscar" type="button" aria-label="Buscar" aria-haspopup="dialog" onClick={() => setBuscador("todo")}>
          <IconoLupa />
        </button>

        <footer className="foot">
          <p className="hint" hidden={!pista}>
            <span className="mouse">Arrastra una ficha para cambiarla de estado. {TEXTO_TECLADO}</span>
            <span className="touch">Mantén presionada una ficha y arrástrala para cambiarla de estado.</span>
          </p>
          {concentrado ? (
            <button
              className="focus-exit"
              type="button"
              onClick={() => {
                concentrar(false);
                document.getElementById("stDay")?.focus();
              }}
            >
              Salir de concentración
            </button>
          ) : null}
          <RelojDelDia zona={zona}>
            <BotonDelDia estado={pie} alEmpezar={abrirEmpezar} alAdelantar={abrirAdelantar} alCerrar={abrirCerrar} />
          </RelojDelDia>
        </footer>
      </div>
        </>
      )}

      {!enLinea || esperandoRed ? (
        <p className="sin-red glass" role="status">
          <i aria-hidden="true" />
          {esperandoRed
            ? "Sin conexión. Tus cambios se guardan en cuanto vuelva."
            : "Sin conexión. Lo que cambies se guarda en cuanto vuelva."}
        </p>
      ) : null}
      {/* Con Enviados abierto el aviso va dentro del panel: un diálogo queda encima de la página. */}
      {panelEnviados.abierto || config || listaRepetidas ? null : <Aviso aviso={aviso} visible={avisoVisible} alOcultar={ocultarAviso} />}
      <div className="sr-only" aria-live="assertive">
        {anuncio}
      </div>

      {!nuevo && hoja && valoresHoja ? (
        <HojaFicha
          key={hoja.tipo === "editar" ? hoja.id : `nueva-${hoja.col}`}
          ficha={hoja.tipo === "editar" ? fichaAbierta : null}
          inicial={valoresHoja}
          etiquetas={etiquetas}
          alCrearEtiqueta={crearEtiqueta}
          zona={zona}
          hoy={hoy}
          cargarHistorial={hoja.tipo === "editar" ? cargarHistorial : undefined}
          destinatarios={destinatarios}
          remitente={fichaAbierta?.sentBy ? nombre(fichaAbierta.sentBy) : undefined}
          aprueba={fichaAbierta?.okBy ? nombre(fichaAbierta.okBy) : undefined}
          urgePor={
            fichaAbierta?.sentBy && conversaciones[fichaAbierta.id]?.urgePor
              ? nombre(conversaciones[fichaAbierta.id].urgePor!).split(" ")[0]
              : undefined
          }
          conversacion={hiloDeLaFicha}
          alPedirOk={hoja.tipo === "editar" ? (a) => pedirVistoBueno(hoja.id, a) : undefined}
          alTocarFuera={(x, y) => {
            // Tocar otra tarjeta con una ficha abierta: se guarda esta y se abre la otra (decisión 164).
            requestAnimationFrame(() => {
              const otra = document.elementFromPoint(x, y)?.closest<HTMLElement>(".card[data-id]")?.dataset.id;
              if (otra) abrirFicha(otra);
            });
          }}
          alCerrar={(cierre) => cerrarHoja(hoja, cierre)}
        />
      ) : null}

      {panelEnviados.abierto ? (
        <PanelEnviados
          persona={panelEnviados.persona}
          estadoInicial={panelEnviados.estado}
          teTocaAbierta={panelEnviados.teToca}
          filaInicial={panelEnviados.fila ?? null}
          enEspera={fichas.filter(enEspera)}
          alVerFicha={(id) => {
            setPanelEnviados({ abierto: false, persona: null });
            abrirFicha(id);
          }}
          personas={destinatarios}
          yo={yo}
          zona={zona}
          hoy={hoy}
          repo={repoDelegar}
          version={versionVivo}
          refrescar={modo === "base"}
          alRetirar={retirarEnviada}
          alError={errorDelegar}
          pendiente={pendienteEnviado}
          alEliminar={eliminarEnviada}
          alVistoBueno={darVistoBueno}
          alRegresar={regresarEnviada}
          alCambiar={alLeerEnviados}
          etiqueta={(id) => porId.get(id)?.name ?? ""}
          alCerrar={() => {
            setPanelEnviados({ abierto: false, persona: null });
            if (pendienteGuardado.current) {
              pendienteGuardado.current = false;
              setPendienteEnviado(null);
            }
            void recargarEnviados();
          }}
          aviso={<Aviso aviso={aviso} visible={avisoVisible} alOcultar={ocultarAviso} />}
        />
      ) : null}

      {ritual?.tipo === "empezar" ? (
        <EmpezarDia
          key={ritual.adelantar ? "adelantar" : "empezar"}
          saludo={ritual.saludo}
          resumen={ritual.resumen}
          propuesta={ritual.propuesta}
          hoy={hoy}
          adelantar={ritual.adelantar}
          alEmpezar={(elegidas) => empezarElDia(elegidas, ritual.adelantar)}
          alCerrar={() => setRitual(null)}
        />
      ) : null}
      {ritual?.tipo === "cerrar" ? (
        <CerrarDia
          titulo={ritual.titulo}
          conteo={ritual.conteo}
          delPlan={ritual.delPlan}
          consejos={ritual.consejos}
          racha={ritual.racha}
          hoy={hoy}
          alCerrarDia={cerrarElDia}
          alCerrar={() => setRitual(null)}
        />
      ) : null}

      {config ? (
        <Configuracion
          nuevo={nuevo}
          apariencia={apariencia}
          notificaciones={notificaciones}
          grupos={misGrupos}
          zona={zona}
          repeticiones={repeticiones}
          alDejarDeRepetir={dejarDeRepetir}
          calendario={cal}
          conMonito={misGrupos.hay ? yo : undefined}
          robots={
            robots.puedo
              ? {
                  robots,
                  nombreDeGrupo: (id) => misGrupos.grupo(id)?.nombre ?? "",
                  abierto: config.robot,
                  alEliminar: (r) => {
                    robots.quitar(r.id);
                    mostrarAviso(`Eliminaste a ${r.nombre}`, { etiqueta: "Deshacer", alHacer: () => robots.regresar(r) });
                  },
                }
              : undefined
          }
          seccionInicial={config.seccion}
          nombre={nombre(yo)}
          perfil={perfil}
          alPerfil={guardarPerfil}
          planHoy={conteo.conPlan ? { planeadas: conteo.planeadas, hechas: conteo.cerradas } : null}
          racha={racha.dias}
          etiquetas={etiquetas}
          alEditarEtiqueta={editarEtiqueta}
          alEliminarEtiqueta={eliminarEtiqueta}
          alNuevaEtiqueta={() => crearEtiqueta(nombreEtiquetaNueva(etiquetasRef.current)).id}
          fondo={fondoColumna}
          alFondo={(v) => guardarFondo(String(acomodarFondo(v)))}
          archivadas={archivo}
          alRegresar={regresarDelArchivo}
          hoy={hoy}
          alVerRepetidas={() => {
            setConfig(null);
            setListaRepetidas(true);
          }}
          alError={mostrarAviso}
          alCerrar={() => setConfig(null)}
          aviso={<Aviso aviso={aviso} visible={avisoVisible} alOcultar={ocultarAviso} />}
        />
      ) : null}
      {listaRepetidas ? (
        <ListaRepetidas
          repeticiones={repeticiones}
          hoy={hoy}
          alQuitar={dejarDeRepetir}
          alCerrar={() => setListaRepetidas(false)}
          aviso={<Aviso aviso={aviso} visible={avisoVisible} alOcultar={ocultarAviso} />}
        />
      ) : null}
      {buscador && !nuevo ? (
        <Buscador
          modo={buscador}
          donde={{ fichas, enviados, archivo, etiqueta: (id) => porId.get(id)?.name ?? "", persona: nombre }}
          hoy={hoy}
          alElegir={elegirResultado}
          alCerrar={() => setBuscador(null)}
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
    </Palabras.Provider>
  );
}
