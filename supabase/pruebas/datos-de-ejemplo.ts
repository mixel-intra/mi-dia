// Los datos de ejemplo del prototipo (prototype/index.html, función seed), traducidos a
// las tablas. SOLO para las pruebas en memoria: nunca se cargan en la base real, que
// empieza sin fichas (decisión 73). Por eso esto no es supabase/seed.sql.
//
// Cinco personas: Eyder con su tablero completo, y Ana, Diego, Sofía y Luis con lo que
// Eyder les envió más alguna ficha propia. Fechas relativas a `hoy` (por defecto el
// martes 1 dic 2026), horas de Mérida.
import type { PGlite } from "@electric-sql/pglite";
import { esDiaHabil, sumarDias } from "@/lib/tiempo/tiempo";
import { crearCuenta } from "./base-en-memoria";

export const PERSONAS = {
  eyder: "Eyder",
  ana: "Ana Ríos",
  diego: "Diego Lara",
  sofia: "Sofía Méndez",
  luis: "Luis Peña",
} as const;
export type Persona = keyof typeof PERSONAS;

export const ETIQUETAS = {
  Ventas: "#0a84ff",
  Marketing: "#bf5af2",
  Producto: "#30b0c7",
  Finanzas: "#34c759",
  Operación: "#ff9f0a",
} as const;
type Etiqueta = keyof typeof ETIQUETAS;

type Columna = "inbox" | "todo" | "doing" | "review" | "done";

// Una ficha como la escribe el prototipo; los números son días respecto a hoy (−1 = ayer).
type Ficha = {
  clave: string;
  dueno: Persona;
  col: Columna;
  titulo: string;
  notas?: string;
  etiqueta?: Etiqueta;
  prioridad?: "baja" | "media" | "alta";
  vence?: number;
  desde?: number;
  hecha?: number;
  de?: Persona;
  enviada?: number;
  nueva?: boolean;
  estatus?: string;
  avance?: number;
};

