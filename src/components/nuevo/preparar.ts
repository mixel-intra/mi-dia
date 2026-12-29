// Deja un archivo listo para subir, en el propio navegador: las fotos se achican (de unos 4 MB a
// unos 400 KB, y sin la ubicación que guarda el teléfono) y el PDF saca su primera página en chico.

import { esPdf, LADO_DE_FOTO, LADO_DE_MINIATURA, type ArchivoListo, type Liga, type LigaLista } from "@/lib/tablero/adjuntos";

type Fuente = ImageBitmap | HTMLCanvasElement;

const aBlob = (c: HTMLCanvasElement, tipo: string, calidad: number) => new Promise<Blob | null>((listo) => c.toBlob(listo, tipo, calidad));

/** WebP; donde no se puede escribir (Safari), JPEG sobre blanco. */
async function achicar(f: Fuente, tope: number, calidad: number): Promise<{ blob: Blob; ancho: number; alto: number }> {
  const k = Math.min(1, tope / Math.max(f.width, f.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(f.width * k));
  c.height = Math.max(1, Math.round(f.height * k));
  const g = c.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(f, 0, 0, c.width, c.height);
  let blob = await aBlob(c, "image/webp", calidad);
  if (blob?.type !== "image/webp") {
    g.globalCompositeOperation = "destination-over";
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    blob = await aBlob(c, "image/jpeg", calidad);
  }
  const salida = { blob: blob!, ancho: c.width, alto: c.height };
  // Safari guarda la memoria del lienzo hasta que se vacía.
  c.width = c.height = 0;
  if (!blob) throw new Error("No se pudo leer la foto");
  return salida;
}

/** Se baja solo cuando alguien adjunta o abre un PDF. */
async function lector() {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  return pdfjs;
}

export interface PdfAbierto {
  paginas: number;
  /** Ancho entre alto de la primera página. */
  forma: number;
  pintar: (n: number, canvas: HTMLCanvasElement, ancho: number) => Promise<void>;
  cerrar: () => void;
}

/** Un PDF para leerlo aquí mismo, página por página. */
export async function abrirPdf(url: string): Promise<PdfAbierto> {
  const [pdfjs, r] = await Promise.all([lector(), fetch(url)]);
  if (!r.ok) throw new Error("No se pudo abrir");
  const tarea = pdfjs.getDocument({ data: new Uint8Array(await r.arrayBuffer()) });
  const doc = await tarea.promise;
  const base = (await doc.getPage(1)).getViewport({ scale: 1 });
  return {
    paginas: doc.numPages,
    forma: base.width / base.height,
    pintar: async (n, canvas, ancho) => {
      if (canvas.width && canvas.dataset.lista) return;
      canvas.dataset.lista = "1";
      const pagina = await doc.getPage(n);
      const uno = pagina.getViewport({ scale: 1 });
      const viewport = pagina.getViewport({ scale: (ancho * Math.min(2, window.devicePixelRatio || 1)) / uno.width });
      // Se pinta aparte: así no parpadea en blanco sobre la miniatura.
      const hoja = document.createElement("canvas");
      hoja.width = Math.ceil(viewport.width);
      hoja.height = Math.ceil(viewport.height);
      await pagina.render({ canvas: hoja, viewport, background: "#fff" }).promise;
      canvas.style.aspectRatio = `${hoja.width} / ${hoja.height}`;
      canvas.width = hoja.width;
      canvas.height = hoja.height;
      canvas.getContext("2d")!.drawImage(hoja, 0, 0);
      hoja.width = hoja.height = 0;
    },
    cerrar: () => void tarea.destroy(),
  };
}

async function primeraPagina(archivo: Blob): Promise<Blob | null> {
  const pdfjs = await lector();
  const tarea = pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()) });
  try {
    const pagina = await (await tarea.promise).getPage(1);
    const base = pagina.getViewport({ scale: 1 });
    const viewport = pagina.getViewport({ scale: (LADO_DE_MINIATURA * 1.3) / Math.max(base.width, base.height) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await pagina.render({ canvas, viewport, background: "#fff" }).promise;
    return (await achicar(canvas, LADO_DE_MINIATURA * 1.3, 0.8)).blob;
  } finally {
    void tarea.destroy();
  }
}

export async function prepararArchivo(archivo: File): Promise<ArchivoListo> {
  const nombre = archivo.name || (archivo.type.startsWith("image/") ? "Foto" : "Archivo");
  const base: ArchivoListo = { blob: archivo, mini: null, nombre, mime: archivo.type || "application/octet-stream", ancho: null, alto: null };
  if (esPdf(base)) return { ...base, mini: await primeraPagina(archivo).catch(() => null) };
  if (!archivo.type.startsWith("image/") || archivo.type === "image/svg+xml") return base;
  let foto: ImageBitmap;
  try {
    foto = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  } catch {
    // Un formato que este navegador no abre (HEIC en Chrome): va tal cual, como archivo.
    return base;
  }
  try {
    const mini = (await achicar(foto, LADO_DE_MINIATURA, 0.75)).blob;
    // Un GIF perdería el movimiento.
    if (archivo.type === "image/gif") return { ...base, mini, ancho: foto.width, alto: foto.height };
    const f = await achicar(foto, LADO_DE_FOTO, 0.8);
    return { ...base, blob: f.blob, mime: f.blob.type, ancho: f.ancho, alto: f.alto, mini };
  } finally {
    foto.close();
  }
}

/** La imagen de la página, en chico, para guardarla con el mensaje. */
export async function prepararLiga(l: Liga): Promise<LigaLista> {
  const { imagen, ...resto } = l;
  if (!imagen) return { ...resto, mini: null };
  try {
    const foto = await createImageBitmap(await (await fetch(imagen)).blob());
    // Un puntito o un ícono no ilustra nada.
    const mini = Math.min(foto.width, foto.height) < 48 ? null : (await achicar(foto, LADO_DE_MINIATURA, 0.75)).blob;
    foto.close();
    return { ...resto, mini };
  } catch {
    return { ...resto, mini: null };
  }
}
