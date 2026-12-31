// El calendario y el tiempo apartado (docs/02, sección 54). Funciones puras. Un evento vive en un día
// local y va de un minuto a otro, contados desde la medianoche.

import { diasEntre, sumarDias } from "@/lib/tiempo/tiempo";

/** Un rato que aparté para un pendiente. */
export interface Bloque {
  fichaId: string;
  dia: string;
  de: number;
  a: number;
}

const esMinuto = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 1440;
/** Lo que llega del navegador. */
export function esBloque(b: unknown): b is Bloque {
  const x = b as Bloque | null;
  return typeof x === "object" && x !== null && typeof x.dia === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.dia) && !Number.isNaN(Date.parse(x.dia)) && esMinuto(x.de) && esMinuto(x.a) && x.de < x.a;
}

export interface Evento {
  id: string;
  dia: string;
  de: number;
  a: number;
  titulo: string;
  /** El color es señal: de qué calendario viene. */
  color: string;
  /** Su calendario. Lo apartado no lleva. */
  cal?: string;
  /** Si es tiempo apartado, para qué pendiente. */
  fichaId?: string;
  /** De todo el día: se ve, pero no tiene hora ni ocupa el día. */
  todo?: true;
  /** Marcada como «Disponible»: no choca con nada. */
  libre?: true;
  /** La de la videollamada. */
  liga?: string;
  /** Para cambiarla en su calendario. */
  url?: string;
  detalle?: Detalle;
}
export interface Invitado {
  nombre: string;
  correo?: string;
  va: "si" | "no" | "talvez" | "sin";
  yo?: true;
  organiza?: true;
  opcional?: true;
  /** Lo que escribió al responder. */
  dice?: string;
}
/** Lo demás que se sabe de una junta. */
export interface Detalle {
  lugar?: string;
  /** La descripción, en texto. */
  notas?: string;
  organiza?: string;
  invitados?: Invitado[];
  /** Cuántos invitados más no caben en la lista. */
  faltan?: number;
  archivos?: { nombre: string; url: string }[];
  /** Para entrar por teléfono. */
  telefono?: { dice: string; marcar: string; pin?: string };
  /** La de la videollamada. */
  clave?: string;
  /** Minutos antes en que avisa su calendario. */
  avisos?: number[];
  repite?: true;
  privada?: true;
  porConfirmar?: true;
  /** Si dura más de un día, de cuándo a cuándo. */
  dura?: { del: string; de: number; al: string; a: number };
}
export const COLOR_APARTADO = "#7db7ff";

/** Una cuenta conectada. */
export interface Cuenta {
  id: string;
  correo: string;
  /** Su calendario dejó de dar permiso: hay que volver a conectarla. */
  falla: boolean;
  /** En ella se guarda lo que aparto. */
  guarda: boolean;
}
/** Lo que llega de los calendarios conectados. */
export interface Agenda {
  /** Se pueden conectar calendarios. */
  ofrece: boolean;
  cuentas: Cuenta[];
  /** `principal`: el mío de esa cuenta; los demás pueden ser de otra persona o del equipo. */
  calendarios: { id: string; nombre: string; color: string; principal?: true }[];
  eventos: Evento[];
  apartados: Bloque[];
}

/** Un rato en que estoy ocupado: de qué hora a qué hora, en minutos del día. `solo`: lo aparté. */
export interface RatoOcupado {
  que: "junta" | "solo";
  de: number;
  a: number;
}

/**
 * Los ratos ocupados de un día. Lo de todo el día, lo que marqué como disponible y a lo que dije que no,
 * no cuenta. Es lo que ve el equipo: solo las horas.
 */
export function ratosOcupados(juntas: readonly Evento[], bloques: readonly Bloque[], dia: string): RatoOcupado[] {
  const sirve = (x: { dia: string; de: number; a: number }) => x.dia === dia && x.a > x.de;
  return [
    ...juntas.filter((e) => sirve(e) && !e.todo && !e.libre && !e.detalle?.invitados?.some((i) => i.yo && i.va === "no")).map((e): RatoOcupado => ({ que: e.fichaId ? "solo" : "junta", de: e.de, a: e.a })),
    ...bloques.filter(sirve).map((b): RatoOcupado => ({ que: "solo", de: b.de, a: b.a })),
  ];
}

