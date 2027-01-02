// Dónde se guarda lo de delegar. Igual que RepositorioTablero: la interfaz no sabe de Supabase.
// En memoria simula a las demás personas para /prueba y las pruebas; nada sale de la página.

import type { Robot } from "./robots";
import type { Grupo, Lado, Ocupado } from "./grupos";
import { diaLocal, minutosDelDia } from "@/lib/tiempo/tiempo";
import type { Agenda, Bloque, Evento, RatoOcupado } from "./calendario";
import { agendaDePrueba } from "./juntas-de-prueba";
import type { Horario } from "@/lib/notificaciones/horario";
import type { EquipoQueRecibe } from "@/lib/notificaciones/notificacion";
import { textoDeArchivo, type Archivo, type ArchivoSubido, type Liga } from "./adjuntos";
import type { Aviso } from "./avisos";
import type { EnvioDePrueba, RecibidaDePrueba } from "./datos-de-prueba";
import { limpiarMensaje, MOVIMIENTO_VACIO, conReaccion, type DatosDePersona, type Reaccion, type Movimiento, type VistoHasta } from "./chats";
import { contarNoLeidos, esperaVistoBueno, marcarVistos, motivoDeRegreso, TEXTO_DE_VOZ, type CambiosEnviada, type Conversacion, type Enviado, type Mensaje, type MensajeNuevo, type NotaDeVoz } from "./delegar";
import { relojDe } from "./fechas";
import { turnoDe, type Hilo } from "./hilos";
import { limpiarNota, type Tema } from "./tu-chat";
import type { ColumnaId, Ficha } from "./tipos";

