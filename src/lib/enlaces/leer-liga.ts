import "server-only";

// Lee una liga para su vista previa. La lee el servidor una vez, cuando alguien la escribe: quien
// recibe el mensaje no toca ese sitio. Con límites: solo direcciones públicas (también en cada
// redirección y al resolver el nombre), 4 segundos en total y poco peso.

import { lookup as resolver, type LookupAddress } from "node:dns";
import { request as http, type IncomingMessage, type RequestOptions } from "node:http";
import { request as https } from "node:https";
import { esDireccionPermitida, esIpPublica } from "./ip";
import { leerMeta, nombreConocido, nombreEnRuta } from "./meta";

export interface LigaLeida {
  url: string;
  titulo: string;
  descripcion: string;
  /** La imagen como data URL: el navegador la achica y la guarda. */
  imagen: string | null;
}

const TIEMPO = 4000;
const TOPE_HTML = 1_000_000;
const TOPE_IMAGEN = 3_000_000;

/** Resuelve el nombre y se conecta justo a esa dirección: no puede cambiar entre revisar y pedir. */
const buscar: RequestOptions["lookup"] = (host, opciones, listo) => {
  resolver(host, { all: true, family: opciones.family }, (error, dirs: LookupAddress[]) => {
    const falla = error ?? (dirs.length && dirs.every((d) => esIpPublica(d.address)) ? null : new Error("Dirección no permitida"));
    const responde = listo as (e: Error | null, d?: string | LookupAddress[], f?: number) => void;
    if (falla) responde(falla);
    else if (opciones.all) responde(null, dirs);
    else responde(null, dirs[0].address, dirs[0].family);
  });
};

async function pedir(direccion: string, acepta: string, signal: AbortSignal): Promise<{ r: IncomingMessage; url: string }> {
  let u = new URL(direccion);
  for (let i = 0; i < 5; i++) {
    if (!esDireccionPermitida(u)) throw new Error("Dirección no permitida");
    const r = await new Promise<IncomingMessage>((bien, mal) => {
      (u.protocol === "https:" ? https : http)(
        u,
        { lookup: buscar, signal, headers: { accept: acepta, "accept-encoding": "identity", "accept-language": "es-MX,es;q=0.9,en;q=0.6", "user-agent": "Mozilla/5.0 (compatible; LinkPreview/1.0)" } },
        bien,
      )
        .on("error", mal)
        .end();
    });
    const a = r.headers.location;
    if (r.statusCode && r.statusCode >= 300 && r.statusCode < 400 && a) {
      r.destroy();
      u = new URL(a, u);
      continue;
    }
    if (r.statusCode !== 200 || (r.headers["content-encoding"] ?? "identity") !== "identity") {
      r.destroy();
      throw new Error("No se pudo leer");
    }
    return { r, url: u.href };
  }
  throw new Error("Demasiadas vueltas");
}

async function cuerpo(r: IncomingMessage, tope: number, hasta?: string): Promise<Buffer | null> {
  const partes: Buffer[] = [];
  let peso = 0;
  for await (const p of r as AsyncIterable<Buffer>) {
    partes.push(p);
    peso += p.length;
    if (hasta && (p.includes(hasta) || peso > tope)) break;
    if (peso > tope) return null;
  }
  return Buffer.concat(partes);
}

const tipoDe = (r: IncomingMessage) => (r.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
const ES_IMAGEN = /^image\/(jpeg|png|webp|gif|avif)$/;

async function imagenDe(r: IncomingMessage): Promise<string | null> {
  const tipo = tipoDe(r);
  if (!ES_IMAGEN.test(tipo)) {
    r.destroy();
    return null;
  }
  const datos = await cuerpo(r, TOPE_IMAGEN);
  return datos?.length ? `data:${tipo};base64,${datos.toString("base64")}` : null;
}

/** Nulo si la página no dice nada útil: la liga se manda igual, sin tarjeta. */
export async function leerLiga(url: string): Promise<LigaLeida | null> {
  if (url.length > 2000 || !URL.canParse(url)) return null;
  const signal = AbortSignal.timeout(TIEMPO);
  const conocido = nombreConocido(url);
  const base = { url, descripcion: "", imagen: null };
  try {
    const { r, url: final } = await pedir(url, "text/html,application/xhtml+xml,*/*;q=0.5", signal);
    const tipo = tipoDe(r);
    if (ES_IMAGEN.test(tipo)) return { ...base, titulo: nombreEnRuta(final) || "Imagen", imagen: await imagenDe(r) };
    if (!/html/.test(tipo)) {
      r.destroy();
      const titulo = nombreEnRuta(final);
      return titulo.includes(".") ? { ...base, titulo } : conocido ? { ...base, titulo: conocido } : null;
    }
    // Pide entrar con cuenta: lo que dice es «Iniciar sesión», no el documento.
    if (/^(accounts\.google\.com|login\.microsoftonline\.com|login\.live\.com)$/.test(new URL(final).hostname)) {
      r.destroy();
      return conocido ? { ...base, titulo: conocido } : null;
    }
    const juego = /charset=["']?([\w-]+)/i.exec(r.headers["content-type"] ?? "")?.[1] ?? "utf-8";
    const datos = (await cuerpo(r, TOPE_HTML, "</head>"))!;
    let html: string;
    try {
      html = new TextDecoder(juego).decode(datos);
    } catch {
      html = datos.toString("utf8");
    }
    const meta = leerMeta(html, final);
    const titulo = meta.titulo || conocido;
    if (!titulo) return null;
    const imagen = meta.imagen ? await pedir(meta.imagen, "image/webp,image/jpeg,image/png,image/*;q=0.5", signal).then((x) => imagenDe(x.r)).catch(() => null) : null;
    return { url, titulo, descripcion: meta.descripcion, imagen };
  } catch {
    return conocido ? { ...base, titulo: conocido } : null;
  }
}