/** En qué estoy ahora. La junta manda; si se enciman dos, la que termina después. */
export function ocupadoAhora(ratos: readonly RatoOcupado[], min: number): { que: RatoOcupado["que"]; hasta: number } | null {
  const ahora = ratos.filter((r) => r.de <= min && min < r.a);
  const que = ahora.some((r) => r.que === "junta") ? "junta" : "solo";
  return ahora.length ? { que, hasta: Math.max(...ahora.filter((r) => r.que === que).map((r) => r.a)) } : null;
}

/** Los días que siempre se tienen a la mano: esta semana, y hasta pasado mañana. */
export function deCerca(hoy: string): { desde: string; hasta: string } {
  const [lunes, domingo, pasado] = [semanaDe(hoy)[0], semanaDe(hoy)[6], sumarDias(hoy, 2)];
  return { desde: lunes, hasta: domingo > pasado ? domingo : pasado };
}
export function diasDe(desde: string, hasta: string): string[] {
  return Array.from({ length: diasEntre(desde, hasta) + 1 }, (_, i) => sumarDias(desde, i));
}

export type Zoom = "dia" | "semana" | "mes";
export const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"] as const;
const LARGOS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"] as const;
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"] as const;

/** 0 es lunes. */
export const diaDeSemana = (dia: string) => (new Date(`${dia}T00:00:00Z`).getUTCDay() + 6) % 7;
export const numeroDe = (dia: string) => Number(dia.slice(8));
export const nombreDelDia = (dia: string) => LARGOS[diaDeSemana(dia)];
export const nombreDelMes = (dia: string) => MESES[Number(dia.slice(5, 7)) - 1];
export const hora = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;

export function semanaDe(dia: string): string[] {
  const lunes = sumarDias(dia, -diaDeSemana(dia));
  return Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
}

/** Semanas completas, de lunes a domingo. */
export function mesDe(dia: string): string[] {
  const inicio = semanaDe(`${dia.slice(0, 8)}01`)[0];
  const lista: string[] = [];
  for (let d = inicio; d.slice(0, 7) <= dia.slice(0, 7); d = sumarDias(d, 7)) lista.push(...semanaDe(d));
  return lista;
}

/** Un día, una semana o un mes para adelante o para atrás. */
export function mover(z: Zoom, dia: string, sentido: 1 | -1): string {
  if (z === "dia") return sumarDias(dia, sentido);
  if (z === "semana") return sumarDias(dia, 7 * sentido);
  const primero = `${dia.slice(0, 8)}01`;
  return `${sumarDias(primero, sentido === 1 ? 31 : -1).slice(0, 8)}01`;
}

export function seVe(z: Zoom, dia: string, hoy: string): boolean {
  return z === "dia" ? dia === hoy : z === "semana" ? semanaDe(dia).includes(hoy) : dia.slice(0, 7) === hoy.slice(0, 7);
}

export function tituloDe(z: Zoom, dia: string, hoy: string): string {
  if (z === "mes") {
    const m = nombreDelMes(dia);
    return `${m[0].toUpperCase()}${m.slice(1)}${dia.slice(0, 4) === hoy.slice(0, 4) ? "" : ` ${dia.slice(0, 4)}`}`;
  }
  if (z === "dia") return dia === hoy ? "Hoy" : dia === sumarDias(hoy, 1) ? "Mañana" : `${nombreDelDia(dia)} ${numeroDe(dia)}`;
  if (seVe(z, dia, hoy)) return "Esta semana";
  const s = semanaDe(dia);
  return `${numeroDe(s[0])} al ${numeroDe(s[6])} de ${nombreDelMes(s[6])}`;
}

export const cuandoEs = (dia: string, hoy: string) => (dia === hoy ? "Hoy" : dia === sumarDias(hoy, 1) ? "Mañana" : `${nombreDelDia(dia)} ${numeroDe(dia)}`);

