// El día (docs/02, secciones 8 a 13): empezar, cómo cuenta, cerrar, racha, celebraciones y
// concentración. Funciones puras con «hoy» y la hora del usuario como parámetros.

import { diaLocal, diasEntre, esDiaHabil, haceCuanto, sumarDias, vencimiento } from "@/lib/tiempo/tiempo";
import type { Aviso } from "./avisos";
import type { Enviado } from "./delegar";
import { columna, COLUMNAS, type Ficha } from "./tipos";

/** El plan del día (public.day_plans y sus fichas). */
export interface PlanDelDia {
  dia: string;
  /** Ya se le abrió solo hoy (aunque dijera «Ahora no»). */
  abierto: boolean;
  empezado: boolean;
  cerrado: boolean;
  fichas: string[];
  /** Al cerrar: cerradas de planeadas. */
  planeadas: number | null;
  cerradas: number | null;
}

/** El último día cerrado antes de hoy: para el número objetivo y «Ayer planeaste…». */
export interface DiaCerrado {
  dia: string;
  planeadas: number;
  cerradas: number;
  /** Las que se dejaron para hoy («Mañana»): salen primero. */
  dejadas: string[];
}

// ── 8. Empezar el día ────────────────────────────────────────────

/**
 * Número objetivo: 3 por defecto. Si hay un día anterior cerrado: si cerraste todo lo planeado,
 * el mismo número; si no, lo que cerraste + 1 (mínimo 2). Siempre entre 1 y 5.
 */
export function numeroObjetivo(anterior: Pick<DiaCerrado, "planeadas" | "cerradas"> | null): number {
  if (!anterior) return 3;
  const n = anterior.cerradas >= anterior.planeadas ? anterior.planeadas : Math.max(2, anterior.cerradas + 1);
  return Math.max(1, Math.min(5, n));
}

export interface Candidato {
  ficha: Ficha;
  puntaje: number;
  /** El texto bajo la ficha. */
  motivo: string;
  /** El motivo va en rojo (vencida). */
  vencida: boolean;
}

interface Contexto {
  hoy: string;
  zona: string;
  /** Las que se dejaron para hoy al cerrar el día anterior. */
  dejadas: ReadonlySet<string>;
  nombre: (id: string) => string;
}

const primerNombre = (n: string) => n.split(" ")[0] ?? n;

/** Puntaje y motivo de una ficha (se aplica la primera condición que se cumpla). */
export function puntuar(f: Ficha, c: Contexto): Candidato {
  const dias = f.dueOn ? diasEntre(c.hoy, f.dueOn) : null;
  const edad = diasEntre(f.sinceOn, c.hoy);
  const r = (puntaje: number, motivo: string, vencida = false): Candidato => ({ ficha: f, puntaje, motivo, vencida });
  if (c.dejadas.has(f.id)) return r(100, "Lo dejaste para hoy");
  if (dias !== null && dias < 0) return r(90, vencimiento(f.dueOn!, c.hoy).texto, true);
  if (dias === 0) return r(80, "Vence hoy");
  if (f.col === "inbox") {
    const cuando = f.sentAt ? ` ${haceCuanto(diaLocal(c.zona, new Date(f.sentAt)), c.hoy)}` : "";
    return r(70, `Te lo envió ${primerNombre(c.nombre(f.sentBy ?? ""))}${cuando}`);
  }
  if ((f.col === "doing" || f.col === "review") && edad >= 4) {
    return r(60, f.col === "doing" ? `Lleva ${edad} días en Hoy sin cerrarse` : `${edad} días en ${columna(f.col).nombre}`);
  }
  if (f.col === "todo" && edad >= 7) return r(55, `${edad} días sin moverse`);
  if (dias === 1) return r(30, "Vence mañana");
  return r(0, columna(f.col).nombre);
}

export interface Propuesta {
  n: number;
  /** «Ya traes en Hoy»: marcadas. */
  enHoy: Candidato[];
  /** «Te sugiero agregar». */
  sugeridas: Candidato[];
  /** «Ver los otros N». */
  otras: Candidato[];
  /** Las que salen marcadas. */
  marcadas: Set<string>;
}

/**
 * Lo que propone «Empezar mi día»: lo que ya traes en Hoy (marcado), sugerencias con puntaje
 * mayor a 0 hasta max(3, 6 − las de Hoy), y se premarcan solo las que completan n.
 * Las de Hecho no participan.
 */
