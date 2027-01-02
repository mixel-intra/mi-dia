// Datos de ejemplo SOLO para pruebas y para /prueba (nunca van a la base real).
// Son las fichas del tablero de Eyder en el prototipo (prototype/src/body.html, seed()),
// con las fechas contadas desde «hoy», para comparar capturas contra el prototipo.

import type { Cita } from "./tarjetas";
import type { Grupo, Lado, Ocupado } from "./grupos";
import type { Tema } from "./tu-chat";
import { esDiaHabil, sumarDias } from "@/lib/tiempo/tiempo";
import { textoDeArchivo, type Archivo } from "./adjuntos";
import type { Aviso } from "./avisos";
import { MOVIMIENTO_VACIO, type DatosDePersona, type Movimiento } from "./chats";
import type { EstadoDia } from "./dia";
import type { Enviado, Mensaje } from "./delegar";
import type { Robot } from "./robots";
import type { ColumnaId, EntradaHistorial, Etiqueta, Ficha, Persona } from "./tipos";

export const ETIQUETAS_DE_PRUEBA: Etiqueta[] = [
  { id: "etq-ventas", name: "Ventas", color: "#0a84ff" },
  { id: "etq-marketing", name: "Marketing", color: "#bf5af2" },
  { id: "etq-producto", name: "Producto", color: "#30b0c7" },
  { id: "etq-finanzas", name: "Finanzas", color: "#34c759" },
  { id: "etq-operacion", name: "Operación", color: "#ff9f0a" },
];

/** Las personas del prototipo (PEOPLE). Eyder es quien entra en /prueba. */
export const PERSONAS_DE_PRUEBA: Persona[] = [
  { id: "eyder", name: "Eyder" },
  { id: "ana", name: "Ana Ríos" },
  { id: "diego", name: "Diego Lara" },
  { id: "sofia", name: "Sofía Méndez" },
  { id: "luis", name: "Luis Peña" },
];

export const YO_DE_PRUEBA = "eyder";

/** El instante de una hora local de Mérida (UTC−6, sin horario de verano). */
function aLas(fecha: string, hhmm: string): string {
  return new Date(`${fecha}T${hhmm}:00-06:00`).toISOString();
}

/** El n-ésimo día hábil hacia atrás (0 = hoy si es hábil; si no, el último hábil). */
function habilAtras(hoy: string, n: number): string {
  let fecha = hoy;
  let k = 0;
  for (;;) {
    if (esDiaHabil(fecha)) {
      if (k === n) return fecha;
      k++;
    }
    fecha = sumarDias(fecha, -1);
  }
}

interface Semilla {
  title: string;
  col: ColumnaId;
  tag?: string;
  due?: number;
  since?: number;
  done?: string;
  notes?: string;
  from?: string;
  /** Recibida que pide visto bueno. */
  ok?: boolean;
  isNew?: boolean;
  status?: string;
  /** Historial: [texto, días desde hoy, hora local, columna]. Sin él, el estatus queda a las 9:30 del día en que entró. */
  log?: [string, number, string, ColumnaId | null][];
  prog?: number;
}