/** Los ratos libres se leen, no se miden. */
export function libres(min: number): string {
  const m = Math.round(min / 30) / 2;
  if (m === 1) return "1 h libre";
  return m % 1 ? `${Math.floor(m)} h y media libres` : `${m} h libres`;
}

export function falta(min: number): string {
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}`;
}

/** Lo de todo el día o de varios días (un festivo, un viaje) no es una junta. */
export const queEs = (e: Evento) => (e.todo || e.detalle?.dura ? "Evento" : "Junta");

/** De cuándo a cuándo es una junta, con todas sus letras, y cuánto dura. */
export function cuandoEsLaJunta(e: Evento, hoy: string): { cuando: string; dura: string } {
  const largo = (dia: string) => (dia === hoy || dia === sumarDias(hoy, 1) ? cuandoEs(dia, hoy) : `${cuandoEs(dia, hoy)} de ${nombreDelMes(dia)}`);
  const bajo = (dia: string) => largo(dia).toLowerCase();
  const x = e.detalle?.dura;
  if (x) {
    const dias = diasEntre(x.del, x.al) + 1;
    if (e.todo && x.de === 0 && x.a === 1440) return { cuando: `${largo(x.del)} a ${bajo(x.al)}`, dura: `${dias} días` };
    const min = (dias - 1) * 1440 + x.a - x.de;
    // Si acaba a medianoche, ya es otro día.
    const [al, a] = x.a === 1440 ? [sumarDias(x.al, 1), 0] : [x.al, x.a];
    return { cuando: `${largo(x.del)}, ${hora(x.de)}, a ${bajo(al)}, ${hora(a)}`, dura: min % 1440 ? falta(min) : `${min / 1440} ${min === 1440 ? "día" : "días"}` };
  }
  if (e.todo) return { cuando: largo(e.dia), dura: "Todo el día" };
  return { cuando: `${largo(e.dia)}, ${hora(e.de)} a ${hora(e.a % 1440)}`, dura: falta(e.a - e.de) };
}

export function avisaAntes(min: number): string {
  if (!min) return "Al empezar";
  return min % 1440 ? `${falta(min)} antes` : `${min / 1440} ${min === 1440 ? "día" : "días"} antes`;
}

export const yaPaso = (e: { dia: string; a: number }, hoy: string, ahora: number) => e.dia < hoy || (e.dia === hoy && e.a <= ahora);

/** Lo de un día, en orden: arriba lo de todo el día, y luego cada cosa con sus ratos libres (de una hora o más, y solo de aquí en adelante) y la raya de ahora. */
export type Renglon = { evento: Evento } | { libre: string } | { ahora: number };
export function renglones(eventos: readonly Evento[], dia: string, hoy: string, ahora: number): Renglon[] {
  const suyos = eventos.filter((e) => e.dia === dia);
  const lista = suyos.filter((e) => !e.todo).sort((x, y) => x.de - y.de || x.a - y.a);
  const r: Renglon[] = suyos.filter((e) => e.todo).map((evento) => ({ evento }));
  let fin = dia === hoy ? ahora : (lista[0]?.de ?? 0);
  let puesta = dia !== hoy;
  for (const e of lista) {
    if (!puesta && e.a > ahora) {
      r.push({ ahora });
      puesta = true;
    }
    if (dia >= hoy && !yaPaso(e, hoy, ahora) && e.de - fin >= 60) r.push({ libre: libres(e.de - fin) });
    r.push({ evento: e });
    fin = Math.max(fin, e.a);
  }
  if (!puesta) r.push({ ahora });
  return r;
}

export const queSigue = (eventos: readonly Evento[], hoy: string, ahora: number): Evento | undefined =>
  eventos.filter((e) => e.dia === hoy && e.de > ahora).sort((x, y) => x.de - y.de)[0];

/** Lo grande del día: qué sigue, o con qué empieza. */
export function encabeza(eventos: readonly Evento[], dia: string, hoy: string, ahora: number): { arriba: string; grande: string } {
  if (dia === hoy) {
    const s = queSigue(eventos, hoy, ahora);
    return s ? { arriba: `En ${falta(s.de - ahora)}`, grande: s.titulo } : { arriba: nombreDelDia(hoy), grande: "Ya no tienes nada" };
  }
  const l = eventos.filter((e) => e.dia === dia && !e.todo).sort((x, y) => x.de - y.de);
  if (!l.length) return { arriba: nombreDelDia(dia), grande: "Día libre" };
  return { arriba: dia < hoy ? "Ya pasó" : `Empiezas a las ${hora(l[0].de)}`, grande: l.length === 1 ? l[0].titulo : `${l.length} cosas` };
}

// ── Lo que viene ──

/** Cuánto antes se puede entrar, y cuánto sigue a la mano ya que empezó. */
const ENTRA = 5;
const TARDE = 10;
/**
 * Desde una hora antes: cuánto falta y qué tan llena va la raya (vacía a la hora, llena al empezar).
 * Con videollamada, `entrar` desde 5 minutos antes y hasta 10 después de empezar, por si voy tarde.
 */
export function loQueViene(eventos: readonly Evento[], hoy: string, ahora: number): { evento: Evento; falta: number; lleno: number; entrar?: string } | null {
  const sigue = queSigue(eventos, hoy, ahora);
  const empezo = eventos.filter((x) => x.dia === hoy && x.liga && !x.todo && x.de <= ahora && ahora < Math.min(x.a, x.de + TARDE)).sort((x, y) => y.de - x.de)[0];
  const e = empezo && !(sigue && sigue.de - ahora <= ENTRA) ? empezo : sigue;
  if (!e || e.de - ahora > 60) return null;
  const falta = Math.max(0, e.de - ahora);
  return { evento: e, falta, lleno: Math.max(6, Math.round(100 - (falta / 60) * 100)), ...(e.liga && falta <= ENTRA ? { entrar: e.liga } : {}) };
}

// ── Apartar tiempo ──

/** De qué hora a qué hora se puede apartar. */
export const ABRE = 8 * 60;
export const CIERRA = 21 * 60;
const PASO = 15;
export const MINIMO = 30;

type Rato = Pick<Bloque, "dia" | "de" | "a">;
export const chocaCon = <T extends Rato>(ocupado: readonly T[], r: Rato): T | undefined => ocupado.find((e) => e.dia === r.dia && e.de < r.a && r.de < e.a);

/** El primer rato de ese largo que cabe, de 9 a 20. */
export function hueco(ocupado: readonly Rato[], dia: string, largo: number, hoy: string, ahora: number, desde = 0): Rato | null {
  const min = Math.max(9 * 60, desde, dia === hoy ? Math.ceil(ahora / 30) * 30 : 0);
  for (let de = min; de + largo <= 20 * 60; de += 30) if (!chocaCon(ocupado, { dia, de, a: de + largo })) return { dia, de, a: de + largo };
  return null;
}

export function primerHueco(ocupado: readonly Rato[], hoy: string, ahora: number): Rato {
  const manana = sumarDias(hoy, 1);
  return hueco(ocupado, hoy, 60, hoy, ahora) ?? hueco(ocupado, manana, 60, hoy, ahora) ?? { dia: manana, de: 9 * 60, a: 10 * 60 };
}

/** Moverlo o estirarlo, de 15 en 15 minutos y sin salirse del día. */
export function ajustar(r: Rato, cambio: number, largo: boolean): Rato {
  const d = Math.round(cambio / PASO) * PASO;
  if (largo) return { ...r, a: Math.max(r.de + MINIMO, Math.min(CIERRA, r.a + d)) };
  const de = Math.max(ABRE, Math.min(CIERRA - (r.a - r.de), r.de + d));
  return { ...r, de, a: de + r.a - r.de };
}

export function eventosDeBloques(bloques: readonly Bloque[], titulo: (fichaId: string) => string | undefined): Evento[] {
  return bloques.flatMap((b) => {
    const t = titulo(b.fichaId);
    return t ? [{ id: `b-${b.fichaId}`, dia: b.dia, de: b.de, a: b.a, titulo: t, color: COLOR_APARTADO, fichaId: b.fichaId }] : [];
  });
}