export function proponerDia(fichas: readonly Ficha[], c: Contexto, anterior: DiaCerrado | null, adelantar = false): Propuesta {
  const orden = (f: Ficha) => COLUMNAS.findIndex((x) => x.id === f.col) * 1e9 + f.position;
  const todas = fichas
    .filter((f) => f.col !== "done")
    .sort((a, b) => orden(a) - orden(b))
    .map((f) => puntuar(f, c));
  // Lo de Hoy también va por puntaje («Lo dejaste para hoy» primero), como en el prototipo.
  const enHoy = todas.filter((x) => x.ficha.col === "doing").sort((a, b) => b.puntaje - a.puntaje);
  const resto = todas.filter((x) => x.ficha.col !== "doing").sort((a, b) => b.puntaje - a.puntaje);
  const sugeridas = resto.filter((x) => x.puntaje > 0).slice(0, Math.max(3, 6 - enHoy.length));
  const otras = resto.filter((x) => !sugeridas.includes(x));
  const n = numeroObjetivo(anterior);
  // Al adelantar con el plan ya cumplido no se premarca nada nuevo: tú decides si entra algo más.
  const agregar = adelantar ? 0 : Math.min(sugeridas.length, Math.max(0, n - enHoy.length));
  const marcadas = new Set([...enHoy.map((x) => x.ficha.id), ...sugeridas.slice(0, agregar).map((x) => x.ficha.id)]);
  return { n, enHoy, sugeridas, otras, marcadas };
}

/** «Ayer planeaste 3 y cerraste 2. Ya traes 4 en Hoy. Decide qué sigue y qué agregas…». */
export function resumenParaEmpezar(p: Propuesta, anterior: DiaCerrado | null, hoy: string): string {
  const antes = anterior
    ? `${anterior.dia === sumarDias(hoy, -1) ? "Ayer" : "La última vez"} planeaste ${anterior.planeadas} y cerraste ${anterior.cerradas}. `
    : "";
  if (p.enHoy.length) return `${antes}Ya traes ${p.enHoy.length} en Hoy. Decide qué sigue y qué agregas: lo marcado es el total de tu día.`;
  const agregadas = [...p.marcadas].length;
  return `${antes}Elige lo que sí quieres cerrar hoy${p.sugeridas.length ? `; ya te marqué ${agregadas} por donde yo empezaría.` : `. Con ${p.n} vas bien.`}`;
}

/** El botón: «Empezar mi día con N»; con cero, «Elige al menos uno» (deshabilitado). */
export function botonEmpezar(marcadas: number, adelantar = false): { texto: string; activo: boolean; aviso: string } {
  return {
    texto: marcadas ? (adelantar ? "Agregar a mi día" : `Empezar mi día con ${marcadas}`) : "Elige al menos uno",
    activo: marcadas > 0,
    aviso: marcadas > 5 ? "Más de 5 suele ser demasiado para un solo día." : "",
  };
}

/** «Plan listo: 4 para hoy · 1 regresó a Por hacer». */
export function avisoPlanListo(planeadas: number, regresaron: number): string {
  return `Plan listo: ${planeadas} para hoy${regresaron ? ` · ${regresaron} ${regresaron === 1 ? "regresó" : "regresaron"} a Por hacer` : ""}`;
}

// ── 9. Cómo cuenta el día ────────────────────────────────────────

export interface Conteo {
  conPlan: boolean;
  planeadas: number;
  /** Del plan: en Hecho, con avance que subió hoy o que hoy pasó a En revisión. */
  cerradas: number;
  /** Terminadas hoy (todo el tablero). */
  hechasHoy: number;
  /** Terminadas hoy que no estaban en el plan. */
  fuera: number;
  /** Lo que le falta al tablero (todo menos Hecho). */
  pendientes: number;
  total: number;
}

/**
 * Una ficha del plan cuenta para el día si está en Hecho, si su avance subió hoy o si hoy pasó
 * a En revisión (paquete 1, punto 14). Igual que public.cerrar_dia.
 */
export function cuentaParaElDia(f: Pick<Ficha, "col" | "progressOn" | "sinceOn">, hoy: string): boolean {
  return f.col === "done" || f.progressOn === hoy || (f.col === "review" && f.sinceOn === hoy);
}

