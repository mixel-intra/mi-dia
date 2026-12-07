// Los grupos de filtros (docs/02, sección 14) y el texto de cada pastilla, como en el prototipo.

import { PROPIOS, type Cliente, type Etiqueta, type Filtros, type Persona } from "@/lib/tablero/tipos";

export type ClaveGrupo = "enviadoPor" | "fechas" | "etiquetas" | "clientes";

export interface OpcionFiltro {
  valor: string;
  texto: string;
  /** Color de la etiqueta (solo el punto). */
  color?: string;
}

export interface GrupoFiltro {
  clave: ClaveGrupo;
  titulo: string;
  opciones: OpcionFiltro[];
}

/**
 * Enviado por (cada persona del equipo menos tú, y «Propios»), Fecha y Etiqueta (las mías).
 * «Mi plan de hoy» (Fase 6) va primero en Fecha, como en el prototipo.
 */
export function gruposDeFiltro(personas: readonly Persona[], yo: string, etiquetas: readonly Etiqueta[], clientes: readonly Cliente[] = []): GrupoFiltro[] {
  return [
    {
      clave: "enviadoPor",
      titulo: "Enviado por",
      opciones: [
        ...personas.filter((p) => p.id !== yo).map((p) => ({ valor: p.id, texto: p.name })),
        { valor: PROPIOS, texto: "Propios" },
      ],
    },
    {
      clave: "fechas",
      titulo: "Fecha",
      opciones: [
        { valor: "plan", texto: "Mi plan de hoy" },
        { valor: "late", texto: "Vencidos" },
        { valor: "today", texto: "Hoy" },
        { valor: "week", texto: "Próximos 7 días" },
        { valor: "none", texto: "Sin fecha" },
      ],
    },
    {
      clave: "etiquetas",
      titulo: "Etiqueta",
      opciones: etiquetas.map((t) => ({ valor: t.id, texto: t.name, color: t.color })),
    },
    {
      clave: "clientes",
      titulo: "Cliente",
      opciones: clientes.map((c) => ({ valor: c.id, texto: c.name })),
    },
    // Quien todavía no tiene etiquetas (o un equipo sin clientes) no ve un grupo vacío.
  ].filter((g) => g.opciones.length > 0) as GrupoFiltro[];
}

/** Lo que dice la pastilla: «De Ana Ríos», «Propios», «Vencidos», «Ventas». */
export function textoDePastilla(grupo: GrupoFiltro, valor: string): string {
  const texto = grupo.opciones.find((o) => o.valor === valor)?.texto ?? valor;
  if (grupo.clave === "enviadoPor" && valor !== PROPIOS) return `De ${texto}`;
  return texto;
}

/** Prende o apaga un valor de un grupo. */
export function alternarFiltro(f: Filtros, clave: ClaveGrupo, valor: string, prendido: boolean): Filtros {
  const actuales = f[clave] as string[];
  const tiene = actuales.includes(valor);
  if (prendido === tiene) return f;
  return { ...f, [clave]: prendido ? [...actuales, valor] : actuales.filter((v) => v !== valor) };
}
