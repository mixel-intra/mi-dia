"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { acotarPunto, consejo, CUADRANTES, cuadranteDe, ORDEN_CUADRANTES, puntaje, type Punto } from "@/lib/tablero/cuadrante";
import { IconoVistaCompacta, IconoVistaExpandida } from "@/components/tablero/iconos";

// ── Datos de ejemplo (solo para esta página) ──
interface Muestra extends Punto {
  id: string;
  titulo: string;
  meta: string;
}
const MUESTRAS: Muestra[] = [
  { id: "1", titulo: "Cobrar Quintana Roo", meta: "Vence hoy", espera: 94, rapidez: 76 },
  { id: "2", titulo: "Propuesta hotel boutique", meta: "De Ana · 5 dic", espera: 78, rapidez: 18 },
  { id: "3", titulo: "Pago de la oficina", meta: "Vence 4 dic", espera: 62, rapidez: 94 },
  { id: "4", titulo: "Cotizar licencias de CRM", meta: "11 dic", espera: 36, rapidez: 72 },
  { id: "5", titulo: "Caso de éxito para la web", meta: "Sin fecha", espera: 34, rapidez: 4 },
  { id: "6", titulo: "Ordenar carpeta de contratos", meta: "Sin fecha", espera: 4, rapidez: 36 },
  { id: "7", titulo: "Fotos del equipo", meta: "Sin fecha", espera: 8, rapidez: 96 },
];

/** De la posición del puntero dentro de la caja al punto: arriba alguien espera, a la derecha lo rápido. */
function puntoEn(caja: HTMLElement, x: number, y: number): Punto {
  const r = caja.getBoundingClientRect();
  return acotarPunto({ rapidez: ((x - r.left) / r.width) * 100, espera: (1 - (y - r.top) / r.height) * 100 });
}
const lugar = (p: Punto): CSSProperties => ({ left: `${p.rapidez}%`, top: `${100 - p.espera}%` });

function conFlechas(e: KeyboardEvent, p: Punto): Punto | null {
  const paso = e.shiftKey ? 10 : 5;
  if (e.key === "ArrowUp") return acotarPunto({ ...p, espera: p.espera + paso });
  if (e.key === "ArrowDown") return acotarPunto({ ...p, espera: p.espera - paso });
  if (e.key === "ArrowRight") return acotarPunto({ ...p, rapidez: p.rapidez + paso });
  if (e.key === "ArrowLeft") return acotarPunto({ ...p, rapidez: p.rapidez - paso });
  return null;
}

/** Los rótulos alrededor del cuadro: columnas arriba, filas a la izquierda. */
function Rotulos({ children, grande = false }: { children: ReactNode; grande?: boolean }) {
  return (
    <div className={`cq${grande ? " grande" : ""}`}>
      <span className="cq-col c1">Lleva tiempo</span>
      <span className="cq-col c2">Rápido</span>
      <span className="cq-fila f1">Alguien espera</span>
      <span className="cq-fila f2">Nadie espera</span>
      {children}
    </div>
  );
}

