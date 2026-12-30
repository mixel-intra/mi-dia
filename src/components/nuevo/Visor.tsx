"use client";

// Fotos y archivos en grande (docs/02, sección 47): se recorren de lado, con sus miniaturas abajo.
// La foto sale de donde se tocó y regresa ahí. El PDF se lee; lo demás enseña qué es y se descarga.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as Punta } from "react";
import { esFoto, esPdf, extension, paraBajar, pesoCorto, type Archivo } from "@/lib/tablero/adjuntos";
import { cuandoLargo, type Movimiento } from "@/lib/tablero/chats";
import { movimientoReducido } from "../tablero/useFlip";
import { AccionesEnGrande } from "./AccionesEnGrande";
import { Icono } from "./iconos";
import { Menu, type Opcion } from "./Menu";
import { useMundo } from "./mundo";
import { abrirPdf, type PdfAbierto } from "./preparar";

const CURVA = "cubic-bezier(.32,.72,0,1)";
const HUECO = 33;
const entre = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const anchoEnTira = (a: Archivo) => (esFoto(a) && a.ancho && a.alto ? entre(Math.round((54 * a.ancho) / a.alto), 34, 96) : 42);

/** Donde se ve ese archivo en la página, si está a la vista. */
function enLaPagina(id: string): DOMRect | null {
  for (const el of document.querySelectorAll<HTMLElement>("[data-pieza]")) {
    if (el.dataset.pieza !== id || el.closest("[inert], [aria-hidden='true']")) continue;
    const r = el.getBoundingClientRect();
    if (r.width && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth) return r;
  }
  return null;
}

function Foto({ a }: { a: Archivo }) {
  const [lista, setLista] = useState(false);
  const [medida, setMedida] = useState(a.ancho && a.alto ? { w: a.ancho, h: a.alto } : null);
  const medir = (i: HTMLImageElement, final: boolean) => {
    if (final) setLista(true);
    if (final || !medida) setMedida((m) => (a.ancho && a.alto ? m : { w: i.naturalWidth, h: i.naturalHeight }));
  };
  return (
    <div className="n-gf" style={medida ? ({ "--r": medida.w / medida.h, "--w": `${medida.w}px` } as CSSProperties) : undefined}>
      {/* La miniatura mientras llega la grande. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {lista || !a.chica ? null : <img src={a.chica} alt="" draggable={false} onLoad={(e) => medir(e.currentTarget, false)} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={lista ? "" : "espera"} src={a.url} alt={a.nombre} draggable={false} onLoad={(e) => medir(e.currentTarget, true)} />
    </div>
  );
}

export function Bajar({ a, children, ...resto }: { a: Archivo } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a href={paraBajar(a.url)} download={a.nombre} draggable={false} {...resto}>
      {children}
    </a>
  );
}

function SinVista({ a }: { a: Archivo }) {
  return (
    <div className="n-sinv">
      <span aria-hidden="true">{extension(a.nombre) || <Icono i="clip" />}</span>
      <b>{a.nombre}</b>
      <small>{a.bytes ? pesoCorto(a.bytes) : ""}</small>
      <Bajar a={a} className="n-bt si">
        Descargar
      </Bajar>
    </div>
  );
}

/** Cada página se pinta al acercarse y se suelta al alejarse: un PDF largo no llena la memoria. */
function PaginasPdf({ a }: { a: Archivo }) {
  const [pdf, setPdf] = useState<PdfAbierto | null>(null);
  const [falla, setFalla] = useState(false);
  const rollo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let vigente = true;
    let abierto: PdfAbierto | null = null;
    abrirPdf(a.url).then(
      (p) => {
        if (!vigente) return p.cerrar();
        abierto = p;
        setPdf(p);
      },
      () => vigente && setFalla(true),
    );
    return () => {
      vigente = false;
      abierto?.cerrar();
    };
  }, [a.url]);
  useEffect(() => {
    const caja = rollo.current;
    if (!pdf || !caja) return;
    const o = new IntersectionObserver(
      (l) => {
        for (const { target, isIntersecting } of l) {
          const c = target as HTMLCanvasElement;
          if (isIntersecting) void pdf.pintar(Number(c.dataset.n), c, c.clientWidth).catch(() => undefined);
          else c.width = c.height = 0;
        }
      },
      { root: caja, rootMargin: "120% 0px" },
    );
    caja.querySelectorAll("canvas").forEach((c) => o.observe(c));
    return () => o.disconnect();
  }, [pdf]);
  if (falla) return <SinVista a={a} />;
  return (
    <div className="n-pdf" ref={rollo} tabIndex={0} role="document" aria-label={a.nombre} aria-busy={!pdf}>
      {pdf ? (
        Array.from({ length: pdf.paginas }, (_, i) => (
          <canvas key={i} data-n={i + 1} role="img" aria-label={`Página ${i + 1} de ${pdf.paginas}`} style={{ aspectRatio: String(pdf.forma), backgroundImage: !i && a.chica ? `url("${a.chica}")` : undefined }} />
        ))
      ) : (
        <span className="n-espera" style={a.chica ? { backgroundImage: `url("${a.chica}")` } : undefined} />
      )}
    </div>
  );
}

const Mini = ({ a }: { a: Archivo }) =>
  a.chica ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={a.chica} alt="" draggable={false} loading="lazy" />
  ) : esFoto(a) ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={a.url} alt="" draggable={false} loading="lazy" />
  ) : (
    <span>{extension(a.nombre)}</span>
  );

