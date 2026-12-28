"use client";

// Un solo filtro para Mi día y Equipo (docs/02, sección 36): el estado y la etiqueta en un menú, y
// lo elegido en pastillas que se quitan con su tache.

import { useState } from "react";
import type { FiltroEquipo } from "@/lib/tablero/chats";
import type { Etiqueta } from "@/lib/tablero/tipos";
import { useCuentasEquipo } from "./Equipo";
import { Icono, IconoEtiqueta } from "./iconos";
import { Menu, type Opcion } from "./Menu";

interface Props {
  vista: "dia" | "equipo";
  etiquetas: readonly Etiqueta[];
  etiqueta: string | null;
  estado: FiltroEquipo;
  /** Las mías que ya pasaron su fecha. */
  atrasadas: number;
  alEtiqueta: (id: string | null) => void;
  alEstado: (f: FiltroEquipo) => void;
}

const NOMBRE = { revisar: "Por revisar", atrasados: "Atrasados" } as const;

/** Elegir lo que ya está puesto lo quita. Un estado sin nada no se ofrece. */
export function BotonFiltro(p: Props) {
  const [ancla, setAncla] = useState<HTMLElement | null>(null);
  const equipo = useCuentasEquipo();
  const cuentas = p.vista === "equipo" ? equipo : { revisar: 0, atrasados: p.atrasadas };
  const estados: Opcion[] = (["revisar", "atrasados"] as const)
    .filter((f) => cuentas[f] || p.estado === f)
    .map((f) => ({ texto: `${NOMBRE[f]} ${cuentas[f]}`, puesta: p.estado === f, alElegir: () => p.alEstado(p.estado === f ? "" : f) }));
  const etiquetas: Opcion[] = p.etiquetas.map((e, i) => ({
    texto: e.name,
    icono: <IconoEtiqueta etiqueta={e} />,
    puesta: e.id === p.etiqueta,
    aparte: i === 0 && estados.length > 0,
    alElegir: () => p.alEtiqueta(e.id === p.etiqueta ? null : e.id),
  }));
  if (!estados.length && !etiquetas.length) return null;
  return (
    <>
      <button
        type="button"
        className="n-x n-filtrar"
        aria-label="Filtrar"
        title="Filtrar"
        aria-haspopup="menu"
        aria-expanded={ancla !== null}
        onClick={(e) => {
          const b = e.currentTarget;
          setAncla((a) => (a ? null : b));
        }}
      >
        <Icono i="filtro" />
      </button>
      {ancla ? <Menu ancla={ancla} nombre="Filtrar" opciones={[...estados, ...etiquetas]} alCerrar={() => setAncla(null)} /> : null}
    </>
  );
}

export function PastillasFiltro(p: Props) {
  const etiqueta = p.etiquetas.find((e) => e.id === p.etiqueta);
  const puestas = [
    ...(p.estado ? [{ texto: NOMBRE[p.estado], quitar: () => p.alEstado("") }] : []),
    ...(etiqueta ? [{ texto: etiqueta.name, quitar: () => p.alEtiqueta(null) }] : []),
  ];
  if (!puestas.length) return null;
  return (
    <div className="n-pastillas">
      {puestas.map((x) => (
        <button type="button" key={x.texto} aria-label={`Quitar filtro ${x.texto}`} onClick={x.quitar}>
          <span>{x.texto}</span>
          <Icono i="x" />
        </button>
      ))}
    </div>
  );
}