// ── 1. El campo «Cuadrante» de la hoja: cuatro casillas y un punto que arrastras ──
function CampoCuadrante() {
  const [p, setP] = useState<Punto | null>({ espera: 76, rapidez: 24 });
  const caja = useRef<HTMLDivElement>(null);
  const arrastrando = useRef(false);
  const mover = (e: PointerEvent) => caja.current && setP(puntoEn(caja.current, e.clientX, e.clientY));
  const c = p ? cuadranteDe(p) : null;

  return (
    <section className="idea glass">
      <h2>En la ficha: el cuadrante con tu propuesta</h2>
      <p className="idea-sub">
        Toca una casilla o arrastra el punto: qué tan arriba o qué tan a la derecha lo dejas también cuenta. Con teclado: flechas (Mayús para ir más rápido).
      </p>
      <div className="prio-demo">
        <div className="hoja-demo">
          <div className="hoja-titulo">Propuesta hotel boutique</div>
          <div className="f-demo">
            <span className="f-demo-label">
              Cuadrante <small>opcional</small>
            </span>
            <Rotulos>
              <div
                ref={caja}
                className="cq-pad"
                role="slider"
                tabIndex={0}
                aria-label="Cuadrante: quién espera y cuánto tarda"
                aria-valuetext={p ? consejo(p) : "Sin cuadrante"}
                aria-valuenow={p ? puntaje(p) : 0}
                aria-valuemin={0}
                aria-valuemax={100}
                onPointerDown={(e) => {
                  arrastrando.current = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  mover(e);
                }}
                onPointerMove={(e) => arrastrando.current && mover(e)}
                onPointerUp={() => (arrastrando.current = false)}
                onPointerCancel={() => (arrastrando.current = false)}
                onKeyDown={(e) => {
                  const n = conFlechas(e, p ?? { espera: 50, rapidez: 50 });
                  if (!n) return;
                  e.preventDefault();
                  setP(n);
                }}
              >
                {ORDEN_CUADRANTES.map((k) => (
                  <i key={k} className={`cq-celda${c === k ? " on" : ""}`} />
                ))}
                {p ? <b className="punto" style={lugar(p)} /> : null}
              </div>
            </Rotulos>
            <div className="lectura" aria-live="polite">
              {p ? (
                <>
                  <span>{consejo(p)}</span>
                  <button type="button" className="link-sm" onClick={() => setP(null)}>
                    Quitar
                  </button>
                </>
              ) : (
                <span>Sin cuadrante. Toca una casilla para ponerlo.</span>
              )}
            </div>
          </div>
        </div>
        <dl className="leyenda">
          {ORDEN_CUADRANTES.map((k) => (
            <div key={k} className={c === k ? "on" : ""}>
              <dt>{CUADRANTES[k].nombre}</dt>
              <dd>{CUADRANTES[k].nota}</dd>
            </div>
          ))}
          <p>«Rápido» es lo que sale en menos de media hora. Lo que te envían llegaría ya marcado como «Alguien espera».</p>
        </dl>
      </div>
    </section>
  );
}

// ── 2. La vista «Cuadrante»: por dónde se entra y cómo se arrastra ──
const IconoVistaCuadrante = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
    <rect x="2.2" y="2.2" width="4.8" height="4.8" rx="1.4" />
    <rect x="9" y="2.2" width="4.8" height="4.8" rx="1.4" />
    <rect x="2.2" y="9" width="4.8" height="4.8" rx="1.4" />
    <rect x="9" y="9" width="4.8" height="4.8" rx="1.4" />
  </svg>
);
type Vista = "expandida" | "compacta" | "cuadrante";
const VISTAS: { id: Vista; nombre: string; icono: ReactNode }[] = [
  { id: "expandida", nombre: "Expandida", icono: <IconoVistaExpandida /> },
  { id: "compacta", nombre: "Compacta", icono: <IconoVistaCompacta /> },
  { id: "cuadrante", nombre: "Cuadrante", icono: <IconoVistaCuadrante /> },
];