function semillas(hoy: string): Semilla[] {
  return [
    { col: "inbox", title: "Revisar la propuesta del hotel boutique antes de mandarla", from: "ana", since: -1, tag: "etq-ventas", due: 1, isNew: true },
    { col: "inbox", title: "Aprobar el presupuesto de pauta de diciembre", from: "diego", since: -2, tag: "etq-marketing", due: 0 },
    { col: "todo", title: "Armar caso de éxito para la propuesta", tag: "etq-ventas", due: 1, since: -1, notes: "Incluir resultados y garantía." },
    { col: "todo", title: "Definir oferta de enero: garantía y bonos", tag: "etq-marketing", due: 4, since: -3 },
    { col: "todo", title: "Cotizar licencias de CRM para 2027", tag: "etq-finanzas", due: 9, since: -8 },
    { col: "todo", title: "Agendar sesión de fotos del equipo", tag: "etq-operacion", since: -2 },
    { col: "doing", title: "Flujo de WhatsApp para recuperar leads fríos", tag: "etq-producto", due: 0, since: -2, notes: "Tres mensajes: recordatorio, prueba social y última llamada." },
    {
      col: "doing",
      title: "Recibir el pago de la factura de noviembre",
      tag: "etq-finanzas",
      due: 3,
      since: -2,
      status: "Ya se timbró; en espera del pago",
      log: [
        ["Por timbrar", -2, "10:10", "doing"],
        ["Ya se timbró; en espera del pago", -1, "12:45", "doing"],
      ],
    },
    { col: "doing", title: "Creativos de la campaña de diciembre", tag: "etq-marketing", due: 2, since: -1, prog: 40 },
    {
      col: "doing",
      title: "Onboarding de cliente nuevo: accesos y pixel",
      tag: "etq-operacion",
      due: -1,
      since: -6,
      status: "Falta el acceso al Business Manager del cliente",
    },
    { col: "review", title: "Reporte mensual de pauta de noviembre", tag: "etq-marketing", due: 1, since: -1 },
    {
      col: "review",
      title: "Contrato de iguala: revisión legal",
      tag: "etq-ventas",
      due: 3,
      since: -4,
      status: "En espera del abogado del cliente",
      log: [
        ["Enviado a revisión legal", -4, "10:15", "review"],
        ["En espera del abogado del cliente", -2, "16:40", "review"],
      ],
    },
    { col: "done", title: "Conciliar pagos de noviembre", tag: "etq-finanzas", done: habilAtras(hoy, 0) },
    { col: "done", title: "Actualizar deck de ventas", tag: "etq-ventas", done: habilAtras(hoy, 1) },
    { col: "done", title: "Conectar API de conversiones", tag: "etq-producto", done: habilAtras(hoy, 2) },
  ];
}

const idDe = (i: number) => `prueba-${String(i + 1).padStart(2, "0")}`;

/** El historial de cada ficha con estatus, como en el prototipo. */
function historialDe(s: Semilla, hoy: string, id: string): EntradaHistorial[] {
  if (!s.status) return [];
  const log = s.log ?? [[s.status, s.since ?? 0, "09:30", null]];
  return log.map(([text, dias, hora, col], n) => ({
    id: `${id}-h${n + 1}`,
    kind: "status",
    text,
    progress: null,
    col,
    at: aLas(sumarDias(hoy, dias), hora),
  }));
}

/** De Ana, ya la cerré y pidió visto bueno: «En espera» (docs/02 §29). Va aparte: es la muestra de `/prueba`. */
export function fichaEnEsperaDePrueba(hoy: string): Ficha {
  const dia = habilAtras(hoy, 1);
  return {
    ...fichasDePrueba(hoy)[0],
    id: "prueba-espera",
    col: "done",
    position: 99,
    title: "Cotización del evento de enero",
    dueOn: null,
    prevCol: "doing",
    doneAt: `${dia}T18:00:00.000Z`,
    doneOn: dia,
    sinceOn: dia,
    isNew: false,
    pideOk: true,
    okAt: null,
  };
}

/**
 * Sofía cerró algo suyo y me pide el visto bueno (docs/02 §33): sale en mi «Te toca» de Enviados
 * sin ser mi tarea. Va aparte, como la muestra de «En espera».
 */
export function pedidaDePrueba(hoy: string): { envio: EnvioDePrueba; aviso: Aviso } {
  const base = enviosDePrueba(hoy).find((e) => e.enviado.id === "enviado-4")!;
  const ayer = sumarDias(hoy, -1);
  const id = "pedida-1";
  const title = "Guion del video de fin de año";
  return {
    envio: {
      ...base,
      enviado: { ...base.enviado, id, para: "sofia", title, col: "done", doneOn: ayer, sinceOn: ayer, pideOk: true, okAt: null, pedida: true, tagId: null, notes: "Dos minutos, tono cercano. Cierra con la invitación al evento de enero.", dueOn: null },
      ficha: { ...base.ficha, id, title, sentBy: null },
      mensajes: [],
      leidoHasta: null,
    },
    aviso: { id: "aviso-pedida", tipo: "done", fichaId: id, actor: "sofia", texto: null, aCol: null, at: aLas(hoy, "09:10"), titulo: title, faltaOk: true, pedido: true },
  };
}

