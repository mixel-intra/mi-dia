// Los grupos de filtros (docs/02, sección 14) y el texto de cada pastilla, como en el prototipo.

import { PRIORIDADES, PROPIOS, type Etiqueta, type Filtros, type Persona } from "@/lib/tablero/tipos";

export type ClaveGrupo = "enviadoPor" | "fechas" | "etiquetas" | "prioridades";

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
 * Enviado por (cada persona del equipo menos tú, y «Propios»), Fecha, Etiqueta y Prioridad.
 * «Mi plan de hoy» (Fase 6) va primero en Fecha, como en el prototipo.
 */
export function gruposDeFiltro(personas: readonly Persona[], yo: string, etiquetas: readonly Etiqueta[]): GrupoFiltro[] {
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
      clave: "prioridades",
      titulo: "Prioridad",
      opciones: [...PRIORIDADES].reverse().map((p) => ({ valor: p.id, texto: p.nombre })),
    },
  ];
}

/** Lo que dice la pastilla: «De Ana Ríos», «Propios», «Vencidos», «Ventas», «Prioridad alta». */
export function textoDePastilla(grupo: GrupoFiltro, valor: string): string {
  const texto = grupo.opciones.find((o) => o.valor === valor)?.texto ?? valor;
  if (grupo.clave === "prioridades") return `Prioridad ${texto.toLowerCase()}`;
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
