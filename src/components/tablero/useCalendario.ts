// Mis calendarios conectados y el tiempo que aparté (docs/02, sección 54). Se lee al abrir, al volver a la
// pestaña, cada cinco minutos y después de apartar. Apartar se guarda en fila, y lo que se lee mientras
// tanto no pisa lo que acabo de cambiar.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { deCerca, diasDe, type Agenda, type Bloque, type Evento } from "@/lib/tablero/calendario";
import { coloresDe, hexDe, leerElegidos, type ColorCalendario } from "@/lib/tablero/colores-calendario";
import { CLAVES_NUEVO } from "@/lib/tablero/nuevo";
import type { RepositorioDelegar } from "@/lib/tablero/repositorio-delegar";
import { useGuardado } from "./useGuardado";

const CADA = 5 * 60_000;
type Conexion = Pick<Agenda, "ofrece" | "cuentas" | "calendarios">;

/** `desde` y `hasta`: los días que se están viendo en el calendario. */
export function useCalendario(activo: boolean, repo: RepositorioDelegar, avisar: (texto: string) => void, hoy: string, desde: string, hasta: string) {
  const [bloques, setBloques] = useState<Bloque[]>([]);
  /** Tal como deGoogle, con los colores de Google. */
  const [deGoogle, setConexion] = useState<Conexion | null>(null);
  const [porDia, setPorDia] = useState<Readonly<Record<string, readonly Evento[]>>>({});
  const g = useRef({ v: 0, n: 0, fila: Promise.resolve() as Promise<unknown>, ultima: new Map<string, number>() });

  const pedir = useCallback(
    async (de: string, a: string) => {
      const clave = `${de}/${a}`;
      const n = ++g.current.n;
      g.current.ultima.set(clave, n);
      await g.current.fila;
      const v = g.current.v;
      try {
        const x = await repo.agenda(de, a);
        // Si mientras tanto se pidieron otra vez los mismos días, vale lo más nuevo.
        if (g.current.ultima.get(clave) !== n) return;
        if (g.current.v === v) setBloques(x.apartados);
        setConexion({ ofrece: x.ofrece, cuentas: x.cuentas, calendarios: x.calendarios });
        setPorDia((antes) => ({ ...antes, ...Object.fromEntries(diasDe(de, a).map((d) => [d, x.eventos.filter((e) => e.dia === d)])) }));
      } catch {
        // Sin conexión, o Google no contesta: se queda lo que había. Lo apartado no depende de Google.
        const b = await repo.apartados().catch(() => null);
        if (b && g.current.v === v) setBloques(b);
      }
    },
    [repo],
  );
  const cerca = deCerca(hoy);
  const lejos = desde < cerca.desde || hasta > cerca.hasta;
  const revisar = useCallback(() => {
    const { desde: de, hasta: a } = deCerca(hoy);
    void pedir(de, a);
  }, [pedir, hoy]);

  useEffect(() => {
    if (!activo) return;
    void Promise.resolve().then(revisar);
    const siSeVe = () => {
      if (document.visibilityState === "visible") revisar();
    };
    document.addEventListener("visibilitychange", siSeVe);
    const t = window.setInterval(siSeVe, CADA);
    return () => {
      document.removeEventListener("visibilitychange", siSeVe);
      clearInterval(t);
    };
  }, [activo, revisar]);
  const hayCuentas = Boolean(deGoogle?.cuentas.length);
  useEffect(() => {
    if (activo && lejos && hayCuentas) void Promise.resolve().then(() => pedir(desde, hasta));
  }, [activo, lejos, hayCuentas, pedir, desde, hasta]);

  const [guardado, guardar] = useGuardado(CLAVES_NUEVO.calendarios);
  const ocultos = useMemo(() => (guardado ?? "").split(",").filter(Boolean), [guardado]);
  const [elegidos, guardarElegidos] = useGuardado(CLAVES_NUEVO.colores);
  const colores = useMemo(() => coloresDe(deGoogle?.calendarios ?? [], leerElegidos(elegidos)), [deGoogle, elegidos]);
  const conexion = useMemo(() => deGoogle && { ...deGoogle, calendarios: deGoogle.calendarios.map((c) => ({ ...c, color: hexDe(colores[c.id]) })) }, [deGoogle, colores]);
  const juntas = useMemo(() => {
    const seVen = new Set(conexion?.calendarios.map((c) => c.id).filter((id) => !ocultos.includes(id)));
    return Object.values(porDia).flatMap((l) => l.filter((e) => seVen.has(e.cal!)).map((e) => ({ ...e, color: hexDe(colores[e.cal!]) })));
  }, [porDia, conexion, colores, ocultos]);

  const cambiar = (operacion: () => Promise<void>) => {
    g.current.v += 1;
    g.current.fila = g.current.fila.then(operacion).catch(() => avisar("No se pudo guardar. Revisa tu conexión."));
    // Que Google se entere luego, no en cinco minutos.
    revisar();
  };
  return {
    bloques,
    apartar: (b: Bloque) => {
      setBloques((l) => [...l.filter((x) => x.fichaId !== b.fichaId), b]);
      cambiar(() => repo.apartar(b));
    },
    quitarApartado: (fichaId: string) => {
      setBloques((l) => l.filter((x) => x.fichaId !== fichaId));
      cambiar(() => repo.quitarApartado(fichaId));
    },
    /** Las de los calendarios que no están ocultos. */
    juntas,
    /** Ya se sabe qué hay ese día. Sin cuentas conectadas no hay nada que esperar. */
    seSabe: (dia: string) => conexion !== null && (!hayCuentas || dia in porDia),
    conexion,
    ocultos,
    /** Cuál de los nuestros lleva cada calendario. Se recuerda en este equipo. */
    colores,
    pintarCalendario: (id: string, c: ColorCalendario) => guardarElegidos(JSON.stringify({ ...leerElegidos(elegidos), [id]: c })),
    alternarCalendario: (id: string) => guardar((ocultos.includes(id) ? ocultos.filter((x) => x !== id) : [...ocultos, id]).join(",")),
    desconectar: (id: string) => {
      setConexion((c) => c && { ...c, cuentas: c.cuentas.filter((x) => x.id !== id) });
      cambiar(() => repo.desconectarCalendario(id));
    },
    guardarEn: (id: string) => {
      setConexion((c) => c && { ...c, cuentas: c.cuentas.map((x) => ({ ...x, guarda: x.id === id })) });
      cambiar(() => repo.guardarEnCalendario(id));
    },
  };
}
export type CalendarioMundo = ReturnType<typeof useCalendario>;
