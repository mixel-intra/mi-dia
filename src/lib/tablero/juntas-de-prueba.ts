// Una agenda de ejemplo para /prueba y sus pruebas (docs/02, sección 54): siempre la misma, y no sale en
// la app de verdad.

import { diasEntre } from "@/lib/tiempo/tiempo";
import { diaDeSemana, diasDe, type Agenda, type Detalle, type Evento } from "./calendario";

const TRABAJO = { id: "trabajo", nombre: "Trabajo", color: "#7db7ff", principal: true as const };
const PERSONAL = { id: "personal", nombre: "Personal", color: "#f0a57e", principal: true as const };
type Suelta = Pick<Evento, "de" | "a" | "titulo" | "color" | "cal" | "liga" | "todo">;
const E = (de: number, a: number, titulo: string, c: typeof TRABAJO, liga?: string): Suelta => ({ de: de * 60, a: a * 60, titulo, cal: c.id, color: c.color, ...(liga ? { liga } : {}), ...(a - de === 24 ? { todo: true } : {}) });
const LLAMADA = "https://meet.google.com/abc-defg-hij";
/** Por título: una con todo y otra con casi nada. */
const DETALLES: Record<string, Detalle> = {
  "Junta con cliente": {
    lugar: "Av. Reforma 222, Juárez, Ciudad de México",
    notas: "Revisar avances del trimestre.\n• Resultados de noviembre\n• Presupuesto 2027\nPresentación: https://ejemplo.mx/presentacion",
    invitados: [
      { nombre: "Laura Méndez", correo: "laura@cliente.mx", va: "si", organiza: true },
      { nombre: "ana@ejemplo.mx", va: "si" },
      { nombre: "eyder@ejemplo.mx", va: "sin", yo: true },
      { nombre: "compras@cliente.mx", va: "sin", opcional: true },
      { nombre: "Diego", correo: "diego@ejemplo.mx", va: "no", dice: "Estoy de viaje" },
    ],
    archivos: [{ nombre: "Propuesta 2027", url: "https://ejemplo.mx/propuesta" }],
    telefono: { dice: "+52 55 1234 5678", marcar: "tel:+525512345678", pin: "123456789" },
    avisos: [10, 1440],
    repite: true,
    privada: true,
  },
};
const SEMANA: readonly (readonly Suelta[])[] = [
  [E(9, 10, "Junta semanal", TRABAJO, LLAMADA), E(12, 13.5, "Revisión de propuesta", TRABAJO), E(18, 19, "Gimnasio", PERSONAL)],
  [E(10, 11.5, "Plan del mes", TRABAJO), E(16, 17, "Entrevista", TRABAJO)],
  [E(8, 9, "Desayuno", PERSONAL), E(10, 11, "Avance de proyecto", TRABAJO), E(12, 13, "Junta con cliente", TRABAJO, LLAMADA), E(16, 17.5, "Cierre de mes", TRABAJO)],
  [E(0, 24, "Cumpleaños de Ana", PERSONAL), E(9, 10, "Pagos", TRABAJO), E(13, 14, "Comida de equipo", TRABAJO), E(20, 22, "Cena", PERSONAL)],
  [E(11, 12, "Junta de equipo", TRABAJO), E(17, 18, "Llamada", PERSONAL)],
  [E(9, 11, "Bici", PERSONAL), E(14, 16.5, "Comida familiar", PERSONAL)],
  [E(18, 19.5, "Cine", PERSONAL)],
];

function juntasDePrueba(dias: readonly string[]): Evento[] {
  return dias.flatMap((dia) => {
    const semana = Math.floor(diasEntre("2024-01-01", dia) / 7);
    return SEMANA[diaDeSemana(dia)].map((e, k) => ({ ...e, id: `ej-${dia}-${k}`, dia, url: "https://calendar.google.com/", ...(DETALLES[e.titulo] ? { detalle: DETALLES[e.titulo] } : {}) })).filter((_, k) => (semana + diaDeSemana(dia) + k * 2) % 5 !== 0);
  });
}

/** `conectada`: con dos cuentas; `falla`: la segunda perdió el permiso. */
export function agendaDePrueba(como: "sin" | "conectada" | "falla", desde: string, hasta: string): Omit<Agenda, "apartados"> {
  if (como === "sin") return { ofrece: true, cuentas: [], calendarios: [], eventos: [] };
  const eventos = juntasDePrueba(diasDe(desde, hasta));
  return {
    ofrece: true,
    cuentas: [
      { id: "c1", correo: "ana@intralabs.ai", falla: false, guarda: true },
      { id: "c2", correo: "ana@gmail.com", falla: como === "falla", guarda: false },
    ],
    calendarios: como === "falla" ? [TRABAJO] : [TRABAJO, PERSONAL],
    eventos: como === "falla" ? eventos.filter((e) => e.cal === "trabajo") : eventos,
  };
}