export interface RepositorioDelegar {
  /** Manda una ficha propia al Recibidos de `para`; `vistoBueno`: «Pedir mi visto bueno». */
  enviar(ficha: Ficha, para: string, vistoBueno?: boolean): Promise<void>;
  /** «Sí, quedó»: mi visto bueno a algo que envié y ya cerraron. */
  vistoBueno(id: string): Promise<void>;
  /** «Regresarlo»: vuelve arriba del Hoy de la otra persona, con el comentario. */
  regresar(id: string, motivo: string): Promise<void>;
  /** Eliminar algo que envié del tablero de la otra persona. */
  eliminarEnviada(id: string): Promise<void>;
  /** La regresa a mi Por hacer (solo mientras siga en Recibidos del otro). */
  retirar(id: string): Promise<Ficha[]>;
  enviados(): Promise<Enviado[]>;
  marcarVistos(vistos: { id: string; col: ColumnaId }[]): Promise<void>;
  conversaciones(ids: string[]): Promise<Record<string, Conversacion>>;
  conversacion(id: string): Promise<Mensaje[]>;
  comentar(id: string, texto: string): Promise<Mensaje>;
  /** Manda una nota de voz a la conversación (hasta 2 minutos). */
  mandarVoz(id: string, nota: NotaDeVoz): Promise<Mensaje>;
  /** El audio de una nota (base64 y tipo), para oírla. */
  audioDeVoz(idMensaje: string): Promise<{ mime: string; audio: string }>;
  leer(id: string): Promise<void>;
  toque(id: string): Promise<void>;
  /** El dueño abre una ficha recibida: deja de ser nueva y el toque queda visto. */
  abrir(id: string): Promise<void>;
  /** Mis avisos: los nuevos y los ya leídos (Fase 5; paquete 1, punto 11). */
  avisos(): Promise<Aviso[]>;
  /** «Marcar todo como visto». */
  marcarTodoVisto(): Promise<void>;
  /** Mis conversaciones: las que me tocan y las que esperan a la otra persona (docs/02 §30). */
  hilos(): Promise<Hilo[]>;
  /** «No necesita respuesta»: la conversación deja de tocarme hasta que escriban otra vez. */
  despachar(id: string): Promise<void>;
  /** Cerré algo que me enviaron sin pedir visto bueno y quiero que me lo aprueben. */
  /** `a`: a quién, cuando la ficha es mía (sin remitente). */
  pedirOk(id: string, a?: string): Promise<void>;
  /** Todo mi chat, con todas las personas (docs/02 §35). */
  chat(): Promise<Movimiento[]>;
  // Tu chat (docs/02 §53): los mensajes van en chat(), con `otro` igual a mí.
  temas(): Promise<Tema[]>;
  crearTema(t: Tema): Promise<void>;
  renombrarTema(id: string, nombre: string): Promise<void>;
  /** Sus mensajes se quedan, sin tema. */
  eliminarTema(id: string): Promise<void>;
  ponerTema(ids: string[], tema: string | null): Promise<void>;
  palomearNota(id: string, renglones: number[]): Promise<void>;
  /** Marca de qué pendiente son y le adjunta sus fotos y archivos. */
  notasAPendiente(ids: string[], idFicha: string): Promise<void>;
  eliminarNotas(ids: string[]): Promise<void>;
  // Apartar tiempo (docs/02 §54).
  apartados(): Promise<Bloque[]>;
  /** Uno por pendiente: el nuevo sustituye al anterior. */
  apartar(b: Bloque): Promise<void>;
  quitarApartado(fichaId: string): Promise<void>;
  /** Lo de mis calendarios conectados entre dos días, y lo que aparté. */
  agenda(desde: string, hasta: string): Promise<Agenda>;
  desconectarCalendario(cuentaId: string): Promise<void>;
  /** Lo que aparte de aquí en adelante se guarda en esta cuenta. */
  guardarEnCalendario(cuentaId: string): Promise<void>;
  /** Hasta dónde leyó cada quien lo que le escribí. */
  vistos(): Promise<VistoHasta[]>;
  /** Con copia: a quién más se le contó, por ficha (docs/02, sección 67). */
  copias(): Promise<Record<string, string[]>>;
  copiar(idFicha: string, persona: string, si: boolean): Promise<void>;
  /** Foto, puesto, estado y correo de mi equipo, por persona. */
  gente(): Promise<Record<string, DatosDePersona>>;
  /** Mi reacción a un mensaje; sin ella, la quita. */
  reaccionar(idMensaje: string, r: Reaccion | null): Promise<void>;
  /** Cuándo estuvo por última vez en Mi día. */
  ultimaVez(persona: string): Promise<string | null>;
  /** Quién tiene Mi día abierto, sin mí; con `aqui`, avisa que yo también. */
  quienEsta(aqui: boolean): Promise<string[]>;
  /** Notificaciones en este equipo (docs/02, sección 42). */
  recibirNotificaciones(equipo: EquipoQueRecibe): Promise<void>;
  olvidarEquipo(endpoint: string): Promise<void>;
  /** `null`: a cualquier hora. */
  miHorario(): Promise<Horario | null>;
  ponerHorario(horario: Horario | null): Promise<void>;
  grupos?: RepositorioGrupos;
  robots?: RepositorioRobots;
  escribirle(otro: string, m: MensajeNuevo): Promise<{ id: string; at: string }>;
  /** Con ficha, solo lo de esa ficha; sin ella, todo el chat con esa persona. */
  leerChat(otro: string, fichaId?: string | null): Promise<void>;
  destacar(idMensaje: string, si: boolean): Promise<void>;
  /** Un mensaje mío, hasta 15 minutos después de mandarlo. */
  editarMensaje(idMensaje: string, texto: string): Promise<void>;
  eliminarMensaje(idMensaje: string): Promise<void>;
  /** Corregir algo que envié; la etiqueta es la mía. */
  editarEnviada(id: string, cambios: CambiosEnviada): Promise<void>;
  /** Sube un archivo y regresa dónde quedó; se usa al mandar el mensaje o adjuntarlo. */
  subir(archivo: Blob, tipo: string, alAvanzar?: (de0a1: number) => void): Promise<string>;
  /** Qué dice una liga de sí misma; `imagen` viene como data URL. */
  verLiga(url: string): Promise<Liga | null>;
  archivosDeFicha(id: string): Promise<Archivo[]>;
  archivosDeFichas(ids: string[]): Promise<Archivo[]>;
  adjuntar(id: string, archivo: ArchivoSubido): Promise<Archivo>;
  quitarArchivo(idArchivo: string): Promise<void>;
  /** Borra lo que subí y ya nadie usa. */
  limpiarArchivos(): Promise<void>;
  /** Moví una ficha recibida: «te envió un pendiente» queda visto (en la base lo hace un trigger). */
  alMover(id: string): Promise<void>;
}

interface Envio {
  enviado: Enviado;
  ficha: Ficha;
  mensajes: Mensaje[];
  leidoHasta: string | null;
  vistoHasta?: string | null;
  toques: { dia: string; activo: boolean }[];
}

/** En memoria: la pantalla le cuenta qué fichas hay, para el título y el remitente de las recibidas. */
/** Grupos, chats fijos y silencio (docs/02, sección 57). Donde no están, no se ofrecen. */
export interface RepositorioGrupos {
  leer(): Promise<{ grupos: Grupo[]; lado: Lado }>;
  /** El id lo pone quien lo crea. */
  crear(g: Grupo): Promise<void>;
  nombrar(id: string, nombre: string): Promise<void>;
  /** Sin foto, se la quita. */
  ponerFoto(id: string, foto: string | null): Promise<void>;
  agregar(id: string, personas: string[]): Promise<void>;
  salir(id: string): Promise<void>;
  ponerLado(l: Lado): Promise<void>;
  /** Quién está ocupado ahora, y hasta cuándo. */
  ocupados(): Promise<Record<string, Ocupado>>;
  /** Mis ratos ocupados de ese día: solo las horas. */
  ponerOcupado(dia: string, ratos: RatoOcupado[]): Promise<void>;
  escribir(id: string, m: MensajeNuevo): Promise<{ id: string; at: string }>;
  leido(id: string): Promise<void>;
}

