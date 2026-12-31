// Notificaciones del sistema (docs/02, sección 42): qué dice cada una, a dónde lleva y qué equipos
// se aceptan. Funciones puras; la base decide qué se manda (*_notificaciones.sql).

/** Lo que da el navegador al aceptar: a dónde escribirle y con qué cifrar. */
export interface EquipoQueRecibe {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PorMandar extends EquipoQueRecibe {
  clase: "mensaje" | "nuevo" | "urge" | "visto" | "regreso";
  quien: string;
  persona_id: string;
  ficha_id: string | null;
  titulo: string | null;
  texto: string | null;
  /** De un grupo; `etiqueta`: me nombraron con «@». */
  grupo_id?: string | null;
  grupo?: string | null;
  etiqueta?: boolean;
}

/** Lo que recibe public/sw.js. */
export interface Notificacion {
  titulo: string;
  texto: string;
  /** Una nueva con la misma marca reemplaza a la anterior: un aviso por chat y por ficha. */
  marca: string;
  /** `chat:<persona o grupo>` o `ficha:<id>`. */
  abrir: string;
}

/** Los mismos servicios que acepta la base: Chrome, Safari, Firefox y Edge. */
const SERVICIOS = [/^fcm\.googleapis\.com$/, /^[a-z0-9-]+\.google\.com$/, /\.push\.apple\.com$/, /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];

export function esEquipoValido(e: EquipoQueRecibe | null | undefined): e is EquipoQueRecibe {
  if (!e || typeof e.endpoint !== "string" || typeof e.p256dh !== "string" || typeof e.auth !== "string") return false;
  if (e.endpoint.length > 1000 || !/^[\w-]{80,100}$/.test(e.p256dh) || !/^[\w-]{16,40}$/.test(e.auth)) return false;
  try {
    const u = new URL(e.endpoint);
    return u.protocol === "https:" && u.port === "" && u.username === "" && SERVICIOS.some((s) => s.test(u.hostname));
  } catch {
    return false;
  }
}

const corto = (t: string, tope: number) => (t.length > tope ? `${t.slice(0, tope - 1).trimEnd()}…` : t);

export function redactar(p: PorMandar): Notificacion {
  const quien = p.quien.split(" ")[0] || "Alguien";
  const ficha = corto(p.titulo ?? "", 120);
  if (p.clase === "mensaje" && p.grupo_id) {
    const marca = `chat:${p.grupo_id}`;
    const grupo = p.grupo ?? "";
    return { titulo: p.etiqueta ? `${quien} te etiquetó en ${grupo}` : `${quien} · ${grupo}`, texto: corto(p.texto ?? "", 180), marca, abrir: marca };
  }
  if (p.clase === "mensaje") {
    return {
      titulo: ficha ? `${quien} · ${corto(ficha, 60)}` : quien,
      texto: corto(p.texto ?? "", 180),
      marca: `chat:${p.persona_id}`,
      abrir: `chat:${p.persona_id}`,
    };
  }
  const dice = {
    nuevo: `${quien} te envió un pendiente`,
    urge: `${quien} te avisó que urge`,
    visto: `${quien} espera tu visto bueno`,
    regreso: `${quien} te regresó un pendiente`,
  }[p.clase];
  const marca = `ficha:${p.ficha_id}`;
  return { titulo: dice, texto: p.clase === "regreso" && p.texto ? `${ficha}: ${corto(p.texto, 180)}` : ficha, marca, abrir: marca };
}

export type Destino = { tipo: "chat" | "ficha"; id: string };

/** De la notificación (o de la dirección, `/?abrir=chat:…`) al lugar. */
export function leerDestino(v: unknown): Destino | null {
  const m = typeof v === "string" ? /^(chat|ficha):([\w-]{1,64})$/.exec(v) : null;
  return m ? { tipo: m[1] as Destino["tipo"], id: m[2] } : null;
}