interface Gesto {
  puntas: Map<number, { x: number; y: number }>;
  x: number;
  y: number;
  t: number;
  eje: "" | "x" | "y" | "mueve" | "pellizca";
  z: { s: number; x: number; y: number };
  d: number;
  tocado: Element | null;
}

interface PropsVisor {
  a: Archivo;
  /** Lo que se puede recorrer, con `a` entre ellos. */
  lista: readonly Archivo[];
  /** El mensaje que lo trae: con él salen reaccionar, responder y destacar junto a descargar. */
  mensajeDe?: (a: Archivo) => Movimiento | undefined;
  alResponder?: (m: Movimiento) => void;
  /** Lo que va en los tres puntos, si algo; al elegirlo se cierra y luego se hace. */
  opcionesDe?: (a: Archivo) => Opcion[];
  alCerrar: () => void;
}

export function Visor({ a, lista: todas, mensajeDe, alResponder, opcionesDe, alCerrar }: PropsVisor) {
  const { yo, nombre, zona, hoy } = useMundo();
  // Lo que llegue mientras se mira no mueve lo que se está viendo.
  const [lista] = useState(() => (todas.some((x) => x.id === a.id) ? [...todas] : [a]));
  const [k, setK] = useState(() => Math.max(0, lista.findIndex((x) => x.id === a.id)));
  const [ya, setYa] = useState(false);
  const [solo, setSolo] = useState(false);
  const [mas, setMas] = useState<HTMLElement | null>(null);
  const caja = useRef<HTMLDialogElement>(null);
  const pista = useRef<HTMLDivElement>(null);
  const negro = useRef<HTMLDivElement>(null);
  const z = useRef({ s: 1, x: 0, y: 0 });
  const gesto = useRef<Gesto | null>(null);
  const toque = useRef({ t: 0, reloj: 0 });
  const yendose = useRef(false);
  const luego = useRef<(() => void) | null>(null);
  const actual = lista[k];
  const mensaje = mensajeDe?.(actual);
  const opciones = opcionesDe?.(actual) ?? [];
  const vivo = useRef({ k, alCerrar });
  useEffect(() => {
    vivo.current = { k, alCerrar };
  });

  const lam = useCallback(() => pista.current?.children[vivo.current.k] as HTMLElement | undefined, []);
  const foto = useCallback(() => lam()?.querySelector<HTMLElement>(".n-gf") ?? null, [lam]);

  /** Una copia de la foto viaja de un lugar a otro mientras la de verdad espera. */
  const volar = useCallback((de: DOMRect, a: DOMRect, bordes: [number, number], alTerminar: () => void) => {
    const gf = foto();
    const im = gf?.querySelector<HTMLImageElement>("img:not(.espera)") ?? gf?.querySelector("img");
    if (!gf || !im || !caja.current) return alTerminar();
    const copia = document.createElement("img");
    copia.src = im.currentSrc || im.src;
    copia.alt = "";
    copia.className = "n-vuela";
    const en = (r: DOMRect, b: number) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: `${b}px` });
    caja.current.append(copia);
    gf.style.visibility = "hidden";
    const fin = () => {
      gf.style.visibility = "";
      copia.remove();
      alTerminar();
    };
    const an = copia.animate([en(de, bordes[0]), en(a, bordes[1])], { duration: 400, easing: CURVA, fill: "both" });
    an.onfinish = fin;
    an.oncancel = fin;
  }, [foto]);

  const cerrar = useCallback(() => {
    const d = caja.current;
    if (!d || yendose.current) return;
    yendose.current = true;
    const listo = () => d.open && d.close();
    if (movimientoReducido()) return listo();
    setYa(false);
    const gf = foto();
    const a = gf && enLaPagina(lista[vivo.current.k].id);
    if (gf && a) volar(gf.getBoundingClientRect(), a, [10, 14], listo);
    else window.setTimeout(listo, 260);
  }, [lista, volar, foto]);

  useLayoutEffect(() => {
    const d = caja.current;
    if (!d) return;
    if (!d.open) d.showModal();
    const raf = requestAnimationFrame(() => {
      setYa(true);
      const gf = foto();
      const de = gf && enLaPagina(lista[vivo.current.k].id);
      const a = gf?.getBoundingClientRect();
      if (de && a?.width && !movimientoReducido()) volar(de, a, [14, 10], () => undefined);
    });
    return () => cancelAnimationFrame(raf);
  }, [lista, volar, foto]);

  // ── Acercar ──
  const ponerZ = (n: { s: number; x: number; y: number }, suave = false) => {
    const gf = foto();
    if (!gf) return;
    const w = gf.offsetWidth * n.s;
    const h = gf.offsetHeight * n.s;
    const mx = Math.max(0, (w - window.innerWidth) / 2);
    const my = Math.max(0, (h - window.innerHeight) / 2);
    z.current = n.s <= 1 && suave ? { s: 1, x: 0, y: 0 } : { s: n.s, x: entre(n.x, -mx, mx), y: entre(n.y, -my, my) };
    const v = z.current;
    gf.style.transition = suave && !movimientoReducido() ? `transform .38s ${CURVA}` : "none";
    gf.style.transform = v.s === 1 ? "" : `translate(${v.x}px, ${v.y}px) scale(${v.s})`;
    gf.classList.toggle("cerca", v.s > 1);
  };
  /** Acerca hasta `s` sin mover el punto que se está señalando. */
  const acercar = (s: number, px: number, py: number, suave = false, desde = z.current) => {
    const gf = foto();
    if (!gf) return;
    const r = lam()!.getBoundingClientRect();
    const est = getComputedStyle(lam()!);
    const cx = r.left + r.width / 2;
    const cy = r.top + (parseFloat(est.paddingTop) + r.height - parseFloat(est.paddingBottom)) / 2;
    const f = s / desde.s;
    ponerZ({ s, x: px - cx - (px - cx - desde.x) * f, y: py - cy - (py - cy - desde.y) * f }, suave);
  };

  const irA = (n: number) => {
    const p = entre(n, 0, lista.length - 1);
    if (z.current.s !== 1) ponerZ({ s: 1, x: 0, y: 0 }, true);
    z.current = { s: 1, x: 0, y: 0 };
    if (pista.current) {
      pista.current.style.transition = "";
      pista.current.style.transform = `translateX(${-p * 100}%)`;
    }
    setK(p);
  };

  const irAhora = useRef(irA);
  const acercarAhora = useRef<(e: WheelEvent) => void>(() => undefined);
  const moverAhora = useRef<(e: WheelEvent) => void>(() => undefined);
  useEffect(() => {
    irAhora.current = irA;
    acercarAhora.current = (e) => acercar(entre(z.current.s * Math.exp(-e.deltaY * 0.012), 1, 5), e.clientX, e.clientY);
    moverAhora.current = (e) => ponerZ({ s: z.current.s, x: z.current.x - e.deltaX, y: z.current.y - e.deltaY });
  });

  useEffect(() => {
    const d = caja.current;
    if (!d) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      irAhora.current(vivo.current.k + (e.key === "ArrowRight" ? 1 : -1));
    };
    // En la compu: dos dedos de lado cambian de foto y pellizcar acerca. Un impulso, una foto.
    let suma = 0;
    let frenado = false;
    let quieto = 0;
    const rueda = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault();
        return acercarAhora.current(e);
      }
      if (z.current.s > 1) {
        e.preventDefault();
        return moverAhora.current(e);
      }
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      clearTimeout(quieto);
      quieto = window.setTimeout(() => {
        suma = 0;
        frenado = false;
      }, 110);
      suma += e.deltaX;
      if (frenado || Math.abs(suma) < 50) return;
      frenado = true;
      irAhora.current(vivo.current.k + Math.sign(suma));
    };
    d.addEventListener("keydown", tecla);
    d.addEventListener("wheel", rueda, { passive: false });
    const reloj = toque.current;
    return () => {
      d.removeEventListener("keydown", tecla);
      d.removeEventListener("wheel", rueda);
      clearTimeout(quieto);
      clearTimeout(reloj.reloj);
    };
  }, []);
  // ── Con el dedo o el ratón ──
  const baja = (e: Punta<HTMLDivElement>) => {
    if (e.button || (e.target as Element).closest("a, button")) return;
    const g = gesto.current;
    if (g) {
      if (g.puntas.size > 1 || !foto()) return;
      g.puntas.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [p, q] = [...g.puntas.values()];
      Object.assign(g, { eje: "pellizca", d: Math.hypot(p.x - q.x, p.y - q.y) || 1, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, z: { ...z.current } });
      pista.current!.style.transform = `translateX(${-k * 100}%)`;
      return;
    }
    gesto.current = { puntas: new Map([[e.pointerId, { x: e.clientX, y: e.clientY }]]), x: e.clientX, y: e.clientY, t: e.timeStamp, eje: "", z: { ...z.current }, d: 1, tocado: e.target as Element };
  };
  const mueve = (e: Punta<HTMLDivElement>) => {
    const g = gesto.current;
    if (!g?.puntas.has(e.pointerId)) return;
    g.puntas.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.eje === "pellizca") {
      if (g.puntas.size < 2) return;
      const [p, q] = [...g.puntas.values()];
      const mx = (p.x + q.x) / 2;
      const my = (p.y + q.y) / 2;
      acercar(entre((g.z.s * Math.hypot(p.x - q.x, p.y - q.y)) / g.d, 0.85, 5), g.x, g.y, false, g.z);
      ponerZ({ s: z.current.s, x: z.current.x + mx - g.x, y: z.current.y + my - g.y });
      return;
    }
    const x = e.clientX - g.x;
    const y = e.clientY - g.y;
    if (!g.eje) {
      if (Math.hypot(x, y) < 8) return;
      if (g.z.s > 1) g.eje = "mueve";
      else if (Math.abs(x) > Math.abs(y)) g.eje = "x";
      // Un PDF hacia abajo se lee, no se cierra.
      else if (y > 0 && !g.tocado?.closest(".n-pdf")) g.eje = "y";
      else return void (gesto.current = null);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // El dedo ya se levantó.
      }
    }
    if (g.eje === "mueve") return ponerZ({ s: g.z.s, x: g.z.x + x, y: g.z.y + y });
    if (g.eje === "x") {
      const borde = (k === 0 && x > 0) || (k === lista.length - 1 && x < 0);
      pista.current!.style.transition = "none";
      pista.current!.style.transform = `translateX(calc(${-k * 100}% + ${borde ? x * 0.3 : x}px))`;
      return;
    }
    const abajo = Math.max(0, y);
    lam()!.style.transition = "none";
    lam()!.style.transform = `translate(${x * 0.5}px, ${abajo}px) scale(${1 - Math.min(0.3, abajo / 1400)})`;
    negro.current!.style.opacity = String(1 - Math.min(0.8, abajo / 420));
  };
  const suelta = (e: Punta<HTMLDivElement>) => {
    const g = gesto.current;
    if (!g?.puntas.has(e.pointerId)) return;
    if (g.eje === "pellizca") {
      g.puntas.delete(e.pointerId);
      if (g.puntas.size) return;
      gesto.current = null;
      return ponerZ(z.current, true);
    }
    gesto.current = null;
    const x = e.clientX - g.x;
    const y = e.clientY - g.y;
    const cancelado = e.type === "pointercancel";
    if (g.eje === "x") {
      const rapido = Math.abs(x / Math.max(1, e.timeStamp - g.t)) > 0.45;
      return irA(!cancelado && (Math.abs(x) > window.innerWidth * 0.22 || rapido) ? k - Math.sign(x) : k);
    }
    if (g.eje === "y") {
      negro.current!.style.opacity = "";
      if (!cancelado && y > 110) return cerrar();
      lam()!.style.transition = `transform .38s ${CURVA}`;
      lam()!.style.transform = "";
      return;
    }
    if (g.eje || cancelado) return;
    if (!g.tocado?.closest(".n-gf, canvas, .n-espera, .n-sinv")) return cerrar();
    if (!foto()) return;
    const cerca = () => acercar(z.current.s > 1 ? 1 : 2.2, e.clientX, e.clientY, true);
    if (e.pointerType === "mouse") return cerca();
    clearTimeout(toque.current.reloj);
    if (e.timeStamp - toque.current.t < 300) {
      toque.current.t = 0;
      return cerca();
    }
    toque.current.t = e.timeStamp;
    // Un toque deja la foto sola; dos la acercan.
    toque.current.reloj = window.setTimeout(() => setSolo((s) => !s), 280);
  };

  // ── La tira de abajo ──
  const peina = useRef<{ x: number; k: number; movio: boolean } | null>(null);
  const corrido = k * HUECO + 11 + anchoEnTira(actual) / 2;
  const quien = actual.de === yo ? "Tú" : actual.de ? nombre(actual.de) : "";
  const varios = lista.length > 1;
  return (
    <dialog
      ref={caja}
      className={`n-visor${ya ? " ya" : ""}${solo ? " solo" : ""}`}
      aria-label="Fotos y archivos"
      onClose={() => {
        alCerrar();
        luego.current?.();
      }}
      onCancel={(e) => {
        e.preventDefault();
        cerrar();
      }}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="n-negro" ref={negro} />
      <div className="n-pista" ref={pista} style={{ transform: `translateX(${-k * 100}%)` }} onPointerDown={baja} onPointerMove={mueve} onPointerUp={suelta} onPointerCancel={suelta}>
        {lista.map((x, i) => (
          <div className="n-lam" key={x.id} inert={i !== k}>
            {Math.abs(i - k) > 1 ? null : esFoto(x) ? <Foto a={x} /> : esPdf(x) ? i === k ? <PaginasPdf a={x} /> : null : <SinVista a={x} />}
          </div>
        ))}
      </div>
      <div className="n-varr">
        <button type="button" className="n-x" aria-label="Cerrar" title="Cerrar" onClick={cerrar}>
          <Icono i="x" />
        </button>
        <div aria-live="polite">
          <b>{esFoto(actual) && quien ? quien : actual.nombre}</b>
          {actual.at ? <small>{cuandoLargo(actual.at, zona, hoy)}</small> : null}
        </div>
        <span className="n-vacs">
          {mensaje ? (
            <AccionesEnGrande
              key={mensaje.id}
              m={mensaje}
              alResponder={() => {
                luego.current = () => alResponder?.(mensaje);
                cerrar();
              }}
            />
          ) : null}
          <Bajar a={actual} className="n-x" aria-label={`Descargar ${actual.nombre}`} title="Descargar">
            <Icono i="descarga" />
          </Bajar>
          {opciones.length ? (
            <button
              type="button"
              className="n-x"
              aria-label="Más opciones"
              title="Más"
              aria-haspopup="menu"
              onClick={(e) => {
                const b = e.currentTarget;
                setMas((x) => (x ? null : b));
              }}
            >
              <Icono i="puntos" />
            </button>
          ) : null}
          {mas ? (
            <Menu
              ancla={mas}
              nombre="Más opciones"
              alCerrar={() => setMas(null)}
              opciones={opciones.map((o) => ({
                ...o,
                alElegir: () => {
                  luego.current = o.alElegir;
                  cerrar();
                },
              }))}
            />
          ) : null}
        </span>
      </div>
      {varios ? (
        <>
          <button type="button" className="n-fle a" aria-label="Anterior" disabled={!k} onClick={() => irA(k - 1)}>
            <Icono i="atras" />
          </button>
          <button type="button" className="n-fle b" aria-label="Siguiente" disabled={k === lista.length - 1} onClick={() => irA(k + 1)}>
            <Icono i="adelante" />
          </button>
          <div
            className="n-vtira"
            role="group"
            aria-label="Todas"
            onPointerDown={(e) => {
              peina.current = { x: e.clientX, k, movio: false };
            }}
            onPointerMove={(e) => {
              const p = peina.current;
              if (!p || !e.buttons) return;
              if (!p.movio && Math.abs(e.clientX - p.x) > 6) {
                p.movio = true;
                e.currentTarget.setPointerCapture(e.pointerId);
              }
              const n = entre(p.k + Math.round((p.x - e.clientX) / HUECO), 0, lista.length - 1);
              if (p.movio && n !== k) irA(n);
            }}
          >
            <div style={{ transform: `translateX(${-corrido}px)` }}>
              {lista.map((x, i) => (
                <button
                  type="button"
                  key={x.id}
                  tabIndex={-1}
                  aria-label={`Ver ${x.nombre}`}
                  aria-current={i === k ? "true" : undefined}
                  style={{ width: i === k ? anchoEnTira(x) : 30 }}
                  onClick={() => {
                    if (!peina.current?.movio) irA(i);
                  }}
                >
                  <Mini a={x} />
                </button>
              ))}
            </div>
          </div>
        </>
      ) : null}
    </dialog>
  );
}