export function historialDePrueba(hoy: string): Record<string, EntradaHistorial[]> {
  const todo: Record<string, EntradaHistorial[]> = {};
  semillas(hoy).forEach((s, i) => {
    const h = historialDe(s, hoy, idDe(i));
    if (h.length) todo[idDe(i)] = h;
  });
  return todo;
}

export function fichasDePrueba(hoy: string): Ficha[] {
  const posiciones = new Map<ColumnaId, number>();
  return semillas(hoy).map((s, i) => {
    const position = posiciones.get(s.col) ?? 0;
    posiciones.set(s.col, position + 1);
    const since = s.done ?? sumarDias(hoy, s.since ?? 0);
    return {
      id: idDe(i),
      col: s.col,
      position,
      title: s.title,
      notes: s.notes ?? "",
      tagId: s.tag ?? null,
      recId: null,
      dueOn: s.due === undefined ? null : sumarDias(hoy, s.due),
      prevCol: s.done ? "doing" : null,
      doneAt: s.done ? `${s.done}T18:00:00.000Z` : null,
      doneOn: s.done ?? null,
      sinceOn: since,
      sentBy: s.from ?? null,
      sentAt: s.from ? `${sumarDias(hoy, s.since ?? 0)}T15:00:00.000Z` : null,
      isNew: Boolean(s.isNew),
      statusText: s.status ?? "",
      statusAt: s.status ? historialDe(s, hoy, idDe(i)).at(-1)!.at : null,
      progress: s.prog ?? null,
      progressOn: s.prog === undefined ? null : sumarDias(hoy, -1),
      progressFrom: null,
      progressFromOn: null,
      ...(s.ok ? { pideOk: true, okAt: null } : {}),
    };
  });
}


// ── Fase 4: lo enviado y las conversaciones, como en el prototipo (seed(), s1 a s6) ──

/** Una ficha que Eyder envió, con lo que el remitente ve y su conversación (solo pruebas). */
export interface EnvioDePrueba {
  enviado: Enviado;
  ficha: Ficha;
  mensajes: Mensaje[];
  leidoHasta: string | null;
  /** Hasta dónde leyó la otra persona (para «Visto»). */
  vistoHasta?: string | null;
}

/** La conversación de una ficha recibida (solo pruebas). */
export interface RecibidaDePrueba {
  mensajes: Mensaje[];
  leidoHasta: string | null;
  toque: { por: string; visto: boolean } | null;
}

export function recibidasDePrueba(hoy: string): Record<string, RecibidaDePrueba> {
  return {
    // «Aprobar el presupuesto de pauta de diciembre», de Diego: un mensaje sin leer y un toque de hoy.
    [idDe(1)]: {
      mensajes: [
        { id: "m-02-1", autor: "diego", tipo: "message", texto: "Es para arrancar el lunes. ¿Me confirmas hoy?", at: aLas(sumarDias(hoy, -1), "18:05") },
        { id: "m-02-2", autor: "diego", tipo: "nudge", texto: "", at: aLas(hoy, "08:50") },
      ],
      leidoHasta: null,
      toque: { por: "diego", visto: false },
    },
  };
}