const FICHAS: Ficha[] = [
  // ── Eyder ──
  { clave: "propuestaHotel", dueno: "eyder", col: "inbox", titulo: "Revisar la propuesta del hotel boutique antes de mandarla", de: "ana", enviada: -1, desde: -1, etiqueta: "Ventas", prioridad: "alta", vence: 1, nueva: true },
  { clave: "presupuesto", dueno: "eyder", col: "inbox", titulo: "Aprobar el presupuesto de pauta de diciembre", de: "diego", enviada: -2, desde: -2, etiqueta: "Marketing", vence: 0 },
  { clave: "casoDeExito", dueno: "eyder", col: "todo", titulo: "Armar caso de éxito para la propuesta", etiqueta: "Ventas", prioridad: "alta", vence: 1, desde: -1, notas: "Incluir resultados y garantía." },
  { clave: "ofertaEnero", dueno: "eyder", col: "todo", titulo: "Definir oferta de enero: garantía y bonos", etiqueta: "Marketing", vence: 4, desde: -3 },
  { clave: "licenciasCrm", dueno: "eyder", col: "todo", titulo: "Cotizar licencias de CRM para 2027", etiqueta: "Finanzas", prioridad: "baja", vence: 9, desde: -8 },
  { clave: "sesionFotos", dueno: "eyder", col: "todo", titulo: "Agendar sesión de fotos del equipo", etiqueta: "Operación", prioridad: "baja", desde: -2 },
  { clave: "flujoWhatsapp", dueno: "eyder", col: "doing", titulo: "Flujo de WhatsApp para recuperar leads fríos", etiqueta: "Producto", prioridad: "alta", vence: 0, desde: -2, notas: "Tres mensajes: recordatorio, prueba social y última llamada." },
  { clave: "pagoFactura", dueno: "eyder", col: "doing", titulo: "Recibir el pago de la factura de noviembre", etiqueta: "Finanzas", vence: 3, desde: -2, estatus: "Ya se timbró; en espera del pago" },
  { clave: "creativos", dueno: "eyder", col: "doing", titulo: "Creativos de la campaña de diciembre", etiqueta: "Marketing", vence: 2, desde: -1, avance: 40 },
  { clave: "onboarding", dueno: "eyder", col: "doing", titulo: "Onboarding de cliente nuevo: accesos y pixel", etiqueta: "Operación", vence: -1, desde: -6, estatus: "Falta el acceso al Business Manager del cliente" },
  { clave: "reportePauta", dueno: "eyder", col: "review", titulo: "Reporte mensual de pauta de noviembre", etiqueta: "Marketing", prioridad: "alta", vence: 1, desde: -1 },
  { clave: "contratoIguala", dueno: "eyder", col: "review", titulo: "Contrato de iguala: revisión legal", etiqueta: "Ventas", vence: 3, desde: -4, estatus: "En espera del abogado del cliente" },
  { clave: "conciliarPagos", dueno: "eyder", col: "done", titulo: "Conciliar pagos de noviembre", etiqueta: "Finanzas", hecha: 0 },
  { clave: "deckVentas", dueno: "eyder", col: "done", titulo: "Actualizar deck de ventas", etiqueta: "Ventas", hecha: 1 },
  { clave: "apiConversiones", dueno: "eyder", col: "done", titulo: "Conectar API de conversiones", etiqueta: "Producto", prioridad: "alta", hecha: 2 },
  // ── Lo que Eyder envió (s1 a s6) ──
  { clave: "llamadaHotel", dueno: "ana", col: "inbox", titulo: "Agendar llamada de seguimiento con el hotel", de: "eyder", enviada: -3, desde: -3, etiqueta: "Ventas", prioridad: "alta", nueva: true },
  { clave: "accesosPixel", dueno: "ana", col: "doing", titulo: "Enviar accesos del pixel al cliente nuevo", de: "eyder", enviada: -3, desde: -1, etiqueta: "Operación", vence: 0, avance: 60 },
  { clave: "copyAnuncios", dueno: "diego", col: "review", titulo: "Actualizar copy de los anuncios de diciembre", de: "eyder", enviada: -4, desde: -1, etiqueta: "Marketing", vence: 1, estatus: "Listo el borrador; falta tu visto bueno" },
  { clave: "reporteLeads", dueno: "diego", col: "done", titulo: "Reporte de leads de la semana", de: "eyder", enviada: -5, desde: -1, hecha: -1, etiqueta: "Marketing" },
  { clave: "probarFlujo", dueno: "sofia", col: "todo", titulo: "Probar el flujo de recuperación en WhatsApp", de: "eyder", enviada: -1, desde: 0, etiqueta: "Producto", vence: 2 },
  { clave: "fotosEquipo", dueno: "luis", col: "inbox", titulo: "Fotos del equipo: confirmar fecha y lugar", de: "eyder", enviada: 0, desde: 0, etiqueta: "Operación", nueva: true },
  // ── Fichas propias de los demás ──
  { clave: "minutaJunta", dueno: "ana", col: "todo", titulo: "Preparar minuta de la junta del lunes", etiqueta: "Operación", vence: 1 },
  { clave: "cotizacionTulum", dueno: "ana", col: "done", titulo: "Mandar cotización a cliente de Tulum", etiqueta: "Ventas", hecha: -1 },
  { clave: "remarketing", dueno: "diego", col: "todo", titulo: "Optimizar campaña de remarketing", etiqueta: "Marketing", prioridad: "alta", vence: 2 },
  { clave: "agenteReservas", dueno: "sofia", col: "doing", titulo: "Documentar el agente de reservas", etiqueta: "Producto", desde: -2 },
  { clave: "videoTestimonio", dueno: "luis", col: "todo", titulo: "Editar video de testimonio", etiqueta: "Marketing", vence: 3 },
];

export type DatosDeEjemplo = {
  hoy: string;
  workspace: string;
  personas: Record<Persona, string>;
  etiquetas: Record<Etiqueta, string>;
  fichas: Record<string, string>;
  /** Claves de las fichas en el tablero de cada persona. */
  tablero: Record<Persona, string[]>;
  /** Claves de lo que Eyder envió. */
  enviadosDeEyder: string[];
};