/** Sobre todo el tablero, nunca sobre lo filtrado. */
export function contarDia(fichas: readonly Ficha[], plan: PlanDelDia | null, hoy: string): Conteo {
  const enPlan = new Set(plan && plan.dia === hoy && plan.empezado ? plan.fichas : []);
  const delPlan = fichas.filter((f) => enPlan.has(f.id));
  const hechasHoy = fichas.filter((f) => f.col === "done" && f.doneOn === hoy);
  return {
    conPlan: delPlan.length > 0,
    planeadas: delPlan.length,
    cerradas: delPlan.filter((f) => cuentaParaElDia(f, hoy)).length,
    hechasHoy: hechasHoy.length,
    fuera: hechasHoy.filter((f) => !enPlan.has(f.id)).length,
    pendientes: fichas.filter((f) => f.col !== "done").length,
    total: fichas.length,
  };
}

/** El anillo «Hoy»: con plan, «2/4»; sin plan, cuántas terminaste hoy. */
export function anilloHoy(c: Conteo): { valor: string; fraccion: number; etiqueta: string } {
  if (c.conPlan) {
    return {
      valor: `${c.cerradas}/${c.planeadas}`,
      fraccion: c.cerradas / c.planeadas,
      etiqueta: `Plan de hoy: ${c.cerradas} de ${c.planeadas} hechos, con avance o ya en manos de alguien más`,
    };
  }
  return { valor: String(c.hechasHoy), fraccion: Math.min(1, c.hechasHoy / 3), etiqueta: `Hechos hoy: ${c.hechasHoy}. Aún sin plan del día` };
}

// ── 10. Cerrar el día ────────────────────────────────────────────

export const HORA_DE_CIERRE = 17 * 60;

/** El veredicto al cerrar el día: no adula (paquete 1, punto 14). */
export function veredictoDeCierre(c: Pick<Conteo, "planeadas" | "cerradas">): string {
  const fraccion = c.planeadas ? c.cerradas / c.planeadas : 0;
  if (c.cerradas >= c.planeadas) return "Día redondo: cerraste todo lo que te propusiste.";
  if (fraccion >= 0.6) return `Buen día: ${c.cerradas} de ${c.planeadas}. Decide abajo qué haces con lo que faltó.`;
  if (c.cerradas > 0) return `Día a medias: ${c.cerradas} de ${c.planeadas}. Mañana planea menos o arranca por lo rápido.`;
  return "Hoy no salió nada del plan. Un día pasa; que no se vuelva costumbre.";
}

/** La racha al cerrar: desde 3 días; con menos, nada. */
export function rachaAlCerrar(racha: number): string {
  if (racha >= 7) return `Llevas ${racha} días seguidos: estás en llamas.`;
  if (racha >= 5) return `Racha de ${racha} días: ya estás en rojo, no la sueltes.`;
  if (racha >= 3) return `${5 - racha === 1 ? "Te falta 1 día" : `Te faltan ${5 - racha} días`} para la racha de 5.`;
  return "";
}

/** El mensaje al cerrar el día: el veredicto y, si aplica, la racha. */
export function lineaDeCierre(c: Pick<Conteo, "planeadas" | "cerradas">, racha = 0): string {
  const r = rachaAlCerrar(racha);
  return `${veredictoDeCierre(c)}${r ? ` ${r}` : ""}`;
}

// ── Ritmo: el plan contra el reloj (paquete 1, punto 14) ──

/** La jornada empieza a las 9:00; termina a la hora de cierre. */
export const INICIO_DE_JORNADA = 9 * 60;

/** Los dos cortes del día, en minutos, con su nombre. */
export const CORTES: readonly (readonly [minuto: number, nombre: string])[] = [
  [12 * 60, "mediodía"],
  [15 * 60, "las 3"],
];

/**
 * ¿Vas atrás? Con el día empezado y sin cerrar, entre las 9:00 y las 17:00 y con el plan sin
 * cumplir: vas atrás si llevas menos de lo que toca a esta hora (la parte entera de lo planeado
 * por la fracción de jornada que ya pasó). Fuera de eso, nulo: no se dice nada.
 */
export function ritmo(
  c: Pick<Conteo, "conPlan" | "planeadas" | "cerradas">,
  cerrado: boolean,
  minutos: number,
  cierre = HORA_DE_CIERRE,
): { atras: boolean } | null {
  if (!c.conPlan || cerrado || minutos < INICIO_DE_JORNADA || minutos >= cierre || c.cerradas >= c.planeadas) return null;
  return { atras: c.cerradas < Math.floor((c.planeadas * (minutos - INICIO_DE_JORNADA)) / (cierre - INICIO_DE_JORNADA)) };
}

/**
 * El corte que toca avisar ahora: durante la hora que sigue a cada corte, una vez cada uno.
 * `avisados` son los cortes de hoy que ya se dijeron.
 */