/** `vistoBueno`: el «Reporte de leads» que Diego ya cerró espera mi visto bueno (/prueba?visto). */
export function enviosDePrueba(hoy: string, vistoBueno = false): EnvioDePrueba[] {
  const envio = (
    n: number,
    para: string,
    title: string,
    o: { sent: number; col: ColumnaId; since?: number; done?: number; status?: string; prog?: number; visto: ColumnaId; tag?: string; due?: number; ok?: boolean; notes?: string },
    mensajes: Mensaje[] = [],
    leidoHasta: string | null = null,
    vistoHasta: string | null = null,
  ): EnvioDePrueba => {
    const id = `enviado-${n}`;
    const sinceOn = sumarDias(hoy, o.since ?? o.sent);
    const doneOn = o.done === undefined ? null : sumarDias(hoy, o.done);
    const sentAt = aLas(sumarDias(hoy, o.sent), "10:00");
    const statusAt = o.status ? aLas(sumarDias(hoy, -1), "12:30") : null;
    const enviado: Enviado = {
      id,
      para,
      title,
      col: o.col,
      sinceOn,
      doneOn,
      sentAt,
      statusText: o.status ?? "",
      statusAt,
      progress: o.prog ?? null,
      mensajes: mensajes.filter((m) => m.tipo === "message").length,
      noLeidos: mensajes.filter((m) => m.tipo === "message" && m.autor !== YO_DE_PRUEBA && (!leidoHasta || m.at > leidoHasta)).length,
      toqueDia: null,
      toqueActivo: false,
      vistoCol: o.visto,
      tagId: o.tag ?? null,
      pideOk: o.ok === true,
      okAt: null,
      progressFrom: null,
      progressFromOn: null,
      notes: o.notes ?? "",
      dueOn: o.due === undefined ? null : sumarDias(hoy, o.due),
    };
    const ficha: Ficha = {
      id,
      col: o.col,
      position: 0,
      title,
      notes: o.notes ?? "",
      tagId: o.tag ?? null,
      recId: null,
      dueOn: o.due === undefined ? null : sumarDias(hoy, o.due),
      prevCol: null,
      doneAt: doneOn ? `${doneOn}T18:00:00.000Z` : null,
      doneOn,
      sinceOn,
      sentBy: YO_DE_PRUEBA,
      sentAt,
      isNew: o.col === "inbox",
      statusText: o.status ?? "",
      statusAt,
      progress: o.prog ?? null,
      progressOn: null,
      progressFrom: null,
      progressFromOn: null,
    };
    return { enviado, ficha, mensajes, leidoHasta, vistoHasta };
  };
  const ayer = sumarDias(hoy, -1);
  return [
    envio(1, "ana", "Agendar llamada de seguimiento con el hotel", { sent: -3, col: "inbox", visto: "inbox", tag: "etq-ventas", due: 3, notes: "Confirmar con el hotel la fecha de la llamada y quién asiste de su lado." }),
    envio(
      2,
      "ana",
      "Enviar accesos del pixel al cliente nuevo",
      { sent: -3, col: "doing", since: -1, prog: 60, visto: "doing", tag: "etq-operacion", due: 0 },
      [
        { id: "m-e2-1", autor: YO_DE_PRUEBA, tipo: "message", texto: "¿Cómo vas con esto? El cliente ya preguntó.", at: aLas(ayer, "17:20") },
        { id: "m-e2-2", autor: "ana", tipo: "message", texto: "Hoy queda. Me faltaba el acceso al Business Manager.", at: aLas(hoy, "07:40") },
      ],
      aLas(ayer, "17:20"),
    ),
    envio(3, "diego", "Actualizar copy de los anuncios de diciembre", {
      sent: -4,
      col: "review",
      since: -1,
      status: "Listo el borrador; falta tu visto bueno",
      visto: "review",
      tag: "etq-marketing",
      due: 1,
    }),
    envio(4, "diego", "Reporte de leads de la semana", { sent: -5, col: "done", since: -1, done: -1, visto: "review", tag: "etq-marketing", ok: vistoBueno }),
    envio(
      5,
      "sofia",
      "Probar el flujo de recuperación en WhatsApp",
      { sent: -1, col: "todo", since: 0, visto: "todo", tag: "etq-producto", due: 2 },
      // Lo último es mío y Sofía ya lo vio: «Esperando respuesta», con «Visto».
      [{ id: "m-e5-1", autor: YO_DE_PRUEBA, tipo: "message", texto: "¿Lo pruebas el jueves con dos leads reales?", at: aLas(ayer, "16:10") }],
      aLas(ayer, "16:10"),
      aLas(ayer, "16:45"),
    ),
    envio(6, "luis", "Fotos del equipo: confirmar fecha y lugar", { sent: 0, col: "inbox", visto: "inbox", tag: "etq-operacion" }),
  ];
}

