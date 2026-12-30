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

export type Cual = "trabajo" | "personal" | "apartado";
export interface Evento {
  id: string;
  dia: string;
  de: number;
  a: number;
  titulo: string;
  cual: Cual;
  /** Si es tiempo apartado, para qué pendiente. */
  fichaId?: string;
}

/** El color de un calendario es señal: de cuál viene. */
export const CALENDARIOS: Record<Cual, { nombre: string; color: string }> = {
  trabajo: { nombre: "Trabajo", color: "#7db7ff" },
  personal: { nombre: "Personal", color: "#f0a57e" },
  apartado: { nombre: "Apartado", color: "#7db7ff" },
};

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

export const yaPaso = (e: { dia: string; a: number }, hoy: string, ahora: number) => e.dia < hoy || (e.dia === hoy && e.a <= ahora);

/** Lo de un día, en orden, con sus ratos libres (de una hora o más, y solo de aquí en adelante) y la raya de ahora. */
export type Renglon = { evento: Evento } | { libre: string } | { ahora: number };
export function renglones(eventos: readonly Evento[], dia: string, hoy: string, ahora: number): Renglon[] {
  const lista = eventos.filter((e) => e.dia === dia).sort((x, y) => x.de - y.de || x.a - y.a);
  const r: Renglon[] = [];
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
  const l = eventos.filter((e) => e.dia === dia).sort((x, y) => x.de - y.de);
  if (!l.length) return { arriba: nombreDelDia(dia), grande: "Día libre" };
  return { arriba: dia < hoy ? "Ya pasó" : `Empiezas a las ${hora(l[0].de)}`, grande: l.length === 1 ? l[0].titulo : `${l.length} cosas` };
}

// ── Lo que viene ──

/** Desde una hora antes: cuánto falta y qué tan llena va la raya (vacía a la hora, llena al empezar). */
export function loQueViene(eventos: readonly Evento[], hoy: string, ahora: number): { evento: Evento; falta: number; lleno: number } | null {
  const e = queSigue(eventos, hoy, ahora);
  if (!e || e.de - ahora > 60) return null;
  return { evento: e, falta: e.de - ahora, lleno: Math.max(6, Math.round(100 - ((e.de - ahora) / 60) * 100)) };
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
    return t ? [{ id: `b-${b.fichaId}`, dia: b.dia, de: b.de, a: b.a, titulo: t, cual: "apartado" as const, fichaId: b.fichaId }] : [];
  });
}

// ── Juntas de ejemplo ──
// Hasta que se conecte el calendario de cada quien (docs/10, B18). Siempre van marcadas como ejemplo,
// no cuentan para «lo que viene» ni para los choques.

const E = (de: number, a: number, titulo: string, cual: Cual) => ({ de: de * 60, a: a * 60, titulo, cual });
const SEMANA = [
  [E(9, 10, "Junta semanal", "trabajo"), E(12, 13.5, "Revisión de propuesta", "trabajo"), E(18, 19, "Gimnasio", "personal")],
  [E(10, 11.5, "Plan del mes", "trabajo"), E(16, 17, "Entrevista", "trabajo")],
  [E(8, 9, "Desayuno", "personal"), E(10, 11, "Avance de proyecto", "trabajo"), E(12, 13, "Junta con cliente", "trabajo"), E(16, 17.5, "Cierre de mes", "trabajo")],
  [E(9, 10, "Pagos", "trabajo"), E(13, 14, "Comida de equipo", "trabajo"), E(20, 22, "Cena", "personal")],
  [E(11, 12, "Junta de equipo", "trabajo"), E(17, 18, "Llamada", "personal")],
  [E(9, 11, "Bici", "personal"), E(14, 16.5, "Comida familiar", "personal")],
  [E(18, 19.5, "Cine", "personal")],
] as const;

export function juntasDeEjemplo(dias: readonly string[]): Evento[] {
  return dias.flatMap((dia) => {
    const semana = Math.floor(diasEntre("2024-01-01", dia) / 7);
    return SEMANA[diaDeSemana(dia)].map((e, k) => ({ ...e, id: `ej-${dia}-${k}`, dia })).filter((_, k) => (semana + diaDeSemana(dia) + k * 2) % 5 !== 0);
  });
}