export function corteQueToca(minutos: number, avisados: readonly number[]): { minuto: number; nombre: string } | null {
  for (const [minuto, nombre] of CORTES) {
    if (minutos >= minuto && minutos < minuto + 60 && !avisados.includes(minuto)) return { minuto, nombre };
  }
  return null;
}

/** «Corte de mediodía: llevas 1 de 4. Vas atrás.» Con el plan cumplido no se dice nada. */
export function avisoDeCorte(
  nombre: string,
  c: Pick<Conteo, "conPlan" | "planeadas" | "cerradas">,
  cerrado: boolean,
  minutos: number,
): string | null {
  if (!c.conPlan || cerrado || c.cerradas >= c.planeadas) return null;
  return `Corte de ${nombre}: llevas ${c.cerradas} de ${c.planeadas}. ${ritmo(c, cerrado, minutos)?.atras ? "Vas atrás." : "Vas bien."}`;
}

export const TITULO_ADELANTAR = "Plan cumplido";
export const RESUMEN_ADELANTAR = "Terminaste antes de las 5. Si quieres adelantar, elige qué más entra hoy; si no, déjalo así.";

/**
 * El plan después de «adelantar algo»: lo elegido, más lo del plan anterior que ya no está en
 * Recibidos, Por hacer ni Hoy (lo cerrado o en revisión se queda en la cuenta). Igual que
 * public.adelantar_dia.
 */
export function planAlAdelantar(planAnterior: readonly string[], elegidas: readonly string[], fichasAntes: readonly Ficha[]): string[] {
  const porId = new Map(fichasAntes.map((f) => [f.id, f]));
  const quedan = planAnterior.filter((id) => {
    const f = porId.get(id);
    return !elegidas.includes(id) && f && f.col !== "doing" && f.col !== "todo" && f.col !== "inbox";
  });
  return [...elegidas, ...quedan];
}

/** «de tu plan · y 1 más fuera del plan» (el número grande va aparte: «2 de 4»). */
export function marcadorDeCierre(c: Conteo): { numero: string; detalle: string } {
  return { numero: `${c.cerradas} de ${c.planeadas}`, detalle: `de tu plan${c.fuera ? ` · y ${c.fuera} más fuera del plan` : ""}` };
}

/** Lo que va junto al título de una ficha no terminada: «· 55% (avanzó hoy)». */
export function avanceAlCerrar(f: Ficha, hoy: string): string {
  if (f.col === "done" || f.progress === null) return "";
  return ` · ${f.progress}%${f.progressOn === hoy ? " (avanzó hoy)" : ""}`;
}

/** «Para mañana»: hasta 3 consejos, en este orden (docs/02, sección 10). */
export function consejos(
  fichas: readonly Ficha[],
  c: Conteo,
  ctx: { hoy: string; zona: string; racha: number; enviados: readonly Enviado[]; nombre: (id: string) => string },
): string[] {
  const salida: string[] = [];
  const faltan = c.planeadas - c.cerradas;
  if (faltan <= 0) {
    salida.push(`Cerraste todo lo que te propusiste. Mañana repite la dosis${c.planeadas < 5 ? ` o súbele a ${c.planeadas + 1} si traes aire.` : "."}`);
  } else if (c.cerradas * 2 >= c.planeadas) {
    salida.push(`Te quedaste a ${faltan} de cerrar el plan. Mañana empieza por lo que quedó, antes que cualquier otra cosa.`);
  } else {
    salida.push(
      `Planeaste ${c.planeadas} y cerraste ${c.cerradas}. Mañana elige ${Math.max(1, c.cerradas + 1)}: pesa más cerrar todo lo planeado que planear mucho.`,
    );
  }
  const atorada = fichas
    .filter((f) => (f.col === "doing" || f.col === "review") && diasEntre(f.sinceOn, ctx.hoy) >= 4)
    .sort((a, b) => diasEntre(b.sinceOn, ctx.hoy) - diasEntre(a.sinceOn, ctx.hoy))[0];
  if (atorada) {
    const dias = diasEntre(atorada.sinceOn, ctx.hoy);
    salida.push(
      `"${atorada.title}" lleva ${dias} días en ${atorada.col === "doing" ? "tu Hoy" : columna(atorada.col).nombre}. Pártelo en un paso que sí puedas cerrar mañana.`,
    );
  }
  const sinAcomodar = ctx.enviados
    .filter((e) => e.col === "inbox")
    .map((e) => ({ e, dias: diasEntre(diaLocal(ctx.zona, new Date(e.sentAt)), ctx.hoy) }))
    .filter((x) => x.dias >= 2)
    .sort((a, b) => b.dias - a.dias)[0];
  if (sinAcomodar) {
    salida.push(
      `${primerNombre(ctx.nombre(sinAcomodar.e.para))} no ha revisado "${sinAcomodar.e.title}" desde hace ${sinAcomodar.dias} días. Vale un mensaje.`,
    );
  }
  const recibidos = fichas.filter((f) => f.col === "inbox").length;
  if (recibidos) salida.push(`Tienes ${recibidos} en Recibidos sin acomodar. Decide temprano: lo haces, lo agendas o lo regresas.`);
  if (c.fuera > 0) salida.push(`Además cerraste ${c.fuera} fuera del plan. Si eran urgentes, bien; si no, te jalaron de lo importante.`);
  if (ctx.racha >= 3) salida.push(`Llevas ${ctx.racha} días seguidos cerrando algo. Esa constancia vale más que un día heroico.`);
  return salida.slice(0, 3);
}

