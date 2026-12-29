"use client";

// Adjuntos y ligas (docs/02, sección 38): cómo se ven en un mensaje, en la bandeja antes de enviar
// y en la ficha.

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from "react";
import { ARCHIVOS_A_LA_VEZ, avisoDePeso, esFoto, esPdf, extension, ligaCorta, pesoCorto, primeraLiga, seAbre, sitioDe, TOPE_DE_ARCHIVO, trozos, type Archivo, type ArchivoListo, type Liga, type LigaLista } from "@/lib/tablero/adjuntos";
import { Icono } from "./iconos";
import { useMundo } from "./mundo";
import { prepararArchivo } from "./preparar";

const frena = (e: MouseEvent) => e.stopPropagation();

/** El anillo que se llena mientras sube. */
export function Anillo({ avance }: { avance?: number }) {
  return (
    <svg className={`n-anillo${avance === undefined ? " gira" : ""}`} viewBox="0 0 36 36" role="progressbar" aria-label="Subiendo" aria-valuenow={avance === undefined ? undefined : Math.round(avance * 100)}>
      <circle cx="18" cy="18" r="15" />
      <circle cx="18" cy="18" r="15" pathLength={100} strokeDasharray={`${avance === undefined ? 28 : Math.max(4, avance * 100)} 100`} />
    </svg>
  );
}

function Hoja({ nombre }: { nombre: string }) {
  return (
    <span className="n-hoja" aria-hidden="true">
      {extension(nombre) || <Icono i="clip" />}
    </span>
  );
}

const datosDe = (a: Pick<Archivo, "nombre" | "bytes">) => [extension(a.nombre), a.bytes ? pesoCorto(a.bytes) : ""].filter(Boolean).join(" · ");

/** El archivo dentro de su mensaje. La foto llega borrosa y se aclara conforme sube. */
export function ArchivoEnMensaje({ a, alVer }: { a: Archivo; alVer: (a: Archivo) => void }) {
  const sube = a.avance !== undefined;
  const estilo = (sube ? { "--av": a.avance } : {}) as CSSProperties;
  if (esFoto(a)) {
    const ancho = a.ancho ?? 4;
    const alto = a.alto ?? 3;
    return (
      <button
        type="button"
        className={`n-img${sube ? " sube" : ""}`}
        aria-label={`Ver foto ${a.nombre}`}
        disabled={sube}
        // Muy larga o muy ancha se recorta aquí; completa se ve al abrirla.
        style={{ ...estilo, aspectRatio: String(Math.min(1.9, Math.max(0.72, ancho / alto))) }}
        onClick={(e) => {
          e.stopPropagation();
          alVer(a);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- es privada y ya viene en chico */}
        <img src={a.chica ?? a.url} alt="" draggable={false} />
        {sube ? <Anillo avance={a.avance} /> : null}
      </button>
    );
  }
  const cuerpo = (
    <>
      {esPdf(a) && a.chica ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="n-pag" src={a.chica} alt="" draggable={false} />
      ) : null}
      <span className="n-arc">
        {sube ? <Anillo avance={a.avance} /> : <Hoja nombre={a.nombre} />}
        <span>
          <b>{a.nombre}</b>
          <small>{datosDe(a)}</small>
        </span>
      </span>
    </>
  );
  const clase = `n-doc${sube ? " sube" : ""}`;
  return sube ? (
    <span className={clase} style={estilo}>
      {cuerpo}
    </span>
  ) : (
    <a className={clase} href={a.url} target="_blank" rel="noopener" download={seAbre(a) ? undefined : a.nombre} onClick={frena}>
      {cuerpo}
    </a>
  );
}

function CuerpoDeLiga({ l }: { l: Liga }) {
  return (
    <>
      {l.imagen ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={l.imagen} alt="" draggable={false} />
      ) : null}
      <span>
        <b>{l.titulo}</b>
        {l.descripcion ? <span>{l.descripcion}</span> : null}
        <small>{sitioDe(l.url)}</small>
      </span>
    </>
  );
}

export function LigaEnMensaje({ l }: { l: Liga }) {
  return (
    <a className="n-liga" href={l.url} target="_blank" rel="noopener noreferrer" onClick={frena}>
      <CuerpoDeLiga l={l} />
    </a>
  );
}

