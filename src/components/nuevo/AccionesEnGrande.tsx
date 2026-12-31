"use client";

// Reaccionar, responder y destacar un archivo abierto en grande (docs/02, sección 50), y la fila de
// reacciones que también usa la plática.

import { useState } from "react";
import { REACCIONES, type Movimiento, type Reaccion } from "@/lib/tablero/chats";
import { Claude, Icono } from "./iconos";
import { Menu } from "./Menu";
import { useMundo } from "./mundo";

export function ElegirReaccion({ puesta, alElegir }: { puesta?: string; alElegir: (r: Reaccion | null) => void }) {
  return (
    <div className="n-cars" role="group" aria-label="Reaccionar">
      {REACCIONES.map(({ r, nombre }) => (
        <button type="button" key={r} aria-label={nombre} title={nombre} aria-pressed={puesta === r} onClick={() => alElegir(puesta === r ? null : r)}>
          {r === "claude" ? <Claude /> : r}
        </button>
      ))}
    </div>
  );
}

/** Reaccionar o destacar todo lo seleccionado. Si todos ya lo tienen, se les quita. */
export function useVarios(lista: readonly Movimiento[]) {
  const { yo, reaccionar, destacar } = useMundo();
  const primera = lista[0]?.reacciones?.[yo];
  const todosDestacados = lista.length > 0 && lista.every((m) => m.destacado);
  return {
    puesta: primera && lista.every((m) => m.reacciones?.[yo] === primera) ? primera : undefined,
    reaccionar: (r: Reaccion | null) => lista.forEach((m) => (m.reacciones?.[yo] ?? null) !== r && reaccionar(m, r)),
    destacados: { texto: todosDestacados ? "Quitar de destacados" : "Destacar", alElegir: () => lista.forEach((m) => m.destacado === todosDestacados && destacar(m)) },
  };
}

/** Con el archivo abierto hay espacio: reaccionar, responder y destacar a la vista. */
export function AccionesEnGrande({ m, alResponder }: { m: Movimiento; alResponder: () => void }) {
  const { yo, reaccionar, destacar } = useMundo();
  const [ancla, setAncla] = useState<HTMLElement | null>(null);
  const mia = m.reacciones?.[yo];
  const dice = m.destacado ? "Quitar de destacados" : "Destacar";
  return (
    <>
      <button
        type="button"
        className="n-x"
        aria-label="Reaccionar"
        title="Reaccionar"
        aria-haspopup="menu"
        onClick={(e) => {
          const b = e.currentTarget;
          setAncla((a) => (a ? null : b));
        }}
      >
        {mia ? <span aria-hidden="true">{mia === "claude" ? <Claude /> : mia}</span> : <Icono i="cara" />}
      </button>
      <button type="button" className="n-x" aria-label="Responder" title="Responder" onClick={alResponder}>
        <Icono i="regresa" />
      </button>
      <button type="button" className="n-x" aria-pressed={m.destacado} aria-label={dice} title={dice} onClick={() => destacar(m)}>
        <Icono i="estrella" />
      </button>
      {ancla ? (
        <Menu
          ancla={ancla}
          nombre="Reaccionar"
          caras
          opciones={[]}
          alCerrar={() => setAncla(null)}
          cabeza={
            <ElegirReaccion
              puesta={mia}
              alElegir={(r) => {
                setAncla(null);
                reaccionar(m, r);
              }}
            />
          }
        />
      ) : null}
    </>
  );
}
