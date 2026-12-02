"use client";

// Vista expandida y compacta (docs/02, sección 15; docs/03, encabezado).
// En escritorio, un icono junto a los tres puntos; al pasar el cursor dice a cuál cambia.
// En el teléfono vive en el menú «···», que por ahora solo trae eso (decisión 85).

import { useEffect, useRef, useState } from "react";
import type { Vista } from "@/lib/tablero/tipos";
import { IconoMenu, IconoVistaCompacta, IconoVistaExpandida } from "./iconos";

function siguiente(vista: Vista): string {
  return vista === "full" ? "Cambiar a vista compacta" : "Cambiar a vista expandida";
}

export function BotonVista({ vista, alAlternar }: { vista: Vista; alAlternar: () => void }) {
  const expandida = vista === "full";
  const actual = expandida ? "Vista expandida" : "Vista compacta";
  return (
    <button
      className="icon-btn glass btn-vista"
      type="button"
      aria-pressed={expandida}
      aria-label={`${actual}. ${siguiente(vista)}`}
      title={`${actual} · ${siguiente(vista).toLowerCase()}`}
      onClick={alAlternar}
    >
      {/* La llave hace que el icono vuelva a entrar girando al cambiar (07, Tablero). */}
      <span key={vista} style={{ display: "grid" }}>
        {expandida ? <IconoVistaExpandida /> : <IconoVistaCompacta />}
      </span>
    </button>
  );
}

export function MenuMas({ vista, alAlternar }: { vista: Vista; alAlternar: () => void }) {
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const alTocarFuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAbierto(false);
      boton.current?.focus();
    };
    document.addEventListener("pointerdown", alTocarFuera);
    document.addEventListener("keydown", alTeclear);
    return () => {
      document.removeEventListener("pointerdown", alTocarFuera);
      document.removeEventListener("keydown", alTeclear);
    };
  }, [abierto]);

  return (
    <div className="menu-wrap" ref={caja}>
      <button
        ref={boton}
        className="icon-btn glass"
        type="button"
        aria-label="Más opciones"
        aria-haspopup="true"
        aria-expanded={abierto}
        onClick={() => setAbierto((a) => !a)}
      >
        <IconoMenu />
      </button>
      {abierto ? (
        <div className="menu" role="menu">
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setAbierto(false);
              alAlternar();
            }}
          >
            {siguiente(vista)}
          </button>
        </div>
      ) : null}
    </div>
  );
}
