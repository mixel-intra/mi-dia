"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { acotarPunto, CUADRANTES, cuadranteDe, puntaje, type Cuadrante, type Punto } from "@/lib/tablero/cuadrante";

// ── Datos de ejemplo (solo para esta página) ──
interface Muestra extends Punto {
  id: string;
  titulo: string;
}
const MUESTRAS: Muestra[] = [
  { id: "1", titulo: "Cobrar Quintana Roo", impacto: 92, esfuerzo: 18 },
  { id: "2", titulo: "Propuesta hotel boutique", impacto: 84, esfuerzo: 72 },
  { id: "3", titulo: "Pago de la oficina", impacto: 58, esfuerzo: 10 },
  { id: "4", titulo: "Cotizar licencias de CRM", impacto: 34, esfuerzo: 30 },
  { id: "5", titulo: "Caso de éxito para la web", impacto: 66, esfuerzo: 86 },
  { id: "6", titulo: "Ordenar carpeta de contratos", impacto: 16, esfuerzo: 64 },
  { id: "7", titulo: "Fotos del equipo", impacto: 24, esfuerzo: 14 },
];

/** De la posición del puntero dentro de la caja a impacto y esfuerzo. */
function puntoEn(caja: HTMLElement, x: number, y: number): Punto {
  const r = caja.getBoundingClientRect();
  return acotarPunto({ esfuerzo: ((x - r.left) / r.width) * 100, impacto: (1 - (y - r.top) / r.height) * 100 });
}
const lugar = (p: Punto): CSSProperties => ({ left: `${p.esfuerzo}%`, top: `${100 - p.impacto}%` });

function conFlechas(e: KeyboardEvent, p: Punto): Punto | null {
  const paso = e.shiftKey ? 10 : 5;
  if (e.key === "ArrowUp") return acotarPunto({ ...p, impacto: p.impacto + paso });
  if (e.key === "ArrowDown") return acotarPunto({ ...p, impacto: p.impacto - paso });
  if (e.key === "ArrowRight") return acotarPunto({ ...p, esfuerzo: p.esfuerzo + paso });
  if (e.key === "ArrowLeft") return acotarPunto({ ...p, esfuerzo: p.esfuerzo - paso });
  return null;
}

function Ejes({ children, chico = false }: { children: ReactNode; chico?: boolean }) {
  return (
    <div className={`ejes${chico ? " chico" : ""}`}>
      <span className="eje arriba">Mucho impacto</span>
      <span className="eje abajo">Poco impacto</span>
      <span className="eje izq">Rápido</span>
      <span className="eje der">Largo</span>
      {children}
    </div>
  );
}

// ── 1. El campo «Prioridad» de la hoja: un punto que se coloca ──
function CampoPrioridad() {
  const [p, setP] = useState<Punto | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const arrastrando = useRef(false);
  const mover = (e: PointerEvent) => caja.current && setP(puntoEn(caja.current, e.clientX, e.clientY));
  const c = p ? cuadranteDe(p) : null;

  return (
    <section className="idea glass">
      <h2>Prioridad: un punto en lugar de alta, media y baja</h2>
      <p className="idea-sub">Toca o arrastra dentro del cuadro. Con teclado: flechas (Mayús para ir más rápido).</p>
      <div className="prio-demo">
      <div className="hoja-demo">
        <div className="hoja-titulo">Cobrar Quintana Roo</div>
        <div className="f-demo">
          <span className="f-demo-label">Prioridad</span>
          <Ejes chico>
            <div
              ref={caja}
              className={`pad${c ? ` en-${c}` : ""}`}
              role="slider"
              tabIndex={0}
              aria-label="Prioridad: impacto y esfuerzo"
              aria-valuetext={p ? `${CUADRANTES[c!].nombre}. Impacto ${p.impacto}, esfuerzo ${p.esfuerzo}` : "Sin prioridad"}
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
                const n = conFlechas(e, p ?? { impacto: 50, esfuerzo: 50 });
                if (!n) return;
                e.preventDefault();
                setP(n);
              }}
            >
              <i className="q q-primero" />
              <i className="q q-planear" />
              <i className="q q-rato" />
              <i className="q q-soltar" />
              {p ? <b className="punto" style={lugar(p)} /> : <span className="pad-vacio">Toca para colocar</span>}
            </div>
          </Ejes>
          <div className="lectura" aria-live="polite">
            {p && c ? (
              <>
                <strong>{CUADRANTES[c].nombre}</strong>
                <span>{CUADRANTES[c].nota}</span>
                <button type="button" className="link-sm" onClick={() => setP(null)}>
                  Quitar
                </button>
              </>
            ) : (
              <span>Sin prioridad</span>
            )}
          </div>
        </div>
      </div>
      <dl className="leyenda">
        {(["primero", "planear", "rato", "soltar"] as const).map((k) => (
          <div key={k} className={c === k ? "on" : ""}>
            <dt>{CUADRANTES[k].nombre}</dt>
            <dd>{CUADRANTES[k].nota}</dd>
          </div>
        ))}
        <p>La urgencia no va aquí: esa ya la dicen la fecha de entrega y el toque.</p>
      </dl>
      </div>
    </section>
  );
}

// ── 2. La vista «Cuadrante»: todo lo abierto de un vistazo ──
function VistaCuadrante() {
  const [fichas, setFichas] = useState(MUESTRAS);
  const [activa, setActiva] = useState<string | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const moviendo = useRef<string | null>(null);
  const poner = (id: string, p: Punto) => setFichas((l) => l.map((f) => (f.id === id ? { ...f, ...p } : f)));
  const cuenta = (c: Cuadrante) => fichas.filter((f) => cuadranteDe(f) === c).length;
  const orden = [...fichas].sort((a, b) => puntaje(b) - puntaje(a));

  return (
    <section className="idea glass ancha">
      <h2>Vista Cuadrante: cómo están repartidos tus pendientes</h2>
      <p className="idea-sub">Arrastra una ficha para cambiar su prioridad. Lo de arriba a la izquierda va primero.</p>
      <div className="vista-demo">
        <Ejes>
          <div
            ref={caja}
            className="mapa"
            onPointerMove={(e) => {
              if (moviendo.current && caja.current) poner(moviendo.current, puntoEn(caja.current, e.clientX, e.clientY));
            }}
            onPointerUp={() => (moviendo.current = null)}
            onPointerCancel={() => (moviendo.current = null)}
          >
            {(["primero", "planear", "rato", "soltar"] as const).map((c) => (
              <div key={c} className={`zona z-${c}`}>
                <span>{CUADRANTES[c].nombre}</span>
                <small>{cuenta(c)}</small>
              </div>
            ))}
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
                  caja.current?.setPointerCapture(e.pointerId);
                }}
                onFocus={() => setActiva(f.id)}
                onKeyDown={(e) => {
                  const n = conFlechas(e, f);
                  if (!n) return;
                  e.preventDefault();
                  poner(f.id, n);
                }}
              >
                {f.titulo}
              </button>
            ))}
          </div>
        </Ejes>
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
      <CampoPrioridad />
      <VistaCuadrante />
      <EtiquetasPropias />
    </main>
  );
}
