"use client";

// El tablero (Fase 2 del backlog). Muestra cada cambio al instante con las reglas puras de
// src/lib/tablero/reglas.ts y lo guarda después en el repositorio: la base real (acciones de
// servidor) o la memoria (/prueba y pruebas). Lo que regresa el guardado manda.
//
// Deshacer (5 s): regresa las fichas tocadas a como estaban. Eliminar se aplaza hasta que el
// aviso se va, así «Deshacer» no tiene que volver a crear nada.

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react";
import { fechaCorta, fechaLarga, relojDe } from "@/lib/tablero/fechas";
import {
  alternarHecho,
  combinar,
  crear,
  creadasPor,
  deColumna,
  deshacer,
  destinoConTeclado,
  editar,
  eliminar,
  limpiarTitulo,
  mover,
  primeraDe,
  valoresPorFiltro,
  type Flecha,
} from "@/lib/tablero/reglas";
import { repositorioEnMemoria, type RepositorioTablero } from "@/lib/tablero/repositorio";
import { repositorioServidor } from "@/lib/tablero/repositorio-servidor";
import { COLUMNAS, columna, type ColumnaId, type Etiqueta, type Ficha, type Resultado } from "@/lib/tablero/tipos";
import { Aviso, type DatosAviso } from "./Aviso";
import { Columna } from "./Columna";
import { Compositor } from "./Compositor";
import { HojaFicha, type CierreHoja, type ValoresHoja } from "./HojaFicha";
import { IconoMas } from "./iconos";
import { useArrastre } from "./useArrastre";
import { movimientoReducido, useFlip } from "./useFlip";
import "./tablero.css";

const PISTA = "mi-dia-pista-arrastre";
const DURACION_AVISO = 5000;

/** Id de una ficha nueva. `randomUUID` solo existe en https o localhost; en http (un teléfono
    abriendo `pnpm dev` por la red local) se arma igual, versión 4, con getRandomValues. */
function nuevoId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

// La pista de arrastre se recuerda en este navegador (una comodidad, no un dato del usuario).
const sinSuscripcion = () => () => {};
function pistaYaVista(): boolean {
  try {
    return localStorage.getItem(PISTA) !== null;
  } catch {
    return false;
  }
}

export interface PropsTablero {
  /** «base»: guarda en Supabase con la sesión de quien entra. «memoria»: nada sale de la página. */
  modo: "base" | "memoria";
  fichasIniciales: Ficha[];
  etiquetas: Etiqueta[];
  /** Zona horaria IANA del usuario. */
  zona: string;
  /** «Hoy» calculado en el servidor, para pintar igual antes de hidratar. */
  hoyInicial: string;
}

type Hoja = { tipo: "editar"; id: string } | { tipo: "crear"; col: ColumnaId };

interface BorradoPendiente {
  id: string;
  timer: number;
}