/** Los robots de los grupos (docs/02, sección 61). */
export interface RepositorioRobots {
  leer(): Promise<{ puedo: boolean; robots: Robot[] }>;
  crear(r: Robot): Promise<void>;
  cambiar(id: string, nombre: string, pinta: string): Promise<void>;
  /** `si` en falso lo regresa. */
  eliminar(id: string, si: boolean): Promise<void>;
  enGrupo(id: string, grupo: string, si: boolean): Promise<void>;
}

export interface RepositorioDelegarEnMemoria extends RepositorioDelegar {
  conFichas(fichas: readonly Ficha[]): void;
  /** La otra persona me escribe, desde su Mi día. */
  llegaDe(otro: string, texto: string): void;
}

export function repositorioDelegarEnMemoria(
  yo: string,
  zona: string,
  enviosIniciales: readonly EnvioDePrueba[] = [],
  recibidasIniciales: Record<string, RecibidaDePrueba> = {},
  avisosIniciales: readonly Aviso[] = [],
  directosIniciales: readonly Movimiento[] = [],
  gente: Record<string, DatosDePersona> = {},
  temasIniciales: readonly Tema[] = [],
  calendario: "sin" | "conectada" | "falla" = "sin",
  social: { grupos: Grupo[]; lado: Lado; ocupados: Record<string, Ocupado> } | null = null,
): RepositorioDelegarEnMemoria {
  let avisos = [...avisosIniciales];
  let horario: Horario | null = null;
  // Lo visto no se borra: baja a «Ya leídas» (paquete 1, punto 11).
  const verAvisos = (cumple: (a: Aviso) => boolean) => {
    avisos = avisos.map((a) => (!a.leido && cumple(a) ? { ...a, leido: true } : a));
  };
  const envios = new Map<string, Envio>(
    enviosIniciales.map((e) => [e.enviado.id, { ...e, mensajes: [...e.mensajes], toques: [] }]),
  );
  const recibidas = new Map(Object.entries(recibidasIniciales).map(([id, r]) => [id, { ...r, mensajes: [...r.mensajes] }]));
  const directos = [...directosIniciales];
  const deGrupos = (s: NonNullable<typeof social>): RepositorioGrupos => {
    let { grupos, lado } = s;
    const paso = (otro: string, hecho: Movimiento["hecho"]) => directos.push({ ...MOVIMIENTO_VACIO, id: `g-${++siguiente}`, tipo: "grupo", otro, autor: yo, at: ahora(), hecho });
    const cambiar = (id: string, c: (g: Grupo) => Grupo) => {
      grupos = grupos.map((g) => (g.id === id ? c(g) : g));
    };
    return {
      leer: async () => ({ grupos, lado }),
      crear: async (g) => {
        grupos = [...grupos, g];
        paso(g.id, { que: "creo" });
      },
      ponerFoto: async (id, foto) => {
        cambiar(id, (g) => ({ ...g, foto }));
        paso(id, { que: "foto" });
      },
      nombrar: async (id, nombre) => {
        cambiar(id, (g) => ({ ...g, nombre }));
        paso(id, { que: "nombre", nombre });
      },
      agregar: async (id, a) => {
        cambiar(id, (g) => ({ ...g, miembros: [...new Set([...g.miembros, ...a])] }));
        paso(id, { que: "agrego", a });
      },
      salir: async (id) => {
        grupos = grupos.filter((g) => g.id !== id);
      },
      ponerLado: async (l) => {
        lado = l;
      },
      ocupados: async () => s.ocupados,
      ponerOcupado: async () => undefined,
      escribir: (id, m) => repo.escribirle(id, m),
      leido: (id) => repo.leerChat(id),
    };
  };
  let temas = [...temasIniciales];
  let apartados: Bloque[] = [];
  const sinCuentas = new Set<string>();
  let dondeGuarda = "c1";
  /** Cambia mis notas; como en la base, o todas o ninguna. */
  const cambiarNotas = (ids: readonly string[], c: Partial<Movimiento>) => {
    const donde = ids.map((id) => directos.findIndex((m) => m.id === id && m.otro === yo));
    if (donde.includes(-1)) throw new Error("No existe ese mensaje");
    for (const i of donde) directos[i] = { ...directos[i], ...c };
  };
  const chatLeido = new Map<string, string>();
  const destacados = new Set(directos.filter((m) => m.destacado).map((m) => m.id));
  const respuestas = new Map<string, string>();
  const regresos = new Set<string>();
  const editados = new Set<string>();
  const reacciones = new Map<string, Movimiento["reacciones"]>();
  /** La lista donde vive un mensaje mío. */
  const dondeEsta = (id: string): { id: string; autor: string; texto: string }[] => {
    const lista = [directos, ...[...envios.values(), ...recibidas.values()].map((x) => x.mensajes)].find((l) => l.some((m) => m.id === id && m.autor === yo));
    if (!lista) throw new Error("No existe ese mensaje");
    return lista;
  };
  let siguiente = 0;
  const audios = new Map<string, { mime: string; audio: string }>();
  const subidos = new Map<string, { url: string; bytes: number }>();
  const adjuntos = new Map<string, { archivo?: Archivo; liga?: Liga }>();
  const deFichas = new Map<string, Archivo[]>();
  const enMemoria = (a: ArchivoSubido): Archivo => ({
    id: `a-${++siguiente}`,
    nombre: a.nombre,
    mime: a.mime,
    bytes: subidos.get(a.ruta)?.bytes ?? 0,
    ancho: a.ancho,
    alto: a.alto,
    url: subidos.get(a.ruta)?.url ?? "",
    chica: a.miniatura ? (subidos.get(a.miniatura)?.url ?? null) : null,
    de: yo,
    at: new Date().toISOString(),
  });
  const ahora = () => new Date().toISOString();
  const alAbrir = new Date(Date.now() - 1000).toISOString();
  const resumen = (e: Envio): Enviado => {
    const ultimo = e.toques.map((t) => t.dia).sort().at(-1) ?? null;
    return {
      ...e.enviado,
      mensajes: e.mensajes.filter((m) => m.tipo === "message").length,
      noLeidos: contarNoLeidos(e.mensajes, yo, e.leidoHasta),
      toqueDia: ultimo,
      toqueActivo: e.toques.some((t) => t.activo),
    };
  };
  const porConfirmar = (id: string): Envio => {
    const e = envios.get(id);
    if (!e) throw new Error("No existe esa ficha");
    if (!esperaVistoBueno(e.enviado)) throw new Error("Ese pendiente no espera tu visto bueno");
    return e;
  };
  const hilo = (id: string) => envios.get(id)?.mensajes ?? recibidas.get(id)?.mensajes;
  /** Las recibidas de las que se sabe título y remitente (los pone la pantalla: `conFichas`). */
  let fichasRecibidas: readonly Ficha[] = [];
  /** Una recibida que todavía no tenía mensajes: su conversación empieza vacía. */
  const hiloNuevo = (id: string) => {
    if (!fichasRecibidas.some((f) => f.id === id && f.sentBy)) return undefined;
    const r: RecibidaDePrueba = { mensajes: [], leidoHasta: null, toque: null };
    recibidas.set(id, r);
    return r.mensajes;
  };
  /** Hasta dónde despaché cada conversación. Las demás personas (simuladas) nunca despachan. */
  const despachadas = new Map<string, string>();
  /** Las recibidas de las que se sabe título y remitente (los pone la pantalla: `conFichas`). */


  const repo: RepositorioDelegarEnMemoria = {
    ...(social ? { grupos: deGrupos(social) } : {}),
    async enviar(ficha, para, vistoBueno = false) {
      if (ficha.sentBy) throw new Error("Una ficha recibida no se puede reenviar");
      if (para === yo) throw new Error("Esa persona no es de tu equipo");
      const { hoy } = relojDe(zona);
      const enviada: Ficha = { ...ficha, col: "inbox", sentBy: yo, sentAt: ahora(), sinceOn: hoy, isNew: true, prevCol: null, doneAt: null, doneOn: null };
      envios.set(ficha.id, {
        ficha: enviada,
        mensajes: [],
        leidoHasta: null,
        toques: [],
        enviado: {
          id: ficha.id,
          para,
          title: ficha.title,
          col: "inbox",
          sinceOn: hoy,
          doneOn: null,
          sentAt: enviada.sentAt!,
          statusText: ficha.statusText,
          statusAt: ficha.statusAt,
          progress: ficha.progress,
          mensajes: 0,
          noLeidos: 0,
          toqueDia: null,
          toqueActivo: false,
          vistoCol: "inbox",
          pideOk: vistoBueno,
          okAt: null,
          progressFrom: ficha.progressFrom,
          progressFromOn: ficha.progressFromOn,
        },
      });
    },
    async vistoBueno(id) {
      const e = porConfirmar(id);
      verAvisos((a) => a.fichaId === id && a.tipo === "done");
      // Lo que solo me pidieron aprobar no es mío: al responder sale de mi lista (docs/02 §33).
      if (e.enviado.pedida) return void envios.delete(id);
      e.enviado = { ...e.enviado, okAt: ahora() };
    },
    async regresar(id, motivo) {
      const e = porConfirmar(id);
      const texto = motivoDeRegreso(motivo);
      if (!texto) throw new Error("Di qué le falta");
      if (e.enviado.pedida) {
        envios.delete(id);
        avisos = avisos.filter((a) => a.fichaId !== id);
        return;
      }
      const { hoy } = relojDe(zona);
      e.enviado = { ...e.enviado, col: "doing", sinceOn: hoy, doneOn: null };
      e.ficha = { ...e.ficha, col: "doing", sinceOn: hoy, doneAt: null, doneOn: null, prevCol: null };
      e.mensajes.push({ id: `m-${++siguiente}`, autor: yo, tipo: "message", texto, at: ahora() });
      regresos.add(`m-${siguiente}`);
      e.leidoHasta = ahora();
      verAvisos((a) => a.fichaId === id && (a.tipo === "done" || a.tipo === "status"));
    },
    async eliminarEnviada(id) {
      if (!envios.delete(id)) throw new Error("No existe esa ficha");
      // La ficha se borra, y con ella sus avisos (en la base, en cascada).
      avisos = avisos.filter((a) => a.fichaId !== id);
    },
    async retirar(id) {
      const e = envios.get(id);
      if (!e) throw new Error("No existe esa ficha");
      if (e.enviado.col !== "inbox") throw new Error("Ya la acomodó: no se puede retirar");
      envios.delete(id);
      return [{ ...e.ficha, col: "todo", sentBy: null, sentAt: null, isNew: false, sinceOn: relojDe(zona).hoy }];
    },
    async enviados() {
      return [...envios.values()].map(resumen);
    },
    async marcarVistos(vistos) {
      verAvisos((a) => a.tipo === "status" || a.tipo === "done");
      for (const v of vistos) {
        const e = envios.get(v.id);
        if (e) e.enviado = { ...e.enviado, vistoCol: v.col };
      }
    },
    async conversaciones(ids) {
      const salida: Record<string, Conversacion> = {};
      for (const id of ids) {
        const r = recibidas.get(id);
        salida[id] = r
          ? {
              total: r.mensajes.filter((m) => m.tipo === "message").length,
              noLeidos: contarNoLeidos(r.mensajes, yo, r.leidoHasta),
              urgePor: r.toque?.por ?? null,
              urgeSinVer: Boolean(r.toque && !r.toque.visto),
            }
          : { total: 0, noLeidos: 0, urgePor: null, urgeSinVer: false };
      }
      return salida;
    },
    async conversacion(id) {
      // Las demás personas son simuladas: solo «ven» lo que la semilla diga.
      return marcarVistos(hilo(id) ?? [], yo, envios.get(id)?.vistoHasta ?? null);
    },
    async comentar(id, texto) {
      const lista = hilo(id) ?? hiloNuevo(id);
      if (!lista) throw new Error("Esa ficha no tiene conversación");
      const mensaje: Mensaje = { id: `m-${++siguiente}`, autor: yo, tipo: "message", texto: limpiarMensaje(texto), at: ahora() };
      lista.push(mensaje);
      await this.leer(id);
      return mensaje;
    },
    async mandarVoz(id, nota) {
      const lista = hilo(id) ?? hiloNuevo(id);
      if (!lista) throw new Error("Esa ficha no tiene conversación");
      const mensaje: Mensaje = { id: `m-${++siguiente}`, autor: yo, tipo: "message", texto: TEXTO_DE_VOZ, at: ahora(), voz: nota.segundos };
      audios.set(mensaje.id, { mime: nota.mime, audio: nota.audio });
      lista.push(mensaje);
      await this.leer(id);
      return mensaje;
    },
    async audioDeVoz(idMensaje) {
      const audio = audios.get(idMensaje);
      if (!audio) throw new Error("No existe esa nota de voz");
      return audio;
    },
    async leer(id) {
      verAvisos((a) => a.fichaId === id && (a.tipo === "comment" || a.tipo === "reply"));
      const e = envios.get(id);
      if (e) e.leidoHasta = ahora();
      const r = recibidas.get(id);
      if (r) r.leidoHasta = ahora();
    },
    async toque(id) {
      const e = envios.get(id);
      if (!e) throw new Error("No existe esa ficha");
      if (e.enviado.col === "done") throw new Error("No se puede dar un toque a un pendiente en Hecho");
      const { hoy } = relojDe(zona);
      if (e.toques.some((t) => t.dia === hoy)) throw new Error("Ya diste un toque hoy a este pendiente");
      e.toques.push({ dia: hoy, activo: true });
      e.mensajes.push({ id: `m-${++siguiente}`, autor: yo, tipo: "nudge", texto: "", at: ahora() });
    },
    async abrir(id) {
      const r = recibidas.get(id);
      if (r?.toque) r.toque = { ...r.toque, visto: true };
      verAvisos((a) => a.fichaId === id && (a.tipo === "nudge" || a.tipo === "new"));
    },
    async avisos() {
      // «Falta tu visto bueno» se queda hasta responder, aunque ya se haya visto (como mis_avisos()).
      const esperan = [...envios.values()].filter((e) => esperaVistoBueno(e.enviado));
      const vivos = avisos.map((a) => {
        const faltaOk = a.tipo === "done" && esperan.some((e) => e.enviado.id === a.fichaId);
        return { ...a, faltaOk, leido: a.leido === true && !faltaOk };
      });
      const vistos = esperan
        .filter((e) => !vivos.some((a) => a.tipo === "done" && a.fichaId === e.enviado.id))
        .map((e): Aviso => ({
          id: `ok-${e.enviado.id}`,
          tipo: "done",
          fichaId: e.enviado.id,
          actor: e.enviado.para,
          texto: null,
          aCol: null,
          at: e.ficha.doneAt ?? e.enviado.sentAt,
          titulo: e.enviado.title,
          faltaOk: true,
        }));
      return [...vivos, ...vistos];
    },
    async marcarTodoVisto() {
      verAvisos(() => true);
    },
    async hilos() {
      const salida: Hilo[] = [];
      const agregar = (fichaId: string, titulo: string, otro: string, enviada: boolean, mensajes: readonly Mensaje[]) => {
        const turno = turnoDe(mensajes, yo, despachadas.get(fichaId) ?? null, null, ahora());
        if (!turno) return;
        const u = turno.ultimo;
        salida.push({ fichaId, titulo, otro, enviada, autor: u.autor, texto: u.texto, at: u.at, ...(u.voz ? { voz: u.voz } : {}), teToca: turno.teToca });
      };
      for (const e of envios.values()) agregar(e.enviado.id, e.enviado.title, e.enviado.para, true, e.mensajes);
      for (const [id, r] of recibidas) {
        const f = fichasRecibidas.find((x) => x.id === id);
        if (f?.sentBy) agregar(id, f.title, f.sentBy, false, r.mensajes);
      }
      return salida.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    },
    async despachar(id) {
      if (!hilo(id)) throw new Error("No existe esa conversación");
      despachadas.set(id, ahora());
      await this.leer(id);
    },
    async pedirOk() {
      // La ficha es de la pantalla (repositorio del tablero); aquí no hay nada más que guardar.
    },
    async chat() {
      const salida: Movimiento[] = [];
      const de = (otro: string, f: { id: string; title: string }, mensajes: readonly Mensaje[], leidoHasta: string | null) => {
        const hasta = Math.max(...[leidoHasta, chatLeido.get(otro)].map((x) => (x ? Date.parse(x) : -Infinity)));
        for (const m of mensajes)
          salida.push({
            ...MOVIMIENTO_VACIO,
            id: m.id,
            tipo: m.tipo === "nudge" ? "urge" : "mensaje",
            otro,
            autor: m.autor,
            fichaId: f.id,
            titulo: f.title,
            texto: m.texto,
            at: m.at,
            respondeA: respuestas.get(m.id) ?? null,
            voz: m.voz ?? null,
            destacado: destacados.has(m.id),
            sinLeer: m.tipo === "message" && m.autor !== yo && Date.parse(m.at) > hasta,
            regreso: regresos.has(m.id),
            ...adjuntos.get(m.id),
          });
      };
      const evento = (tipo: "pide" | "fin" | "ok", otro: string, autor: string, f: { id: string; title: string }, at: string | null | undefined) => {
        if (at) salida.push({ ...MOVIMIENTO_VACIO, id: `${tipo}-${f.id}`, tipo, otro, autor, fichaId: f.id, titulo: f.title, at });
      };
      for (const { enviado: e, ficha, mensajes, leidoHasta } of envios.values()) {
        if (e.pedida) continue;
        de(e.para, e, mensajes, leidoHasta);
        evento("pide", e.para, yo, e, e.sentAt);
        evento("fin", e.para, e.para, e, e.col === "done" ? ficha.doneAt : null);
        evento("ok", e.para, yo, e, e.okAt);
      }
      for (const f of fichasRecibidas) {
        if (!f.sentBy) continue;
        const r = recibidas.get(f.id);
        de(f.sentBy, f, r?.mensajes ?? [], r?.leidoHasta ?? null);
        evento("pide", f.sentBy, f.sentBy, f, f.sentAt);
        evento("fin", f.sentBy, yo, f, f.doneAt);
        evento("ok", f.sentBy, f.sentBy, f, f.okAt);
      }
      for (const m of directos) {
        const hasta = chatLeido.get(m.otro);
        salida.push({ ...m, ...adjuntos.get(m.id), destacado: destacados.has(m.id), sinLeer: m.sinLeer && !(hasta && Date.parse(m.at) <= Date.parse(hasta)) });
      }
      return salida.map((m) => ({ ...m, ...(editados.has(m.id) ? { editado: true } : {}), ...(reacciones.has(m.id) ? { reacciones: reacciones.get(m.id) } : {}) }));
    },
    async apartados() {
      return apartados;
    },
    async apartar(b) {
      apartados = [...apartados.filter((x) => x.fichaId !== b.fichaId), b];
    },
    async quitarApartado(id) {
      apartados = apartados.filter((x) => x.fichaId !== id);
    },
    async agenda(desde, hasta) {
      const a = agendaDePrueba(calendario, desde, hasta);
      const cuentas = a.cuentas.filter((c) => !sinCuentas.has(c.id)).map((c) => ({ ...c, guarda: c.id === dondeGuarda }));
      // Las citas que llegaron al chat también están en el calendario.
      const citas = directos.flatMap((m): Evento[] => {
        const dia = m.cita && diaLocal(zona, new Date(m.cita.inicia));
        return dia && desde <= dia && dia <= hasta ? [{ id: m.id, dia, de: minutosDelDia(zona, new Date(m.cita!.inicia)), a: minutosDelDia(zona, new Date(m.cita!.termina)), titulo: m.cita!.titulo, color: a.calendarios[0]?.color ?? "", cal: a.calendarios[0]?.id }] : [];
      });
      return { ...a, cuentas, ...(cuentas.length ? { eventos: [...a.eventos, ...citas] } : { calendarios: [], eventos: [] }), apartados };
    },
    async desconectarCalendario(id) {
      sinCuentas.add(id);
    },
    async guardarEnCalendario(id) {
      dondeGuarda = id;
    },
    async temas() {
      return temas;
    },
    async crearTema(t) {
      temas = [...temas, t];
    },
    async renombrarTema(id, nombre) {
      temas = temas.map((t) => (t.id === id ? { ...t, nombre } : t));
    },
    async eliminarTema(id) {
      temas = temas.filter((t) => t.id !== id);
      cambiarNotas(directos.filter((m) => m.tema === id).map((m) => m.id), { tema: null });
    },
    async ponerTema(ids, tema) {
      cambiarNotas(ids, { tema });
    },
    async palomearNota(id, palomeados) {
      cambiarNotas([id], { palomeados });
    },
    async notasAPendiente(ids, idFicha) {
      cambiarNotas(ids, { pendiente: idFicha });
      const suyos = directos.filter((m) => ids.includes(m.id)).flatMap((m) => adjuntos.get(m.id)?.archivo ?? m.archivo ?? []);
      deFichas.set(idFicha, [...(deFichas.get(idFicha) ?? []), ...suyos.map((a) => ({ ...a, id: `a-${++siguiente}` }))]);
    },
    async eliminarNotas(ids) {
      for (const id of ids) directos.splice(directos.findIndex((m) => m.id === id && m.otro === yo), 1);
    },
    async copias() {
      const r: Record<string, string[]> = {};
      for (const m of directos) if (m.copia) (r[m.copia.id] ??= []).push(m.autor === yo ? m.otro : yo);
      return r;
    },
    async copiar(id, persona, si) {
      const i = directos.findIndex((m) => m.copia?.id === id && m.autor === yo && m.otro === persona);
      if (!si) {
        if (i >= 0) directos.splice(i, 1);
        return;
      }
      const e = envios.get(id)?.enviado;
      if (i >= 0 || !e) return;
      directos.push({ ...MOVIMIENTO_VACIO, id: `m-${++siguiente}`, tipo: "mensaje", otro: persona, autor: yo, texto: `Para que estés al tanto: ${e.title}`, at: ahora(), copia: { id, titulo: e.title, para: e.para, col: e.col, vence: e.dueOn ?? null, notas: e.notes ?? "" } });
    },
    async vistos() {
      // Sofía ya abrió el chat; los demás, solo lo que diga cada envío.
      return [
        { otro: "sofia", fichaId: null, at: ahora() },
        // En los grupos, Ana y Diego leen al momento; Luis y Sofía, lo que había al abrir.
        ...(social?.grupos ?? []).flatMap((g) => g.miembros.filter((q) => q !== yo).map((quien) => ({ otro: g.id, fichaId: null, quien, at: (g.id === "g-enero" ? quien === "sofia" : quien !== "luis") ? ahora() : g.id === "g-enero" ? "2020-01-01T00:00:00Z" : alAbrir }))),
        ...[...envios.values()].flatMap(({ enviado: e, vistoHasta }) => (vistoHasta ? [{ otro: e.para, fichaId: e.id, at: vistoHasta }] : [])),
      ];
    },
    async gente() {
      return gente;
    },
    async reaccionar(id, r) {
      const m = (await this.chat()).find((x) => x.id === id);
      if (!m) throw new Error("No existe ese mensaje");
      reacciones.set(id, conReaccion(m, yo, r).reacciones);
    },
    async ultimaVez(persona) {
      return persona === "diego" ? new Date(Date.now() - 12 * 60_000).toISOString() : null;
    },
    async quienEsta() {
      return ["ana", "sofia"];
    },
    async recibirNotificaciones() {},
    async olvidarEquipo() {},
    async miHorario() {
      return horario;
    },
    async ponerHorario(h) {
      horario = h;
    },
    async escribirle(otro, m) {
      const texto = m.nota ? TEXTO_DE_VOZ : (otro === yo ? limpiarNota(m.texto ?? "") : limpiarMensaje(m.texto ?? "")) || (m.archivo ? textoDeArchivo(m.archivo) : "");
      if (!texto) throw new Error("Escribe algo");
      const id = `m-${++siguiente}`;
      const at = ahora();
      const original = m.respondeA ? (await this.chat()).find((x) => x.id === m.respondeA) : undefined;
      const fichaId = m.fichaId ?? original?.fichaId ?? null;
      if (fichaId) {
        const lista = hilo(fichaId) ?? hiloNuevo(fichaId);
        if (!lista) throw new Error("No existe esa ficha");
        lista.push({ id, autor: yo, tipo: "message", texto, at, ...(m.nota ? { voz: m.nota.segundos } : {}) });
      } else directos.push({ ...MOVIMIENTO_VACIO, id, tipo: "mensaje", otro, autor: yo, texto, at, voz: m.nota?.segundos ?? null, respondeA: m.respondeA ?? null, ...(otro === yo ? { tema: m.tema ?? null } : {}) });
      const { archivo, liga } = m;
      if (archivo || liga)
        adjuntos.set(id, {
          ...(archivo ? { archivo: enMemoria(archivo) } : {}),
          ...(liga ? { liga: { url: liga.url, titulo: liga.titulo, descripcion: liga.descripcion, imagen: liga.miniatura && subidos.get(liga.miniatura)!.url } } : {}),
        });
      if (m.respondeA) respuestas.set(id, m.respondeA);
      if (m.nota) audios.set(id, { mime: m.nota.mime, audio: m.nota.audio });
      return { id, at };
    },
    llegaDe(otro, texto) {
      directos.push({ ...MOVIMIENTO_VACIO, id: `m-${++siguiente}`, tipo: "mensaje", otro, autor: otro, texto, at: ahora(), sinLeer: true });
    },
    async leerChat(otro, fichaId) {
      if (!fichaId) chatLeido.set(otro, ahora());
      for (const e of envios.values()) if (e.enviado.para === otro && (!fichaId || e.enviado.id === fichaId)) await this.leer(e.enviado.id);
      for (const f of fichasRecibidas) if (f.sentBy === otro && (!fichaId || f.id === fichaId)) await this.leer(f.id);
    },
    async subir(blob, _tipo, alAvanzar) {
      // Lo que tardaría subirlo, para ver cómo se ve.
      for (let i = 1; i <= 12; i++) {
        await new Promise((r) => setTimeout(r, Math.min(140, 30 + blob.size / 12_000)));
        alAvanzar?.(i / 12);
      }
      const ruta = `yo/${++siguiente}`;
      subidos.set(ruta, { url: URL.createObjectURL(blob), bytes: blob.size });
      return ruta;
    },
    async verLiga(url) {
      // Las pruebas usan ejemplo.com: no salen de la página.
      if (new URL(url).hostname.endsWith("ejemplo.com")) return url.includes("nada") ? null : { url, titulo: "Fotos del evento en Mérida", descripcion: "Selección final para la campaña", imagen: null };
      return (await import("./acciones-delegar")).verLiga(url);
    },
    async archivosDeFicha(id) {
      return [...(deFichas.get(id) ?? [])];
    },
    async archivosDeFichas(ids) {
      return ids.flatMap((id) => deFichas.get(id) ?? []);
    },
    async adjuntar(id, archivo) {
      const a = enMemoria(archivo);
      deFichas.set(id, [...(deFichas.get(id) ?? []), a]);
      return a;
    },
    async quitarArchivo(idArchivo) {
      for (const [id, lista] of deFichas) deFichas.set(id, lista.filter((a) => a.id !== idArchivo));
    },
    async limpiarArchivos() {},
    async editarMensaje(idMensaje, texto) {
      dondeEsta(idMensaje).find((m) => m.id === idMensaje)!.texto = texto;
      editados.add(idMensaje);
    },
    async eliminarMensaje(idMensaje) {
      const lista = dondeEsta(idMensaje);
      lista.splice(lista.findIndex((m) => m.id === idMensaje), 1);
    },
    async destacar(idMensaje, si) {
      if (si) destacados.add(idMensaje);
      else destacados.delete(idMensaje);
    },
    async editarEnviada(id, { title, notes, dueOn, pideOk, tagId }) {
      const e = envios.get(id);
      if (!e || e.enviado.pedida) throw new Error("No existe esa ficha");
      const comun = { ...(title !== undefined ? { title } : {}), ...(notes !== undefined ? { notes } : {}), ...(dueOn !== undefined ? { dueOn } : {}), ...(pideOk !== undefined ? { pideOk } : {}), ...(tagId !== undefined ? { tagId } : {}) };
      e.enviado = { ...e.enviado, ...comun };
      e.ficha = { ...e.ficha, ...comun };
    },
    conFichas(fichas: readonly Ficha[]) {
      fichasRecibidas = fichas;
    },
    async alMover(id) {
      verAvisos((a) => a.fichaId === id && a.tipo === "new");
      const r = recibidas.get(id);
      if (r) r.toque = null;
    },
  };
  return repo;
}