// ── Fase 5: los avisos de la campana, como los calcula el prototipo para Eyder ──
/** `vistoBueno`: el terminado de Diego es «falta tu visto bueno» (/prueba?visto). */
export function avisosDePrueba(hoy: string, vistoBueno = false): Aviso[] {
  const ayer = sumarDias(hoy, -1);
  return [
    { id: "aviso-1", tipo: "nudge", fichaId: idDe(1), actor: "diego", texto: null, aCol: null, at: aLas(hoy, "08:50"), titulo: "Aprobar el presupuesto de pauta de diciembre" },
    { id: "aviso-2", tipo: "new", fichaId: idDe(0), actor: "ana", texto: null, aCol: null, at: aLas(ayer, "10:00"), titulo: "Revisar la propuesta del hotel boutique antes de mandarla" },
    { id: "aviso-3", tipo: "comment", fichaId: idDe(1), actor: "diego", texto: "Es para arrancar el lunes. ¿Me confirmas hoy?", aCol: null, at: aLas(ayer, "18:05"), titulo: "Aprobar el presupuesto de pauta de diciembre" },
    { id: "aviso-4", tipo: "reply", fichaId: "enviado-2", actor: "ana", texto: "Hoy queda. Me faltaba el acceso al Business Manager.", aCol: null, at: aLas(hoy, "07:40"), titulo: "Enviar accesos del pixel al cliente nuevo" },
    { id: "aviso-5", tipo: "done", fichaId: "enviado-4", actor: "diego", texto: null, aCol: null, at: aLas(ayer, "18:00"), titulo: "Reporte de leads de la semana", faltaOk: vistoBueno },
    // Ya leídas (paquete 1, punto 11): los cambios de columna que ya vi en Enviados, como los
    // siembra el prototipo la primera vez (syncFeed).
    ...enviosDePrueba(hoy, vistoBueno)
      .filter((e) => e.enviado.col !== "inbox" && e.enviado.col !== "done" && e.enviado.vistoCol === e.enviado.col)
      .map(
        (e): Aviso => ({
          id: `leido-${e.enviado.id}`,
          tipo: "status",
          fichaId: e.enviado.id,
          actor: e.enviado.para,
          texto: null,
          aCol: e.enviado.col,
          at: e.enviado.sentAt,
          titulo: e.enviado.title,
          leido: true,
        }),
      ),
  ];
}

// ── Fase 6: el día, como en el prototipo (seed()): ayer planeó 3 y cerró 2, dejó para hoy
// «Onboarding de cliente nuevo», y terminó algo los últimos 3 días hábiles. ──
//
// En /prueba, `?dia=` elige cómo empieza el día:
// - «abierto» (sin parámetro): hoy ya se le abrió solo; abajo queda «Empezar mi día».
// - «nuevo»: primera vez del día; «Empezar mi día» se abre solo.
// - «empezado»: plan con lo de Hoy y el reporte de En revisión.
// - «cerrado»: ese mismo plan, ya cerrado.
export type ModoDiaDePrueba = "abierto" | "nuevo" | "empezado" | "cerrado";

export function diaDePrueba(hoy: string, modo: ModoDiaDePrueba = "abierto"): EstadoDia {
  const fichas = fichasDePrueba(hoy);
  const onboarding = fichas.find((f) => f.title.startsWith("Onboarding"))!;
  const delPlan = fichas.filter((f) => f.col === "doing" || f.title.startsWith("Reporte mensual")).map((f) => f.id);
  const base = { dia: hoy, abierto: true, empezado: false, cerrado: false, fichas: [] as string[], planeadas: null, cerradas: null };
  const plan =
    modo === "nuevo"
      ? null
      : modo === "abierto"
        ? base
        : modo === "empezado"
          ? { ...base, empezado: true, fichas: delPlan }
          : { ...base, empezado: true, cerrado: true, fichas: delPlan, planeadas: delPlan.length, cerradas: 0 };
  return {
    plan,
    anterior: { dia: sumarDias(hoy, -1), planeadas: 3, cerradas: 2, dejadas: [onboarding.id] },
    // Días cerrados (la racha, decisión 149): los tres hábiles anteriores y hoy, si ya se cerró.
    actividad: [habilAtras(hoy, 1), habilAtras(hoy, 2), habilAtras(hoy, 3), ...(modo === "cerrado" ? [habilAtras(hoy, 0)] : [])],
  };
}