function VistaCuadrante() {
  const [vista, setVista] = useState<Vista>("cuadrante");
  const [fichas, setFichas] = useState(MUESTRAS);
  const [activa, setActiva] = useState<string | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const moviendo = useRef<string | null>(null);
  const poner = (id: string, p: Punto) => setFichas((l) => l.map((f) => (f.id === id ? { ...f, ...p } : f)));
  const orden = [...fichas].sort((a, b) => puntaje(b) - puntaje(a));

  return (
    <section className="idea glass ancha">
      <h2>La vista Cuadrante: por dónde se entra y cómo se usa</h2>
      <p className="idea-sub">
        Se entra por el mismo botón de vista de arriba del tablero (o con la tecla E), que tendría una tercera opción. Muestra solo lo abierto de Por hacer y Hoy. Arrastra una
        ficha: la casilla donde la sueltas es su cuadrante.
      </p>
      <div className="barra-demo">
        <span className="barra-titulo">Mi día</span>
        <div className="seg-vista" role="radiogroup" aria-label="Vista del tablero">
          {VISTAS.map((v) => (
            <button key={v.id} type="button" role="radio" aria-checked={vista === v.id} className={vista === v.id ? "on" : ""} onClick={() => setVista(v.id)}>
              {v.icono}
              <span>{v.nombre}</span>
            </button>
          ))}
        </div>
      </div>
      {vista !== "cuadrante" ? (
        <p className="vista-otra">Aquí va tu tablero de columnas, como hoy ({vista}). Elige «Cuadrante» para ver la vista nueva.</p>
      ) : (
        <div className="vista-demo">
          <Rotulos grande>
            <div
              className="cq-pad mapa"
              onPointerMove={(e) => {
                if (moviendo.current && caja.current) poner(moviendo.current, puntoEn(caja.current, e.clientX, e.clientY));
              }}
              onPointerUp={() => {
                moviendo.current = null;
                setActiva(null);
              }}
              onPointerCancel={() => (moviendo.current = null)}
            >
              {ORDEN_CUADRANTES.map((k) => {
                const dentro = fichas.filter((f) => cuadranteDe(f) === k);
                const aqui = activa !== null && dentro.some((f) => f.id === activa);
                return (
                  <div key={k} className={`cq-celda zona${aqui ? " on" : ""}`}>
                    <span>{CUADRANTES[k].nombre}</span>
                    <small>{dentro.length}</small>
                  </div>
                );
              })}
              <div ref={caja} className="mapa-capa">
              {fichas.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`chip-ficha${activa === f.id ? " on" : ""}`}
                  style={lugar(f)}
                  aria-label={`${f.titulo}. ${CUADRANTES[cuadranteDe(f)].nombre}. Flechas para mover.`}
                  onPointerDown={(e) => {
                    moviendo.current = f.id;
                    setActiva(f.id);
                    caja.current?.parentElement?.setPointerCapture(e.pointerId);
                  }}
                  onFocus={() => setActiva(f.id)}
                  onBlur={() => setActiva(null)}
                  onKeyDown={(e) => {
                    const n = conFlechas(e, f);
                    if (!n) return;
                    e.preventDefault();
                    poner(f.id, n);
                  }}
                >
                  <b>{f.titulo}</b>
                  <small>{f.meta}</small>
                </button>
              ))}
              </div>
            </div>
          </Rotulos>
          <ol className="orden">
            <li className="orden-h">En este orden te los sugeriría «Empezar mi día»</li>
            {orden.map((f) => (
              <li key={f.id} className={activa === f.id ? "on" : ""}>
                <span>{f.titulo}</span>
                <small>{CUADRANTES[cuadranteDe(f)].nombre}</small>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

// ── 3. Etiquetas propias: nombre e icono de línea, cada quien las suyas ──
const ICONOS: Record<string, ReactNode> = {
  moneda: (
    <>
      <circle cx="8" cy="8" r="5.6" />
      <path d="M8 5v6M9.6 6.3c-.4-.5-1-.7-1.6-.7-1 0-1.7.5-1.7 1.2 0 1.7 3.4.7 3.4 2.4 0 .7-.7 1.2-1.7 1.2-.7 0-1.3-.3-1.7-.8" />
    </>
  ),
  tarjeta: (
    <>
      <rect x="2" y="4" width="12" height="8.5" rx="2" />
      <path d="M2 7h12" />
    </>
  ),
  persona: (
    <>
      <circle cx="8" cy="5.6" r="2.6" />
      <path d="M3 13.4c.6-2.3 2.6-3.6 5-3.6s4.400 1.300 5 3.600" />
    </>
  ),
  casa: <path d="M2.600 7.600 8 3l5.400 4.600V13H9.800V9.600H6.200V13H2.600z" />,
  estrella: <path d="M8 2.400l1.700 3.500 3.800.5-2.800 2.700.7 3.800L8 11.100l-3.400 1.800.7-3.800L2.500 6.400l3.800-.5z" />,
  rayo: <path d="M9 2 3.800 9H8l-1 5 5.200-7H8z" />,
  maletin: (
    <>
      <rect x="2" y="5" width="12" height="8" rx="2" />
      <path d="M6 5V3.600h4V5M2 8.600h12" />
    </>
  ),
  chispa: <path d="M8 2v3M8 11v3M2 8h3M11 8h3M4 4l2 2M10 10l2 2M12 4l-2 2M6 10l-2 2" />,
};
const Icono = ({ nombre }: { nombre: string }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {ICONOS[nombre]}
  </svg>
);

interface EtiquetaPropia {
  id: string;
  nombre: string;
  icono: string;
}

function EtiquetasPropias() {
  const [mias, setMias] = useState<EtiquetaPropia[]>([
    { id: "a", nombre: "Cobranza", icono: "moneda" },
    { id: "b", nombre: "Pagos", icono: "tarjeta" },
    { id: "c", nombre: "Personal", icono: "persona" },
  ]);
  const [nombre, setNombre] = useState("");
  const [icono, setIcono] = useState("estrella");
  const [puesta, setPuesta] = useState<string>("b");
  const agregar = () => {
    const limpio = nombre.replace(/\s+/g, " ").trim();
    if (!limpio) return;
    const id = String(Date.now());
    setMias((l) => [...l, { id, nombre: limpio, icono }]);
    setPuesta(id);
    setNombre("");
  };
  const mia = mias.find((t) => t.id === puesta);

  return (
    <section className="idea glass ancha">
      <h2>Etiquetas propias: cada quien organiza a su manera</h2>
      <p className="idea-sub">
        La etiqueta es de quien la pone, no de la ficha. Tú mandas «Pago de la oficina» con tu etiqueta; a Mixel le llega sin etiqueta y él le pone la suya.
      </p>
      <div className="etq-demo">
        <div className="etq-col">
          <span className="f-demo-label">Mis etiquetas</span>
          <div className="etq-lista" role="radiogroup" aria-label="Etiqueta de esta ficha">
            {mias.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={puesta === t.id} className={`etq${puesta === t.id ? " on" : ""}`} onClick={() => setPuesta(t.id)}>
                <Icono nombre={t.icono} />
                {t.nombre}
              </button>
            ))}
          </div>
          <span className="f-demo-label">Nueva etiqueta</span>
          <div className="etq-nueva">
            <input
              type="text"
              placeholder="Nombre"
              aria-label="Nombre de la etiqueta"
              maxLength={24}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && agregar()}
            />
            <button type="button" className="etq-crear" disabled={!nombre.trim()} onClick={agregar}>
              Crear
            </button>
          </div>
          <div className="etq-iconos" role="radiogroup" aria-label="Icono">
            {Object.keys(ICONOS).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={icono === k} aria-label={k} className={icono === k ? "on" : ""} onClick={() => setIcono(k)}>
                <Icono nombre={k} />
              </button>
            ))}
          </div>
        </div>

        <div className="etq-col">
          <span className="f-demo-label">Así se ve en tu tablero</span>
          <div className="card-demo">
            <b>Pago de la oficina</b>
            <span className="meta-demo">
              {mia ? (
                <span className="etq-en-ficha">
                  <Icono nombre={mia.icono} />
                  {mia.nombre}
                </span>
              ) : null}
              <span>Vence 2 dic</span>
            </span>
          </div>
          <span className="f-demo-label">Así le llega a Mixel</span>
          <div className="card-demo">
            <b>Pago de la oficina</b>
            <span className="meta-demo">
              <span>De Eyder</span>
              <span className="etq-en-ficha hueca">Sin etiqueta</span>
            </span>
          </div>
          <span className="f-demo-label">«Lo tiene Claude»: lo está trabajando la IA</span>
          <div className="card-demo">
            <b>Armar reporte mensual de pauta</b>
            <span className="meta-demo">
              <span className="etq-en-ficha claude">
                <span className="claude-ico">
                  <Icono nombre="chispa" />
                </span>
                Lo tiene Claude
              </span>
              <span>hace 20 min · revisa si ya terminó</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Ideas() {
  return (
    <main className="ideas">
      <header>
        <p className="ideas-kicker">Solo en desarrollo · nada se guarda</p>
        <h1>Ideas para decidir</h1>
      </header>
      <CampoCuadrante />
      <VistaCuadrante />
      <EtiquetasPropias />
    </main>
  );
}