export function Tablero({ modo, fichasIniciales, etiquetas, zona, hoyInicial }: PropsTablero) {
  const [fichas, setFichas] = useState<Ficha[]>(fichasIniciales);
  const fichasRef = useRef(fichas);
  const [hoy, setHoy] = useState(hoyInicial);
  const [hoja, setHoja] = useState<Hoja | null>(null);
  const [compositor, setCompositor] = useState<ColumnaId | null>(null);
  const [aviso, setAviso] = useState<DatosAviso | null>(null);
  const [avisoVisible, setAvisoVisible] = useState(false);
  const [anuncio, setAnuncio] = useState("");
  const pistaVista = useSyncExternalStore(sinSuscripcion, pistaYaVista, () => true);
  const [pistaOculta, setPistaOculta] = useState(false);
  const pista = !pistaVista && !pistaOculta;
  const [colActual, setColActual] = useState<ColumnaId | null>(null);

  const tablero = useRef<HTMLElement>(null);
  const repo = useRef<RepositorioTablero | null>(null);
  if (repo.current === null) {
    repo.current = modo === "base" ? repositorioServidor : repositorioEnMemoria(fichasIniciales, zona);
  }
  const cola = useRef<Promise<unknown>>(Promise.resolve());
  const pendientes = useRef(new Map<string, number>());
  const borrado = useRef<BorradoPendiente | null>(null);
  const timerAviso = useRef(0);
  const enfocar = useRef<string | null>(null);
  const pulso = useRef<string | null>(null);
  const prepararFlip = useFlip(tablero);

  const porId = useMemo(() => new Map(etiquetas.map((t) => [t.id, t])), [etiquetas]);
  const reloj = useCallback(() => relojDe(zona), [zona]);

  // ── Estado de las fichas ──
  const ponerFichas = useCallback((nuevas: Ficha[]) => {
    fichasRef.current = nuevas;
    setFichas(nuevas);
  }, []);

  const anunciar = useCallback((texto: string) => {
    setAnuncio("");
    setTimeout(() => setAnuncio(texto), 30);
  }, []);

  // ── Avisos ──
  const ocultarAviso = useCallback(() => {
    clearTimeout(timerAviso.current);
    setAvisoVisible(false);
  }, []);

  /** El borrado aplazado se manda cuando ya no se puede deshacer. */
  const confirmarBorrado = useCallback(() => {
    const b = borrado.current;
    if (!b) return;
    borrado.current = null;
    clearTimeout(b.timer);
    guardar([b.id], () => repo.current!.eliminar(b.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mostrarAviso = useCallback(
    (texto: string, boton?: DatosAviso["boton"]) => {
      confirmarBorrado();
      clearTimeout(timerAviso.current);
      setAviso({ n: Date.now(), texto, boton });
      setAvisoVisible(true);
      timerAviso.current = window.setTimeout(() => setAvisoVisible(false), DURACION_AVISO);
    },
    [confirmarBorrado],
  );

  // ── Guardar: en orden, uno por uno; si falla, se vuelve a cargar el tablero ──
  const recargar = useCallback(async () => {
    try {
      const desdeLaBase = await repo.current!.cargar();
      pendientes.current.clear();
      ponerFichas(desdeLaBase);
    } catch {
      // sin conexión: se queda lo que hay en pantalla
    }
    mostrarAviso("No se pudo guardar. Revisa tu conexión.");
  }, [ponerFichas, mostrarAviso]);

  const fusionar = useCallback(
    (guardadas: Ficha[]) => {
      const listas = guardadas.filter((g) => !pendientes.current.get(g.id));
      if (!listas.length) return;
      const porGuardada = new Map(listas.map((g) => [g.id, g]));
      ponerFichas(fichasRef.current.map((f) => porGuardada.get(f.id) ?? f));
    },
    [ponerFichas],
  );

  function guardar(ids: string[], operacion: () => Promise<Ficha[] | void>) {
    for (const id of ids) pendientes.current.set(id, (pendientes.current.get(id) ?? 0) + 1);
    cola.current = cola.current.then(async () => {
      let guardadas: Ficha[] | void = undefined;
      let fallo = false;
      try {
        guardadas = await operacion();
      } catch (error) {
        console.error(error);
        fallo = true;
      }
      for (const id of ids) {
        const n = (pendientes.current.get(id) ?? 1) - 1;
        if (n > 0) pendientes.current.set(id, n);
        else pendientes.current.delete(id);
      }
      if (fallo) await recargar();
      else if (guardadas) fusionar(guardadas);
    });
  }

  const idsDe = (r: Resultado) => [...new Set([...r.despues.map((f) => f.id), ...r.borradas, ...r.antes.map((f) => f.id)])];

  /** Deshacer la última operación: el tablero queda idéntico a antes. */
  const deshacerUltima = useCallback(
    (r: Resultado) => {
      prepararFlip(280, true);
      ponerFichas(deshacer(fichasRef.current, r));
      const borrar = creadasPor(r);
      const regresar = r.antes.filter((a) => !r.borradas.includes(a.id));
      if (borrar.length || regresar.length) guardar(idsDe(r), () => repo.current!.restaurar(regresar, borrar));
      anunciar("Cambio deshecho");
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ponerFichas, prepararFlip, anunciar],
  );

  /** Persistir un movimiento ya aplicado en pantalla. */
  function guardarMovimiento(r: Resultado, id: string) {
    const movida = r.despues.find((f) => f.id === id)!;
    const otras = r.despues.filter((f) => f.id !== id).map((f) => ({ id: f.id, position: f.position }));
    guardar(idsDe(r), () => repo.current!.mover(id, movida.col, movida.position, otras));
  }

  // ── Mover ──
  const moverFicha = useCallback(
    (id: string, col: ColumnaId, antesDe: string | null, op: { flip?: boolean; mensaje?: string; enfocar?: boolean } = {}) => {
      const antes = fichasRef.current.find((f) => f.id === id);
      const r = mover(fichasRef.current, id, col, antesDe, reloj());
      if (!antes || !r) {
        if (op.enfocar) enfocar.current = id;
        return null;
      }
      if (op.flip !== false) prepararFlip(280, true);
      const cambioCol = antes.col !== col;
      if (cambioCol) pulso.current = id;
      if (op.enfocar) enfocar.current = id;
      ponerFichas(r.fichas);
      guardarMovimiento(r, id);
      const lista = deColumna(r.fichas, col);
      const titulo = r.despues.find((f) => f.id === id)!.title;
      anunciar(`${titulo}: ${columna(col).nombre}, posición ${lista.findIndex((f) => f.id === id) + 1} de ${lista.length}`);
      if (cambioCol) {
        const texto = op.mensaje ?? (col === "done" ? "Marcado como hecho" : `Movido a ${columna(col).nombre}`);
        mostrarAviso(texto, { etiqueta: "Deshacer", alHacer: () => deshacerUltima(r) });
        try {
          if (col === "done") navigator.vibrate?.(10);
        } catch {
          // sin vibración
        }
      }
      return r;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reloj, prepararFlip, ponerFichas, anunciar, mostrarAviso, deshacerUltima],
  );

  const palomear = useCallback(
    (id: string) => {
      const ficha = fichasRef.current.find((f) => f.id === id);
      if (!ficha) return;
      const a = alternarHecho(fichasRef.current, id, reloj());
      if (!a) return;
      moverFicha(id, a.destino, primeraDe(fichasRef.current, a.destino, id), {
        mensaje: ficha.col === "done" ? `Regresó a ${columna(a.destino).nombre}` : "Marcado como hecho",
      });
    },
    [reloj, moverFicha],
  );

  // ── Arrastre ──
  const ocultarPista = useCallback(() => {
    setPistaOculta(true);
    try {
      localStorage.setItem(PISTA, "1");
    } catch {
      // sin almacenamiento: la pista vuelve a salir la próxima vez
    }
  }, []);

  const { arrastre, alPresionar, suprimirClic, arrastrando } = useArrastre({
    tablero,
    prepararFlip,
    anunciar,
    alEmpezar: () => {
      setCompositor(null);
      ocultarAviso();
    },
    alSoltar: (id, col, antesDe) => {
      const r = moverFicha(id, col, antesDe, { flip: false, enfocar: true });
      if (r) ocultarPista();
    },
    alCancelar: (id) => {
      enfocar.current = id;
    },
  });

  // ── Teclado sobre una ficha: Enter o Espacio la abre; Mayús + flechas la mueve ──
  const alTecla = useCallback(
    (e: KeyboardEvent<HTMLElement>, id: string) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setHoja({ tipo: "editar", id });
        return;
      }
      if (!e.shiftKey || !e.key.startsWith("Arrow")) return;
      e.preventDefault();
      const ficha = fichasRef.current.find((f) => f.id === id);
      if (!ficha) return;
      const destino = destinoConTeclado((c) => deColumna(fichasRef.current, c), ficha, e.key as Flecha);
      if (!destino) return;
      moverFicha(id, destino.col, destino.antesDeId, { enfocar: true });
      if (destino.col !== ficha.col) irAColumna(destino.col);
    },
    [moverFicha],
  );

  const alAbrir = useCallback(
    (id: string) => {
      if (suprimirClic()) return;
      setHoja({ tipo: "editar", id });
    },
    [suprimirClic],
  );

  const alPalomear = useCallback(
    (id: string) => {
      if (suprimirClic()) return;
      palomear(id);
    },
    [suprimirClic, palomear],
  );

  // ── Crear ──
  function crearFicha(valores: Partial<ValoresHoja> & { title: string; col: ColumnaId }, rapido: boolean) {
    const r = crear(
      fichasRef.current,
      { id: nuevoId(), ...valores },
      reloj(),
    );
    if (!r) return;
    const nueva = r.despues[0];
    prepararFlip(280, true);
    pulso.current = nueva.id;
    if (!rapido) enfocar.current = nueva.id;
    ponerFichas(r.fichas);
    guardar([nueva.id], () => repo.current!.crear(nueva));
    tablero.current?.querySelector<HTMLElement>(`#col-${nueva.col} .list`)?.scrollTo({ top: 0 });
    anunciar(`Agregado a ${columna(nueva.col).nombre}: ${nueva.title}`);
    if (!rapido) {
      irAColumna(nueva.col);
      mostrarAviso(`Agregado a ${columna(nueva.col).nombre}`, { etiqueta: "Deshacer", alHacer: () => deshacerUltima(r) });
    }
  }

  // ── Hoja de la ficha ──
  function cerrarHoja(h: Hoja, cierre: CierreHoja) {
    setHoja(null);
    if (h.tipo === "crear") {
      if (cierre.tipo === "guardar" && limpiarTitulo(cierre.valores.title)) crearFicha(cierre.valores, false);
      return;
    }
    const id = h.id;
    const ficha = fichasRef.current.find((f) => f.id === id);
    if (!ficha) return;
    if (cierre.tipo === "eliminar") {
      const r = eliminar(fichasRef.current, id);
      if (!r) return;
      prepararFlip(280, true);
      ponerFichas(r.fichas);
      anunciar(`Pendiente eliminado: ${ficha.title}`);
      mostrarAviso("Pendiente eliminado", {
        etiqueta: "Deshacer",
        alHacer: () => {
          const b = borrado.current;
          if (b && b.id === id) {
            clearTimeout(b.timer);
            borrado.current = null;
          }
          prepararFlip(280, true);
          ponerFichas(deshacer(fichasRef.current, r));
          enfocar.current = id;
          anunciar("Cambio deshecho");
        },
      });
      // Después de mostrar el aviso (que confirma cualquier borrado anterior), se aplaza este.
      borrado.current = { id, timer: window.setTimeout(confirmarBorrado, DURACION_AVISO) };
      return;
    }
    if (cierre.tipo !== "guardar") return;
    const v = cierre.valores;
    const e = editar(fichasRef.current, id, {
      title: v.title,
      notes: v.notes,
      tagId: v.tagId,
      priority: v.priority,
      dueOn: v.dueOn,
    });
    const base = e ? e.fichas : fichasRef.current;
    const cambiaCol = v.col !== ficha.col && v.col !== "inbox";
    const m = cambiaCol ? mover(base, id, v.col, primeraDe(base, v.col, id), reloj()) : null;
    if (!e && !m) {
      enfocar.current = id;
      return;
    }
    const r = e && m ? combinar(e, m) : (e ?? m)!;
    prepararFlip(280, true);
    enfocar.current = id;
    if (m) pulso.current = id;
    ponerFichas(r.fichas);
    if (e) {
      const nueva = e.despues[0];
      guardar([id], () =>
        repo.current!.editar(id, {
          title: nueva.title,
          notes: nueva.notes,
          tagId: nueva.tagId,
          priority: nueva.priority,
          dueOn: nueva.dueOn,
        }),
      );
    }
    if (m) {
      guardarMovimiento(m, id);
      irAColumna(v.col);
      const texto = v.col === "done" ? "Marcado como hecho" : `Movido a ${columna(v.col).nombre}`;
      mostrarAviso(texto, { etiqueta: "Deshacer", alHacer: () => deshacerUltima(r) });
    }
  }

  // ── Teléfono: una columna a la vez y el selector arriba ──
  function irAColumna(col: ColumnaId) {
    const t = tablero.current;
    const c = t?.querySelector<HTMLElement>(`#col-${col}`);
    if (!t || !c || t.scrollWidth <= t.clientWidth) return;
    t.scrollTo({ left: c.offsetLeft - (t.clientWidth - c.offsetWidth) / 2, behavior: movimientoReducido() ? "auto" : "smooth" });
  }

  const sincronizarSelector = useCallback(() => {
    const t = tablero.current;
    if (!t) return;
    const medio = t.scrollLeft + t.clientWidth / 2;
    let mejor: ColumnaId | null = null;
    let distancia = Infinity;
    t.querySelectorAll<HTMLElement>(".column:not(.is-hidden)").forEach((c) => {
      const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - medio);
      if (d < distancia) {
        distancia = d;
        mejor = c.dataset.col as ColumnaId;
      }
    });
    setColActual(mejor);
  }, []);

  // ── Efectos ──
  useEffect(() => {
    sincronizarSelector();
    const t = tablero.current;
    let raf = 0;
    const alDesplazar = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          sincronizarSelector();
        });
    };
    t?.addEventListener("scroll", alDesplazar, { passive: true });
    window.addEventListener("resize", alDesplazar);
    // «Hoy» cambia a medianoche del usuario.
    const reloj = window.setInterval(() => setHoy(relojDe(zona).hoy), 30_000);
    // Si se cierra la página con un borrado pendiente, se manda de una vez.
    const alOcultar = () => {
      if (document.visibilityState === "hidden") confirmarBorrado();
    };
    document.addEventListener("visibilitychange", alOcultar);
    window.addEventListener("pagehide", confirmarBorrado);
    return () => {
      t?.removeEventListener("scroll", alDesplazar);
      window.removeEventListener("resize", alDesplazar);
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", alOcultar);
      window.removeEventListener("pagehide", confirmarBorrado);
    };
  }, [zona, sincronizarSelector, confirmarBorrado]);

  // N crea uno nuevo (si no estás escribiendo ni hay una hoja abierta).
  useEffect(() => {
    const alTeclear = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "n" && e.key !== "N") return;
      if (e.metaKey || e.ctrlKey || e.altKey || arrastrando()) return;
      if (document.querySelector("dialog[open]")) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      e.preventDefault();
      setCompositor(null);
      setHoja({ tipo: "crear", col: "todo" });
    };
    document.addEventListener("keydown", alTeclear);
    return () => document.removeEventListener("keydown", alTeclear);
  }, [arrastrando]);

  // Después de pintar: foco en la ficha que se movió y pulso único al cambiar de estado.
  useLayoutEffect(() => {
    const t = tablero.current;
    if (!t) return;
    if (enfocar.current) {
      t.querySelector<HTMLElement>(`.card[data-id="${enfocar.current}"]`)?.focus({ preventScroll: true });
      enfocar.current = null;
    }
    if (pulso.current) {
      const el = t.querySelector<HTMLElement>(`.card[data-id="${pulso.current}"]`);
      pulso.current = null;
      if (el && !movimientoReducido()) {
        el.classList.remove("pulse");
        void el.offsetWidth;
        el.classList.add("pulse");
        setTimeout(() => el.classList.remove("pulse"), 900);
      }
    }
  });

  // ── Pintar ──
  const visibles = COLUMNAS.filter((c) => c.id !== "inbox" || fichas.some((f) => f.col === "inbox"));
  const fichaAbierta = hoja?.tipo === "editar" ? fichas.find((f) => f.id === hoja.id) ?? null : null;
  const valoresHoja: ValoresHoja | null =
    hoja?.tipo === "crear"
      ? { title: "", notes: "", col: hoja.col, ...valoresPorFiltro({ etiquetas: [], prioridades: [], fechas: [] }, hoy) }
      : fichaAbierta
        ? {
            title: fichaAbierta.title,
            notes: fichaAbierta.notes,
            col: fichaAbierta.col,
            priority: fichaAbierta.priority,
            dueOn: fichaAbierta.dueOn,
            tagId: fichaAbierta.tagId,
          }
        : null;

  return (
    <>
      <div className="app">
        <header className="top">
          <div>
            <p className="eyebrow">
              <span className="fecha-larga">{fechaLarga(hoy)}</span>
              <span className="fecha-corta">{fechaCorta(hoy)}</span>
            </p>
            <h1>Mi día</h1>
          </div>
          <div className="top-actions">
            <button
              className="btn-primary"
              type="button"
              aria-label="Nuevo pendiente"
              onClick={() => {
                setCompositor(null);
                setHoja({ tipo: "crear", col: "todo" });
              }}
            >
              <IconoMas tam={14} grosor={2} />
              <span className="lbl">Nuevo</span>
            </button>
          </div>
        </header>

        <nav className="segments glass" aria-label="Ir a un estado">
          {visibles.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`tone-${c.tono}`}
              aria-current={colActual === c.id ? "true" : undefined}
              onClick={() => irAColumna(c.id)}
            >
              <i />
              <span>{c.corto}</span>
              <span className="n">{fichas.filter((f) => f.col === c.id).length}</span>
            </button>
          ))}
        </nav>

        <main className="board" id="board" ref={tablero} aria-label="Tablero" onPointerDown={alPresionar}>
          {COLUMNAS.map((c) => (
            <Columna
              key={c.id}
              col={c}
              fichas={deColumna(fichas, c.id)}
              etiquetas={porId}
              hoy={hoy}
              arrastre={arrastre}
              compositor={
                compositor === c.id ? (
                  <Compositor
                    col={c.id}
                    alGuardar={(titulo) => crearFicha({ title: titulo, col: c.id }, true)}
                    alCerrar={(regresarFoco) => {
                      setCompositor(null);
                      if (regresarFoco) tablero.current?.querySelector<HTMLElement>(`[data-add="${c.id}"]`)?.focus();
                    }}
                  />
                ) : null
              }
              alAgregar={() => {
                if (suprimirClic()) return;
                if (compositor === c.id) {
                  document.getElementById(`composer-${c.id}`)?.focus();
                  return;
                }
                setCompositor(c.id);
              }}
              alAbrir={alAbrir}
              alPalomear={alPalomear}
              alTecla={alTecla}
            />
          ))}
        </main>

        <footer className="foot">
          <p className="hint" hidden={!pista}>
            <span className="mouse">Arrastra una ficha para cambiarla de estado. Teclado: Mayús + flechas mueve, N crea uno nuevo.</span>
            <span className="touch">Mantén presionada una ficha y arrástrala para cambiarla de estado.</span>
          </p>
        </footer>
      </div>

      <Aviso aviso={aviso} visible={avisoVisible} alOcultar={ocultarAviso} />
      <div className="sr-only" aria-live="assertive">
        {anuncio}
      </div>

      {hoja && valoresHoja ? (
        <HojaFicha
          key={hoja.tipo === "editar" ? hoja.id : `nueva-${hoja.col}`}
          ficha={hoja.tipo === "editar" ? fichaAbierta : null}
          inicial={valoresHoja}
          etiquetas={etiquetas}
          alCerrar={(cierre) => cerrarHoja(hoja, cierre)}
        />
      ) : null}
    </>
  );
}