// ── Un chat por persona (docs/02 §35): lo que se han escrito sin que sea de una ficha ──
export function directosDePrueba(hoy: string): Movimiento[] {
  const ayer = sumarDias(hoy, -1);
  const de = (n: number, otro: string, autor: string, dia: string, hora: string, texto: string, extra: Partial<Movimiento> = {}): Movimiento => ({
    ...MOVIMIENTO_VACIO, id: `directo-${n}`, tipo: "mensaje", otro, autor, texto, at: aLas(dia, hora), ...extra,
  });
  return [
    de(1, "ana", "ana", ayer, "10:05", "Ya hablé con el hotel, les gustó la idea."),
    de(2, "ana", YO_DE_PRUEBA, ayer, "10:08", "Qué bueno. ¿Pidieron algo más?"),
    de(3, "ana", "ana", ayer, "10:09", "Solo que mandemos precios esta semana."),
    de(4, "ana", YO_DE_PRUEBA, ayer, "17:32", "¿Mañana sí hay junta con el hotel?", { claude: true }),
    de(5, "ana", "ana", hoy, "07:52", "Sí, a las 10. ¿Te mando la liga?", { respondeA: "directo-4", sinLeer: true }),
    de(6, "luis", "luis", sumarDias(hoy, -5), "09:30", "Ya quedó tu acceso al sistema."),
  ];
}

/** Mi chat de ejemplo (docs/02 §53). */
export const TEMAS_DE_PRUEBA: Tema[] = ["Casa", "Ideas", "Compras", "Ventas"].map((nombre) => ({ id: `tema-${nombre.toLowerCase()}`, nombre }));

export function notasDePrueba(hoy: string): Movimiento[] {
  const ayer = sumarDias(hoy, -1);
  const de = (n: number, dia: string, hora: string, texto: string, tema: string | null, extra: Partial<Movimiento> = {}): Movimiento => ({
    ...MOVIMIENTO_VACIO, id: `nota-${n}`, tipo: "mensaje", otro: YO_DE_PRUEBA, autor: YO_DE_PRUEBA, texto, at: aLas(dia, hora), tema: tema && `tema-${tema}`, palomeados: [], ...extra,
  });
  const foto = (n: number, dia: string, hora: string, nombre: string, ancho: number, alto: number, tema: string | null) =>
    de(n, dia, hora, "Foto", tema, { archivo: { id: `nota-foto-${n}`, nombre: `${nombre}.jpg`, mime: "image/jpeg", bytes: 245_000, ancho, alto, url: `/fondos/nuevo/${nombre}.jpg`, chica: `/fondos/nuevo/mini-${nombre}.jpg` } });
  return [
    de(1, ayer, "09:10", "El plomero viene el viernes a las 10", "casa"),
    de(2, ayer, "09:11", "Cobra 600 la visita", "casa"),
    foto(3, ayer, "18:40", "tarde", 1600, 1000, "ideas"),
    de(4, ayer, "18:41", "Esta luz para la campaña de enero", "ideas"),
    de(5, hoy, "00:05", "Focos cálidos\nCinta gris\nPilas", "compras", { palomeados: [0] }),
    de(6, hoy, "00:15", "Recibo de luz vence el 6", "casa"),
    foto(7, hoy, "00:20", "ciudad", 1000, 1250, null),
    de(8, hoy, "00:20", "Vista para la portada del hotel", null),
    de(9, hoy, "00:21", "Preguntar precio de la terraza", null),
  ];
}

/** Más gente y más pendientes, para ver Equipo cuando no caben todas (/prueba?muchos). */
export const MAS_PERSONAS: Persona[] = [
  { id: "marta", name: "Marta Gil" },
  { id: "raul", name: "Raúl Cano" },
  { id: "carla", name: "Carla Soto" },
  { id: "ivan", name: "Iván Mora" },
  { id: "nora", name: "Nora Paz" },
];

export function masEnvios(hoy: string): EnvioDePrueba[] {
  const base = enviosDePrueba(hoy)[5];
  const uno = (n: number, para: string, title: string, col: ColumnaId, due: number): EnvioDePrueba => {
    const c = { id: `mas-${n}`, title, col, dueOn: sumarDias(hoy, due), tagId: null };
    return { ...base, enviado: { ...base.enviado, ...c, para }, ficha: { ...base.ficha, ...c } };
  };
  return [
    uno(1, "marta", "Factura de diciembre del estudio", "doing", 0),
    uno(2, "marta", "Cotizar impresión de folletos", "todo", 11),
    uno(3, "raul", "Subir el video a la página", "todo", 3),
    uno(4, "carla", "Reservar el hotel de los ponentes", "doing", 3),
    uno(5, "carla", "Gafetes del evento", "todo", 9),
    uno(6, "ivan", "Quitar accesos de exempleados", "todo", -1),
    uno(7, "nora", "Encuesta de clima", "doing", 8),
  ];
}

