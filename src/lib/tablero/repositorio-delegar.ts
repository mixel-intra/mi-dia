// Dónde se guarda lo de delegar. Igual que RepositorioTablero: la interfaz no sabe de Supabase.
// En memoria simula a las demás personas para /prueba y las pruebas; nada sale de la página.

import type { Aviso } from "./avisos";
import type { EnvioDePrueba, RecibidaDePrueba } from "./datos-de-prueba";
import { contarNoLeidos, esperaVistoBueno, motivoDeRegreso, TEXTO_DE_VOZ, type Conversacion, type Enviado, type Mensaje, type NotaDeVoz } from "./delegar";
import { relojDe } from "./fechas";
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
  /** Moví una ficha recibida: «te envió un pendiente» queda visto (en la base lo hace un trigger). */
  alMover(id: string): Promise<void>;
}

interface Envio {
  enviado: Enviado;
  ficha: Ficha;
  mensajes: Mensaje[];
  leidoHasta: string | null;
  toques: { dia: string; activo: boolean }[];
}

export function repositorioDelegarEnMemoria(
  yo: string,
  zona: string,
  enviosIniciales: readonly EnvioDePrueba[] = [],
  recibidasIniciales: Record<string, RecibidaDePrueba> = {},
  avisosIniciales: readonly Aviso[] = [],
): RepositorioDelegar {
  let avisos = [...avisosIniciales];
  // Lo visto no se borra: baja a «Ya leídas» (paquete 1, punto 11).
  const verAvisos = (cumple: (a: Aviso) => boolean) => {
    avisos = avisos.map((a) => (!a.leido && cumple(a) ? { ...a, leido: true } : a));
  };
  const envios = new Map<string, Envio>(
    enviosIniciales.map((e) => [e.enviado.id, { ...e, mensajes: [...e.mensajes], toques: [] }]),
  );
  const recibidas = new Map(Object.entries(recibidasIniciales).map(([id, r]) => [id, { ...r, mensajes: [...r.mensajes] }]));
  let siguiente = 0;
  const audios = new Map<string, { mime: string; audio: string }>();
  const ahora = () => new Date().toISOString();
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

  return {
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
      e.enviado = { ...e.enviado, okAt: ahora() };
      verAvisos((a) => a.fichaId === id && a.tipo === "done");
    },
    async regresar(id, motivo) {
      const e = porConfirmar(id);
      const texto = motivoDeRegreso(motivo);
      if (!texto) throw new Error("Di qué le falta");
      const { hoy } = relojDe(zona);
      e.enviado = { ...e.enviado, col: "doing", sinceOn: hoy, doneOn: null };
      e.ficha = { ...e.ficha, col: "doing", sinceOn: hoy, doneAt: null, doneOn: null, prevCol: null };
      e.mensajes.push({ id: `m-${++siguiente}`, autor: yo, tipo: "message", texto, at: ahora() });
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
      return [...(hilo(id) ?? [])];
    },
    async comentar(id, texto) {
      const lista = hilo(id);
      if (!lista) throw new Error("Esa ficha no tiene conversación");
      const mensaje: Mensaje = { id: `m-${++siguiente}`, autor: yo, tipo: "message", texto: texto.replace(/\s+/g, " ").trim(), at: ahora() };
      lista.push(mensaje);
      await this.leer(id);
      return mensaje;
    },
    async mandarVoz(id, nota) {
      const lista = hilo(id);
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
    async alMover(id) {
      verAvisos((a) => a.fichaId === id && a.tipo === "new");
      const r = recibidas.get(id);
      if (r) r.toque = null;
    },
  };
}