/** El texto con sus ligas para tocar. */
export function ConLigas({ texto }: { texto: string }) {
  return trozos(texto).map((t, i) =>
    t.url ? (
      <a key={i} className="n-href" href={t.url} title={t.url} target="_blank" rel="noopener noreferrer" onClick={frena}>
        {ligaCorta(t.texto)}
      </a>
    ) : (
      t.texto
    ),
  );
}

/** La foto en grande. Tocar o Esc la cierra. */
export function Visor({ a, alCerrar }: { a: Archivo; alCerrar: () => void }) {
  const caja = useRef<HTMLDialogElement>(null);
  const [lista, setLista] = useState(false);
  useEffect(() => {
    const d = caja.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={caja} className="n-visor" aria-label={a.nombre} onClose={alCerrar} onClick={() => caja.current?.close()} onPointerDown={(e) => e.stopPropagation()}>
      <button type="button" className="n-x" aria-label="Cerrar foto">
        <Icono i="x" />
      </button>
      {/* La miniatura mientras llega la grande. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {lista || !a.chica ? null : <img src={a.chica} alt="" style={{ width: a.ancho ?? undefined, aspectRatio: a.ancho && a.alto ? `${a.ancho} / ${a.alto}` : undefined }} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={lista || !a.chica ? "" : "espera"} src={a.url} alt={a.nombre} onLoad={() => setLista(true)} />
    </dialog>
  );
}

// ── Elegir, pegar y soltar ──

/** Lo que cabe se prepara; lo que no, se dice cómo mandarlo. */
export function usePreparar(decir?: (texto: string) => void): (archivos: readonly File[], alListo: (a: ArchivoListo, i: number) => void, alFallar?: (i: number) => void) => void {
  const mundo = useMundo();
  const alError = decir ?? mundo.alError;
  return useCallback(
    (archivos, alListo, alFallar) => {
      archivos.forEach((f, i) => {
        void prepararArchivo(f)
          .then((a) => {
            if (a.blob.size > TOPE_DE_ARCHIVO) throw new Error(avisoDePeso(a.nombre, a.blob.size));
            if (!a.blob.size) throw new Error(`«${a.nombre}» está vacío.`);
            alListo(a, i);
          })
          .catch((e: unknown) => {
            alError(e instanceof Error && e.message.startsWith("«") ? e.message : "No se pudo leer ese archivo.");
            alFallar?.(i);
          });
      });
    },
    [alError],
  );
}

/** Soltar archivos sobre la página del panel (o la ventana de crear) donde está `ref`. Devuelve si hay algo encima. */
export function useSoltar(ref: RefObject<HTMLElement | null>, activo: boolean, alSoltar: (archivos: File[]) => void): boolean {
  const [encima, setEncima] = useState(false);
  const vivo = useRef(alSoltar);
  useEffect(() => {
    vivo.current = alSoltar;
  });
  useEffect(() => {
    const zona = activo ? ref.current?.closest<HTMLElement>(".n-pg, .n-crear") : null;
    if (!zona) return;
    let dentro = 0;
    const trae = (e: DragEvent) => Boolean(e.dataTransfer?.types.includes("Files"));
    const entra = (e: DragEvent) => {
      if (trae(e) && ++dentro === 1) setEncima(true);
    };
    const sale = (e: DragEvent) => {
      if (trae(e) && dentro > 0 && --dentro === 0) setEncima(false);
    };
    const sobre = (e: DragEvent) => {
      if (trae(e)) e.preventDefault();
    };
    const suelta = (e: DragEvent) => {
      if (!trae(e)) return;
      e.preventDefault();
      dentro = 0;
      setEncima(false);
      vivo.current([...(e.dataTransfer?.files ?? [])]);
    };
    zona.addEventListener("dragenter", entra);
    zona.addEventListener("dragleave", sale);
    zona.addEventListener("dragover", sobre);
    zona.addEventListener("drop", suelta);
    return () => {
      zona.removeEventListener("dragenter", entra);
      zona.removeEventListener("dragleave", sale);
      zona.removeEventListener("dragover", sobre);
      zona.removeEventListener("drop", suelta);
      setEncima(false);
    };
  }, [ref, activo]);
  return encima;
}

export const AquiSueltas = () => (
  <div className="n-suelta-aqui" aria-hidden="true">
    <Icono i="clip" />
    Suéltalo aquí
  </div>
);

// ── La bandeja antes de enviar ──

interface EnBandeja {
  id: number;
  nombre: string;
  listo: ArchivoListo | null;
  ver: string | null;
}

let folio = 0;

/** `decir`: dónde se cuenta lo que no cupo (en una ventana, adentro; si no, en el aviso de siempre). */
export function useBandeja(decir?: (texto: string) => void) {
  const mundo = useMundo();
  const alError = decir ?? mundo.alError;
  const preparar = usePreparar(decir);
  const [bandeja, setBandeja] = useState<EnBandeja[]>([]);
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const agregar = (archivos: readonly File[]) => {
    const caben = archivos.slice(0, ARCHIVOS_A_LA_VEZ - bandeja.length);
    if (caben.length < archivos.length) alError(`Van hasta ${ARCHIVOS_A_LA_VEZ} a la vez.`);
    const nuevos = caben.map((f) => ({ id: ++folio, nombre: f.name, listo: null, ver: null }));
    setBandeja((b) => [...b, ...nuevos]);
    preparar(
      caben,
      (listo, i) => {
        const ver = listo.mini ? URL.createObjectURL(listo.mini) : null;
        if (ver) urls.current.push(ver);
        setBandeja((b) => b.map((x) => (x.id === nuevos[i].id ? { ...x, listo, ver } : x)));
      },
      (i) => setBandeja((b) => b.filter((x) => x.id !== nuevos[i].id)),
    );
  };
  return { bandeja, agregar, quitar: (id: number) => setBandeja((b) => b.filter((x) => x.id !== id)), poner: setBandeja };
}

export function Bandeja({ lista, alQuitar }: { lista: EnBandeja[]; alQuitar: (id: number) => void }) {
  return (
    <ul className="n-bandeja" aria-label="Por enviar">
      {lista.map((x) => (
        <li key={x.id} className={x.listo ? "" : "carga"} title={x.nombre}>
          {x.ver ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={x.ver} alt={x.nombre} />
          ) : x.listo ? (
            <>
              <Hoja nombre={x.nombre} />
              <small>{x.nombre}</small>
            </>
          ) : (
            <Anillo />
          )}
          <button type="button" aria-label={`Quitar ${x.nombre}`} onClick={() => alQuitar(x.id)}>
            <Icono i="x" />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** La vista previa de la primera liga del texto; `espera` sirve para mandarla aunque no haya llegado. */
export function useLiga(texto: string) {
  const { verLiga } = useMundo();
  const [vista, setVista] = useState<{ url: string; liga: LigaLista | null; imagen: string | null } | null>(null);
  const [sin, setSin] = useState<string | null>(null);
  const url = primeraLiga(texto);
  useEffect(() => {
    if (!url || url === sin) return;
    let vigente = true;
    let imagen: string | null = null;
    // Un respiro: mientras se teclea la dirección no se pide cada letra.
    const t = window.setTimeout(() => {
      void verLiga(url).then((liga) => {
        if (!vigente) return;
        imagen = liga?.mini ? URL.createObjectURL(liga.mini) : null;
        setVista({ url, liga, imagen });
      });
    }, 450);
    return () => {
      vigente = false;
      clearTimeout(t);
      if (imagen) URL.revokeObjectURL(imagen);
    };
  }, [url, sin, verLiga]);
  const quitada = url === sin;
  const lista = vista && vista.url === url ? vista : null;
  return {
    /** Nada, «cargando» o la tarjeta. */
    tarjeta: !url || quitada || (lista && !lista.liga) ? null : lista ? { ...lista.liga!, imagen: lista.imagen } : ("cargando" as const),
    quitar: () => setSin(url),
    espera: () => (url && !quitada ? verLiga(url) : undefined),
  };
}

export function LigaPorEnviar({ liga, alQuitar }: { liga: Liga | "cargando"; alQuitar: () => void }) {
  return (
    <div className={`n-por-liga${liga === "cargando" ? " carga" : ""}`} aria-busy={liga === "cargando"}>
      {liga === "cargando" ? (
        <>
          <i />
          <span>
            <i />
            <i />
          </span>
        </>
      ) : (
        <CuerpoDeLiga l={liga} />
      )}
      <button type="button" className="n-x" aria-label="Quitar vista previa" onClick={alQuitar}>
        <Icono i="x" />
      </button>
    </div>
  );
}

// ── En la ficha ──

/**
 * Los archivos de una ficha. Salen si hay; adjuntar (`mas`) espera en «Más detalles», y también se
 * pueden soltar encima (`suelta`). Si la ficha tiene plática, el clip de abajo es el único.
 */
export function ArchivosDeFicha({ fichaId, mas, suelta, duena, alContar }: { fichaId: string; mas?: boolean; suelta?: boolean; duena?: boolean; alContar?: (n: number) => void }) {
  const { yo, archivosDe, adjuntar, quitarArchivo, alError } = useMundo();
  const preparar = usePreparar();
  const [lista, setLista] = useState<Archivo[]>([]);
  const [viendo, setViendo] = useState<Archivo | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let vigente = true;
    archivosDe(fichaId).then(
      (l) => vigente && setLista((antes) => [...l, ...antes.filter((a) => a.avance !== undefined)]),
      () => undefined,
    );
    return () => {
      vigente = false;
    };
  }, [fichaId, archivosDe]);
  useEffect(() => alContar?.(lista.length), [alContar, lista.length]);
  const agregar = (archivos: readonly File[]) => {
    if (archivos.length > ARCHIVOS_A_LA_VEZ) alError(`Van hasta ${ARCHIVOS_A_LA_VEZ} a la vez.`);
    preparar(archivos.slice(0, ARCHIVOS_A_LA_VEZ), (a) => {
      const id = `tmp-${++folio}`;
      const chica = a.mini ? URL.createObjectURL(a.mini) : null;
      const cambia = (c: Partial<Archivo>) => setLista((l) => l.map((x) => (x.id === id ? { ...x, ...c } : x)));
      setLista((l) => [...l, { id, nombre: a.nombre, mime: a.mime, bytes: a.blob.size, ancho: a.ancho, alto: a.alto, url: "", chica, de: yo, avance: 0 }]);
      adjuntar(fichaId, a, (avance) => cambia({ avance })).then(
        (listo) => cambia({ ...listo, chica: chica ?? listo.chica, avance: undefined }),
        () => {
          setLista((l) => l.filter((x) => x.id !== id));
          alError(`No se pudo subir «${a.nombre}». Revisa tu conexión.`);
        },
      );
    });
  };
  const encima = useSoltar(caja, Boolean(suelta), agregar);
  const quitar = (a: Archivo) => {
    setLista((l) => l.filter((x) => x.id !== a.id));
    quitarArchivo(a.id).catch(() => {
      setLista((l) => [...l, a]);
      alError("No se pudo quitar. Revisa tu conexión.");
    });
  };
  return (
    <div ref={caja} className="n-archivos">
      {lista.length ? (
        <ul aria-label="Archivos">
          {lista.map((a) => {
            const sube = a.avance !== undefined;
            const cara = (
              <>
                {sube ? (
                  <Anillo avance={a.avance} />
                ) : a.chica ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.chica} alt="" />
                ) : (
                  <Hoja nombre={a.nombre} />
                )}
                <span>
                  <b>{a.nombre}</b>
                  <small>{sube ? "Subiendo" : datosDe(a)}</small>
                </span>
              </>
            );
            return (
              <li key={a.id}>
                {sube ? (
                  <span className="n-fila">{cara}</span>
                ) : esFoto(a) ? (
                  <button type="button" className="n-fila" onClick={() => setViendo(a)}>
                    {cara}
                  </button>
                ) : (
                  <a className="n-fila" href={a.url} target="_blank" rel="noopener" download={seAbre(a) ? undefined : a.nombre}>
                    {cara}
                  </a>
                )}
                {!sube && (duena || a.de === yo) ? (
                  <button type="button" className="n-x" aria-label={`Quitar ${a.nombre}`} title="Quitar" onClick={() => quitar(a)}>
                    <Icono i="x" />
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      {mas ? (
        <button type="button" className="n-adj" onClick={() => campo.current?.click()}>
          <Icono i="clip" />
          Adjuntar archivo
        </button>
      ) : null}
      <input
        ref={campo}
        type="file"
        multiple
        hidden
        aria-label="Archivos para la ficha"
        onChange={(e) => {
          agregar([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      {encima ? <AquiSueltas /> : null}
      {viendo ? <Visor a={viendo} alCerrar={() => setViendo(null)} /> : null}
    </div>
  );
}