/** Cómo se presenta la gente de ejemplo en su perfil (docs/02 §47). */
export const GENTE_DE_PRUEBA: Record<string, DatosDePersona> = {
  ana: { monito: "3-3-10-1-8-0-0-0-7-9-1-0-2-1-0", foto: null, puesto: "Diseño", estado: "Comiendo, regreso a las 3", correo: "ana@ejemplo.mx" },
  diego: { monito: "0-8-0-0-11-1-4-2-1-8-3-2-0-3-0", foto: null, puesto: "Ventas", estado: "", correo: "diego@ejemplo.mx" },
  luis: { monito: "0-1-3-8-13-0-1-1-4-5-1-1-0-4-0", foto: null, puesto: "", estado: "", correo: "luis@ejemplo.mx" },
  sofia: { monito: "1-0-15-12-4-3-0-0-6-1-0-0-3-8-2", foto: "/fondos/nuevo/mini-montana.jpg", puesto: "Producto", estado: "", correo: "sofia@ejemplo.mx" },
};

/** Lo que Ana me mandó, para ver las fotos juntas, el visor y su perfil (/prueba?fotos). */
export function fotosDePrueba(hoy: string): Movimiento[] {
  const de = (n: number, hora: string, archivo: Pick<Archivo, "nombre" | "mime" | "url" | "chica"> & Partial<Archivo>, dia = hoy): Movimiento => ({
    ...MOVIMIENTO_VACIO, id: `foto-${n}`, tipo: "mensaje", otro: "ana", autor: "ana", at: aLas(dia, hora), texto: textoDeArchivo(archivo),
    archivo: { id: `foto-${n}`, bytes: 245_000, ancho: null, alto: null, ...archivo },
  });
  const foto = (n: number, hora: string, nombre: string, ancho: number, alto: number, url = `nuevo/${nombre}`, chica = `nuevo/mini-${nombre}`) =>
    de(n, hora, { nombre: `${nombre}.jpg`, mime: "image/jpeg", url: `/fondos/${url}.jpg`, chica: `/fondos/${chica}.jpg`, ancho, alto });
  return [
    foto(1, "08:01", "ciudad", 2000, 1243),
    foto(2, "08:01", "tarde", 2000, 1333),
    foto(3, "08:01", "silla", 1520, 2688, "silla-vertical-tarde", "suave/silla-vertical-tarde"),
    foto(4, "08:01", "nieve", 2000, 1333),
    foto(5, "08:01", "noche", 2000, 1322),
    { ...de(6, "08:03", { nombre: "Textos de la página.docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", url: "data:application/octet-stream,hola", chica: null }), reacciones: { ana: "👍" } },
  ];
}

