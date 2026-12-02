// Datos de ejemplo SOLO para pruebas y para /prueba (nunca van a la base real).
// Son las fichas del tablero de Eyder en el prototipo (prototype/src/body.html, seed()),
// con las fechas contadas desde «hoy», para comparar capturas contra el prototipo.

import { diasEntre, sumarDias } from "./fechas";
import type { ColumnaId, Etiqueta, Ficha, Prioridad } from "./tipos";

export const ETIQUETAS_DE_PRUEBA: Etiqueta[] = [
  { id: "etq-ventas", name: "Ventas", color: "#0a84ff" },
  { id: "etq-marketing", name: "Marketing", color: "#bf5af2" },
  { id: "etq-producto", name: "Producto", color: "#30b0c7" },
  { id: "etq-finanzas", name: "Finanzas", color: "#34c759" },
  { id: "etq-operacion", name: "Operación", color: "#ff9f0a" },
];

function esHabil(fecha: string): boolean {
  const d = new Date(`${fecha}T00:00:00Z`).getUTCDay();
  return d > 0 && d < 6;
}

/** El n-ésimo día hábil hacia atrás (0 = hoy si es hábil; si no, el último hábil). */
function habilAtras(hoy: string, n: number): string {
  let fecha = hoy;
  let k = 0;
  for (;;) {
    if (esHabil(fecha)) {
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
  prio?: Prioridad;
  due?: number;
  since?: number;
  done?: string;
  notes?: string;
  from?: string;
  isNew?: boolean;
}

export function fichasDePrueba(hoy: string): Ficha[] {
  const semillas: Semilla[] = [
    { col: "inbox", title: "Revisar la propuesta del hotel boutique antes de mandarla", from: "ana", since: -1, tag: "etq-ventas", prio: "alta", due: 1, isNew: true },
    { col: "inbox", title: "Aprobar el presupuesto de pauta de diciembre", from: "diego", since: -2, tag: "etq-marketing", due: 0 },
    { col: "todo", title: "Armar caso de éxito para la propuesta", tag: "etq-ventas", prio: "alta", due: 1, since: -1, notes: "Incluir resultados y garantía." },
    { col: "todo", title: "Definir oferta de enero: garantía y bonos", tag: "etq-marketing", due: 4, since: -3 },
    { col: "todo", title: "Cotizar licencias de CRM para 2027", tag: "etq-finanzas", prio: "baja", due: 9, since: -8 },
    { col: "todo", title: "Agendar sesión de fotos del equipo", tag: "etq-operacion", prio: "baja", since: -2 },
    { col: "doing", title: "Flujo de WhatsApp para recuperar leads fríos", tag: "etq-producto", prio: "alta", due: 0, since: -2, notes: "Tres mensajes: recordatorio, prueba social y última llamada." },
    { col: "doing", title: "Recibir el pago de la factura de noviembre", tag: "etq-finanzas", due: 3, since: -2 },
    { col: "doing", title: "Creativos de la campaña de diciembre", tag: "etq-marketing", due: 2, since: -1 },
    { col: "doing", title: "Onboarding de cliente nuevo: accesos y pixel", tag: "etq-operacion", due: -1, since: -6 },
    { col: "review", title: "Reporte mensual de pauta de noviembre", tag: "etq-marketing", prio: "alta", due: 1, since: -1 },
    { col: "review", title: "Contrato de iguala: revisión legal", tag: "etq-ventas", due: 3, since: -4 },
    { col: "done", title: "Conciliar pagos de noviembre", tag: "etq-finanzas", done: habilAtras(hoy, 0) },
    { col: "done", title: "Actualizar deck de ventas", tag: "etq-ventas", done: habilAtras(hoy, 1) },
    { col: "done", title: "Conectar API de conversiones", tag: "etq-producto", prio: "alta", done: habilAtras(hoy, 2) },
  ];
  const posiciones = new Map<ColumnaId, number>();
  return semillas.map((s, i) => {
    const position = posiciones.get(s.col) ?? 0;
    posiciones.set(s.col, position + 1);
    const since = s.done ?? sumarDias(hoy, s.since ?? 0);
    return {
      id: `prueba-${String(i + 1).padStart(2, "0")}`,
      col: s.col,
      position,
      title: s.title,
      notes: s.notes ?? "",
      tagId: s.tag ?? null,
      priority: s.prio ?? "media",
      dueOn: s.due === undefined ? null : sumarDias(hoy, s.due),
      prevCol: s.done ? "doing" : null,
      doneAt: s.done ? `${s.done}T18:00:00.000Z` : null,
      doneOn: s.done ?? null,
      sinceOn: since,
      sentBy: s.from ?? null,
      sentAt: s.from ? `${sumarDias(hoy, s.since ?? 0)}T15:00:00.000Z` : null,
      isNew: Boolean(s.isNew),
    };
  });
}

/** Para pruebas: cuántos días lleva una ficha en su columna. */
export function diasEnColumna(f: Ficha, hoy: string): number {
  return diasEntre(f.sinceOn, hoy);
}