export async function cargarDatosDeEjemplo(db: PGlite, hoy = "2026-12-01"): Promise<DatosDeEjemplo> {
  const dia = (dias: number) => sumarDias(hoy, dias);
  const a = (dias: number, hora: string) => `${dia(dias)}T${hora}:00-06:00`; // hora de Mérida
  // El n-ésimo día hábil hacia atrás (0 = hoy si es hábil): las «hechas» del prototipo.
  const habil = (n: number) => {
    let fecha = hoy;
    for (let k = 0; ; fecha = sumarDias(fecha, -1)) {
      if (esDiaHabil(fecha)) {
        if (k === n) return fecha;
        k++;
      }
    }
  };

  // Cada persona entra con Google: el trigger crea su fila en el equipo intra.
  const personas = {} as Record<Persona, string>;
  for (const [clave, nombre] of Object.entries(PERSONAS) as [Persona, string][]) {
    personas[clave] = await crearCuenta(db, { correo: `${clave}@intralabs.ai`, nombre });
  }
  const workspace = (await db.query<{ id: string }>("select id from public.workspaces where email_domain = 'intralabs.ai'"))
    .rows[0].id;

  const etiquetas = {} as Record<Etiqueta, string>;
  for (const [nombre, color] of Object.entries(ETIQUETAS) as [Etiqueta, string][]) {
    // Las del equipo ya vienen en la migración; si faltara alguna, se crea.
    await db.query(
      "insert into public.tags (workspace_id, name, color) values ($1, $2, $3) on conflict (workspace_id, name) do nothing",
      [workspace, nombre, color],
    );
    const { rows } = await db.query<{ id: string }>("select id from public.tags where workspace_id = $1 and name = $2", [
      workspace,
      nombre,
    ]);
    etiquetas[nombre] = rows[0].id;
  }

  const fichas: Record<string, string> = {};
  const tablero = { eyder: [], ana: [], diego: [], sofia: [], luis: [] } as Record<Persona, string[]>;
  const posicion: Record<string, number> = {};
  for (const f of FICHAS) {
    const lugar = `${f.dueno}:${f.col}`;
    posicion[lugar] = (posicion[lugar] ?? 0) + 1000; // de arriba hacia abajo, en el orden del prototipo
    // Las hechas del tablero de Eyder usan días hábiles (como bz() del prototipo).
    const hecha = f.hecha === undefined ? null : f.dueno === "eyder" && f.hecha >= 0 ? habil(f.hecha) : dia(f.hecha);
    const { rows } = await db.query<{ id: string }>(
      `insert into public.tasks (workspace_id, owner_id, col, position, title, notes, tag_id, priority,
         due_on, done_at, done_on, since_on, sent_by, sent_at, is_new, status_text, status_at,
         progress, progress_on, created_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
       returning id`,
      [
        workspace,
        personas[f.dueno],
        f.col,
        posicion[lugar],
        f.titulo,
        f.notas ?? "",
        f.etiqueta ? etiquetas[f.etiqueta] : null,
        f.prioridad ?? "media",
        f.vence === undefined ? null : dia(f.vence),
        hecha ? `${hecha}T16:00:00-06:00` : null,
        hecha,
        hecha ?? dia(f.desde ?? 0),
        f.de ? personas[f.de] : null,
        f.de ? a(f.enviada ?? 0, "10:00") : null,
        f.nueva ?? false,
        f.estatus ?? "",
        f.estatus ? a(f.desde ?? 0, "09:30") : null,
        f.avance ?? null,
        f.avance === undefined ? null : dia(-1),
        personas[f.de ?? f.dueno],
      ],
    );
    fichas[f.clave] = rows[0].id;
    tablero[f.dueno].push(f.clave);
  }
  const enviadosDeEyder = FICHAS.filter((f) => f.de === "eyder").map((f) => f.clave);

  const q = (sql: string, parametros: unknown[]) => db.query(sql, parametros);
  const { eyder, ana, diego } = personas;

  // Historial de estatus y avance
  const log = (ficha: string, autor: string, texto: string, cuando: string, col: Columna, avance?: number) =>
    q(
      `insert into public.task_log (task_id, kind, text, progress, col, author_id, created_at)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [fichas[ficha], avance === undefined ? "status" : "progress", texto, avance ?? null, col, autor, cuando],
    );
  await log("pagoFactura", eyder, "Por timbrar", a(-2, "10:10"), "doing");
  await log("pagoFactura", eyder, "Ya se timbró; en espera del pago", a(-1, "12:45"), "doing");
  await log("contratoIguala", eyder, "Enviado a revisión legal", a(-4, "10:15"), "review");
  await log("contratoIguala", eyder, "En espera del abogado del cliente", a(-2, "16:40"), "review");
  await log("onboarding", eyder, "Falta el acceso al Business Manager del cliente", a(-6, "09:30"), "doing");
  await log("creativos", eyder, "Avance 40%", a(-1, "13:00"), "doing", 40);
  await log("copyAnuncios", diego, "Listo el borrador; falta tu visto bueno", a(-1, "09:30"), "review");
  await log("accesosPixel", ana, "Avance 60%", a(-1, "11:00"), "doing", 60);

  // Conversaciones, lecturas y el toque de Diego a Eyder
  const comentario = (ficha: string, autor: string, cuerpo: string, cuando: string, tipo = "message") =>
    q("insert into public.comments (task_id, author_id, kind, body, created_at) values ($1, $2, $3, $4, $5)", [
      fichas[ficha],
      autor,
      tipo,
      cuerpo,
      cuando,
    ]);
  await comentario("presupuesto", diego, "Es para arrancar el lunes. ¿Me confirmas hoy?", a(-1, "18:05"));
  await comentario("presupuesto", diego, "", a(0, "08:50"), "nudge");
  await comentario("accesosPixel", eyder, "¿Cómo vas con esto? El cliente ya preguntó.", a(-1, "17:20"));
  await comentario("accesosPixel", ana, "Hoy queda. Me faltaba el acceso al Business Manager.", a(0, "07:40"));
  const leido = (ficha: string, quien: string, cuando: string) =>
    q("insert into public.comment_reads (task_id, user_id, last_read_at) values ($1, $2, $3)", [fichas[ficha], quien, cuando]);
  await leido("presupuesto", diego, a(0, "08:50"));
  await leido("accesosPixel", eyder, a(-1, "17:20"));
  await leido("accesosPixel", ana, a(0, "07:40"));
  await q("insert into public.nudges (task_id, from_user, to_user, local_day, created_at) values ($1, $2, $3, $4, $5)", [
    fichas.presupuesto,
    diego,
    eyder,
    hoy,
    a(0, "08:50"),
  ]);

  // El plan de ayer de Eyder: planeó 3 y cerró 2; el onboarding lo dejó para hoy.
  const { rows: plan } = await db.query<{ id: string }>(
    `insert into public.day_plans (user_id, local_day, prompted_at, started_at, closed_at, planned, done, extra)
     values ($1, $2, $3, $3, $4, 3, 2, 0) returning id`,
    [eyder, dia(-1), a(-1, "09:00"), a(-1, "17:30")],
  );
  for (const [ficha, resultado] of [
    ["onboarding", "carry"],
    ["creativos", "progressed"],
    ["deckVentas", "done"],
  ]) {
    await q("insert into public.day_plan_items (plan_id, task_id, outcome) values ($1, $2, $3)", [
      plan[0].id,
      fichas[ficha],
      resultado,
    ]);
  }

  // Días con actividad (alimentan la racha)
  for (const [quien, fecha] of [
    [eyder, habil(0)],
    [eyder, habil(1)],
    [eyder, habil(2)],
    [eyder, dia(-1)],
    [ana, dia(-1)],
    [diego, dia(-1)],
  ]) {
    await q("insert into public.activity_days (user_id, local_day) values ($1, $2) on conflict do nothing", [quien, fecha]);
  }

  // Bitácora: los envíos de Eyder, el toque de Diego y Ana moviendo lo que recibió
  for (const clave of enviadosDeEyder) {
    const f = FICHAS.find((x) => x.clave === clave)!;
    await q(
      `insert into public.task_events (task_id, actor_id, type, to_user, local_day, created_at)
       values ($1, $2, 'sent', $3, $4, $5)`,
      [fichas[clave], eyder, personas[f.dueno], dia(f.enviada ?? 0), a(f.enviada ?? 0, "10:00")],
    );
  }
  await q(
    `insert into public.task_events (task_id, actor_id, type, local_day, created_at)
     values ($1, $2, 'nudged', $3, $4)`,
    [fichas.presupuesto, diego, hoy, a(0, "08:50")],
  );
  await q(
    `insert into public.task_events (task_id, actor_id, type, from_col, to_col, local_day, created_at)
     values ($1, $2, 'moved', 'inbox', 'doing', $3, $4)`,
    [fichas.accesosPixel, ana, dia(-1), a(-1, "09:10")],
  );

  // Campana. Desde la Fase 5 los triggers crean avisos al cargar mensajes y toques; aquí se
  // borran y se dejan exactamente los del prototipo.
  await q("delete from public.notifications", []);
  const aviso = (para: string, tipo: string, ficha: string, actor: string, cuerpo: string | null = null) =>
    q("insert into public.notifications (user_id, kind, task_id, actor_id, body) values ($1, $2, $3, $4, $5)", [
      para,
      tipo,
      fichas[ficha],
      actor,
      cuerpo,
    ]);
  await aviso(eyder, "nudge", "presupuesto", diego);
  await aviso(eyder, "new", "propuestaHotel", ana);
  await aviso(eyder, "done", "reporteLeads", diego);
  await aviso(eyder, "reply", "accesosPixel", ana, "Hoy queda. Me faltaba el acceso al Business Manager.");
  await aviso(ana, "new", "llamadaHotel", eyder);
  await aviso(ana, "comment", "accesosPixel", eyder, "¿Cómo vas con esto? El cliente ya preguntó.");

  // Lo último que Eyder vio en Enviados: todo menos el reporte que Diego acaba de terminar.
  for (const [ficha, col] of [
    ["llamadaHotel", "inbox"],
    ["accesosPixel", "doing"],
    ["copyAnuncios", "review"],
    ["reporteLeads", "review"],
    ["probarFlujo", "todo"],
    ["fotosEquipo", "inbox"],
  ]) {
    await q("insert into public.sent_views (user_id, task_id, seen_col) values ($1, $2, $3)", [eyder, fichas[ficha], col]);
  }

  return { hoy, workspace, personas, etiquetas, fichas, tablero, enviadosDeEyder };
}