/** Dos grupos, y Luis en junta y Sofía en no molestar (docs/02 §57): sale al abrir /prueba a mano o con ?grupos. */
export function gruposDePrueba(ahora: number): { grupos: Grupo[]; lado: Lado; ocupados: Record<string, Ocupado> } {
  const media = 30 * 60_000;
  return {
    grupos: [
      { id: "g-hotel", nombre: "Hotel Casona", miembros: ["ana", "diego", "luis", YO_DE_PRUEBA] },
      { id: "g-enero", nombre: "Campaña enero", miembros: ["sofia", "ana", YO_DE_PRUEBA] },
    ],
    lado: { fijos: ["g-hotel"], callados: [], calmaHasta: null },
    // A la siguiente media hora, con al menos 15 minutos por delante.
    ocupados: { luis: { que: "junta", hasta: new Date(Math.ceil((ahora + media / 2) / media) * media).toISOString() }, sofia: { que: "calma", hasta: new Date(Math.ceil((ahora + 2 * media) / media) * media).toISOString() } },
  };
}
/** Una cita de Ana y otra de Luis, y un pendiente del que me puso al tanto (docs/02 §66 y §67): a mano o con ?tarjetas. */
export function tarjetasDePrueba(hoy: string): Movimiento[] {
  const de = (n: number, autor: string, hora: string, texto: string, extra: Partial<Movimiento>, dia = hoy): Movimiento => ({ ...MOVIMIENTO_VACIO, id: `tarjeta-${n}`, tipo: "mensaje", otro: autor, autor, texto, at: aLas(dia, hora), sinLeer: true, ...extra });
  const cita = (titulo: string, dia: string, de: string, a: string): Cita => ({ titulo, inicia: aLas(dia, de), termina: aLas(dia, a), todo: false, repite: false, cancelada: false });
  const [junta, arranque] = ["Revisar propuesta con el hotel", "Arranque de enero"];
  return [
    de(1, "ana", "08:10", `Te invité a una cita: ${junta}`, { cita: cita(junta, sumarDias(hoy, 1), "10:00", "11:00") }),
    de(2, "luis", "08:30", `Te invité a una cita: ${arranque}`, { cita: { ...cita(arranque, sumarDias(hoy, 3), "09:00", "09:30"), repite: true } }),
    de(3, "luis", "08:34", "Para que estés al tanto: Cambiar el servidor de correo", { copia: { id: "copia-1", titulo: "Cambiar el servidor de correo", notas: "Se hace en la noche para que nadie se quede sin correo.", vence: sumarDias(hoy, 4), para: "diego", col: "doing", avance: 40 } }),
  ];
}
/** Uno que ya escribe en un grupo y otro recién creado, para meterlo. */
export const ROBOTS_DE_PRUEBA: Robot[] = [
  { id: "r-leads", nombre: "Leads", pinta: "0-0-0-1-1", de: YO_DE_PRUEBA, grupos: ["g-enero"], secreto: "1".repeat(64) },
  { id: "r-pauta", nombre: "Pauta del día", pinta: "4-4-6-0-0", de: YO_DE_PRUEBA, grupos: [], secreto: "2".repeat(64) },
];
export function mensajesDeRobots(hoy: string): Movimiento[] {
  const de = (n: number, hora: string, texto: string): Movimiento => ({ ...MOVIMIENTO_VACIO, id: `robot-${n}`, tipo: "mensaje", otro: "g-enero", autor: "r-leads", texto, at: aLas(hoy, hora), sinLeer: true });
  return [
    de(1, "09:05", "Lead nuevo: Carla Medina\nBoda, 120 personas, 20 de febrero\nPide una llamada hoy a las 6"),
    de(2, "09:40", "Lead nuevo: Raúl Ortega\nReunión, 30 personas, 11 de enero\nSolo quiere el precio"),
  ];
}
export function mensajesDeGrupos(hoy: string): Movimiento[] {
  const ayer = sumarDias(hoy, -1);
  const de = (n: number, otro: string, autor: string, dia: string, hora: string, texto: string, extra: Partial<Movimiento> = {}): Movimiento => ({
    ...MOVIMIENTO_VACIO, id: `grupo-${n}`, tipo: "mensaje", otro, autor, texto, at: aLas(dia, hora), ...extra,
  });
  return [
    de(1, "g-hotel", "ana", ayer, "09:00", "", { tipo: "grupo", hecho: { que: "creo" } }),
    de(2, "g-hotel", "ana", ayer, "09:02", "Les paso las fotos de la terraza al rato"),
    de(3, "g-hotel", "diego", ayer, "09:10", "Yo armo los precios con eso"),
    de(4, "g-hotel", YO_DE_PRUEBA, ayer, "09:14", "Va, las necesito antes de la 1"),
    de(5, "g-hotel", "ana", hoy, "08:05", "Ya quedaron las fotos"),
    de(6, "g-hotel", "ana", hoy, "08:05", "Son 12, escojan 4", { reacciones: { luis: "👍", diego: "👍" } }),
    de(7, "g-hotel", "diego", hoy, "08:20", "@Eyder me faltan los precios del salón, ¿los tienes?", { sinLeer: true }),
    de(8, "g-enero", YO_DE_PRUEBA, ayer, "11:00", "", { tipo: "grupo", hecho: { que: "creo" } }),
    de(9, "g-enero", "sofia", ayer, "11:20", "Subí la primera versión"),
    de(10, "g-enero", YO_DE_PRUEBA, ayer, "11:31", "Mañana la reviso"),
  ];
}