// ── Pie de página (docs/03) ──────────────────────────────────────

/**
 * Apagados por ahora (decisión 145): «Plan cumplido · adelantar algo», y el ritmo («Vas atrás» y
 * los avisos de las 12:00 y las 15:00). Las reglas y la base se quedan; se prenden aquí.
 */
export const ADELANTAR_ACTIVO: boolean = false;
export const RITMO_ACTIVO: boolean = false;

export type EstadoPie =
  | { tipo: "empezar" }
  | { tipo: "adelantar" }
  | { tipo: "reloj" }
  | { tipo: "cerrar" }
  | { tipo: "cerrado"; texto: string }
  | { tipo: "vacio"; texto: string };

/**
 * Día sin empezar: «Empezar mi día» (a cualquier hora). Empezado antes de las 17:00: solo el
 * reloj; con el plan ya cumplido, «Plan cumplido · adelantar algo» (paquete 1, punto 14).
 * Desde las 17:00: «Cerrar mi día». Cerrado: «Día cerrado · 2 de 4». Sin pendientes:
 * «Todo hecho» o «Sin pendientes».
 */
export function estadoDelPie(plan: PlanDelDia | null, hoy: string, c: Conteo, minutos: number, cierre = HORA_DE_CIERRE): EstadoPie {
  const deHoy = plan && plan.dia === hoy ? plan : null;
  if (deHoy?.cerrado) return { tipo: "cerrado", texto: `Día cerrado · ${deHoy.cerradas ?? c.cerradas} de ${deHoy.planeadas ?? c.planeadas}` };
  if (deHoy?.empezado) {
    if (minutos >= cierre) return { tipo: "cerrar" };
    return ADELANTAR_ACTIVO && c.conPlan && c.cerradas >= c.planeadas ? { tipo: "adelantar" } : { tipo: "reloj" };
  }
  if (!c.pendientes) return { tipo: "vacio", texto: c.total ? "Todo hecho" : "Sin pendientes" };
  return { tipo: "empezar" };
}

// ── 11. Racha ────────────────────────────────────────────────────

export interface Racha {
  dias: number;
  /** Roja con 5 o más. */
  roja: boolean;
  /** Los 5 puntitos de lunes a viernes de la semana en curso. */
  semana: { encendido: boolean; hoy: boolean }[];
}

/**
 * Días hábiles seguidos en que cerraste tu día (decisión 149; antes, días con actividad). Los
 * fines de semana no suman ni rompen; si hoy es hábil y aún no cierras, se cuenta desde el hábil
 * anterior. `actividad` son los días cerrados.
 */
export function calcularRacha(actividad: ReadonlySet<string>, hoy: string): Racha {
  let dias = 0;
  for (let i = 0; i < 120; i++) {
    const d = sumarDias(hoy, -i);
    if (!esDiaHabil(d)) continue;
    if (actividad.has(d)) dias++;
    else if (i === 0) continue;
    else break;
  }
  const roja = dias >= 5;
  const dow = new Date(`${hoy}T00:00:00Z`).getUTCDay();
  const lunes = sumarDias(hoy, -((dow + 6) % 7));
  const semana = [0, 1, 2, 3, 4].map((k) => {
    const d = sumarDias(lunes, k);
    return { encendido: roja || actividad.has(d), hoy: d === hoy };
  });
  return { dias, roja, semana };
}

export function textoRacha(dias: number): string {
  return `${dias} ${dias === 1 ? "día" : "días"}`;
}

/** «Cómo vas» (decisión 169): el avance de hoy y la racha, para la foto y el menú del teléfono. */
export function comoVas(c: Conteo, dias: number): { fraccion: number; hoy: string; racha: string } {
  const hoy = c.conPlan ? `${c.cerradas} de ${c.planeadas} hoy` : `${c.hechasHoy} ${c.hechasHoy === 1 ? "hecho" : "hechos"} hoy`;
  return { fraccion: Math.max(0, Math.min(1, anilloHoy(c).fraccion)), hoy, racha: `Racha de ${textoRacha(dias)}` };
}

// ── 12. Celebraciones ────────────────────────────────────────────

/**
 * Después de terminar algo (o subir un avance): la celebración que toca. Grande si se cumplió
 * el plan, se limpió el tablero o la racha llegó a 5 por primera vez.
 */
export function celebracion(
  antes: { conteo: Conteo; racha: number },
  despues: { conteo: Conteo; racha: number },
  terminoAlgo: boolean,
): { grande: boolean; texto: string } | null {
  if (despues.racha >= 5 && antes.racha < 5) return { grande: true, texto: "5 días en racha" };
  if (terminoAlgo && despues.conteo.pendientes === 0 && despues.conteo.total > 0) return { grande: true, texto: "Todo hecho. Tablero limpio." };
  const c = despues.conteo;
  if (c.conPlan && c.cerradas >= c.planeadas && antes.conteo.cerradas < antes.conteo.planeadas) return { grande: true, texto: "Plan de hoy cumplido" };
  if (terminoAlgo) return { grande: false, texto: "Marcado como hecho" };
  return null;
}

// ── 13. Modo concentración ───────────────────────────────────────

/** En concentración la campana solo deja pasar los toques; lo demás espera. */
export function avisosEnConcentracion(avisos: readonly Aviso[], concentrado: boolean): { visibles: Aviso[]; esperan: number } {
  if (!concentrado) return { visibles: [...avisos], esperan: 0 };
  const visibles = avisos.filter((a) => a.tipo === "nudge");
  return { visibles, esperan: avisos.length - visibles.length };
}

export function textoEsperan(esperan: number): string {
  return `En concentración solo pasan los toques.${esperan ? ` ${esperan} ${esperan === 1 ? "aviso te espera" : "avisos te esperan"} al salir.` : ""}`;
}

// ── Aplicar el plan al tablero (lo mismo que public.empezar_dia, para verlo al instante) ──

/**
 * Lo elegido que estaba en Recibidos o Por hacer brinca al final de Hoy (en el orden elegido);
 * lo de En revisión se queda; lo que estaba en Hoy y no se eligió regresa arriba de Por hacer.
 */
export function aplicarPlan(
  fichas: readonly Ficha[],
  elegidas: readonly string[],
  hoy: string,
): { fichas: Ficha[]; aHoy: number; regresaron: number } {
  const porId = new Map(fichas.map((f) => [f.id, { ...f }]));
  const enCol = (col: Ficha["col"]) => [...porId.values()].filter((f) => f.col === col).sort((a, b) => a.position - b.position);
  let maximo = enCol("doing").reduce((m, f) => Math.max(m, f.position), 0);
  let aHoy = 0;
  for (const id of elegidas) {
    const f = porId.get(id);
    if (!f || (f.col !== "inbox" && f.col !== "todo")) continue;
    maximo += 1;
    porId.set(id, { ...f, col: "doing", position: maximo, sinceOn: hoy, isNew: false });
    aHoy++;
  }
  let minimo = enCol("todo").reduce((m, f) => Math.min(m, f.position), 0);
  let regresaron = 0;
  const elegidasSet = new Set(elegidas);
  for (const f of enCol("doing").reverse()) {
    if (elegidasSet.has(f.id)) continue;
    minimo -= 1;
    porId.set(f.id, { ...f, col: "todo", position: minimo, sinceOn: hoy });
    regresaron++;
  }
  return { fichas: [...porId.values()], aHoy, regresaron };
}

/** Lo que el tablero necesita saber del día al cargar. */
export interface EstadoDia {
  plan: PlanDelDia | null;
  anterior: DiaCerrado | null;
  /** Días cerrados, para la racha (decisión 149). */
  actividad: string[];
}

export const SIN_DIA: EstadoDia = { plan: null, anterior: null, actividad: [] };
