"use client";

// Vista expandida y compacta (docs/02, sección 15; docs/03, encabezado).
// En escritorio, un icono junto al botón de mi perfil; al pasar el cursor dice a cuál cambia
// (también con la tecla E). En el teléfono vive en el menú «···» (paquete 1, punto 12).

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Vista } from "@/lib/tablero/tipos";
import { Cara } from "./Configuracion";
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

/** ¿Pantalla de teléfono? La misma regla que el CSS del tablero. */
const TELEFONO = "(max-width: 759px), (max-height: 500px)";

interface PropsMenu {
  vista: Vista;
  alVista: (vista: Vista) => void;
  nombre: string;
  /** Debajo del nombre: el estado, si no el puesto, si no «Mi perfil». */
  subtitulo: string;
  foto: string | null;
  alConfiguracion: () => void;
  /** «Cómo vas» (decisión 169): el avance de hoy (anillo en la foto) y la racha, arriba en el menú del teléfono. */
  comoVas: { fraccion: number; hoy: string; racha: string };
  /** «Empezar mi día» o «Cerrar mi día»: lo mismo que el botón del pie. Nulo si hoy no toca ninguno. */
  dia: { texto: string; alAbrir: () => void } | null;
  /** «Filtrar»: abre lo que abre el botón de filtros. Buscar tiene su lupa abajo (decisión 171). */
  alBuscar: () => void;
}

/**
 * El botón de la esquina (paquete 1, punto 12). En escritorio es mi foto o mi inicial y abre
 * Configuración directo. En el teléfono son los tres puntos y abre un menú corto: mi nombre y
 * puesto (abre Configuración), los números del día, «Empezar mi día» o «Cerrar mi día»,
 * «Filtrar», Vista (Expandida, Compacta) y Configuración (paquete 2, punto 5).
 */
export function MenuPerfil({ vista, alVista, nombre, subtitulo, foto, alConfiguracion, comoVas, dia, alBuscar }: PropsMenu) {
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

  const configurar = () => {
    setAbierto(false);
    alConfiguracion();
  };

  return (
    <div className="menu-wrap" ref={caja}>
      <button
        ref={boton}
        className="icon-btn glass btn-perfil"
        type="button"
        aria-label="Mi perfil y configuración"
        aria-haspopup="true"
        aria-expanded={abierto}
        style={{ "--avance": `${Math.round(comoVas.fraccion * 100)}%` } as CSSProperties}
        onClick={() => {
          if (window.matchMedia(TELEFONO).matches) setAbierto((a) => !a);
          else configurar();
        }}
      >
        <Cara clase="menu-face" foto={foto} nombre={nombre} />
        <IconoMenu />
      </button>
      {abierto ? (
        <div className="menu glass menu-perfil">
          <button type="button" className="me-row" onClick={configurar}>
            <Cara clase="me-av" foto={foto} nombre={nombre} />
            <span className="me-txt">
              <b>{nombre}</b>
              <small>{subtitulo}</small>
            </span>
          </button>
          <div className="como-vas" style={{ "--avance": `${Math.round(comoVas.fraccion * 100)}%` } as CSSProperties}>
            <i className="cv-ring" aria-hidden="true" />
            <p>
              <span className="cv-h">Cómo vas</span>
              <b>{comoVas.hoy}</b>
              <small>{comoVas.racha}</small>
            </p>
          </div>
          <hr />
          {dia ? (
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                setAbierto(false);
                dia.alAbrir();
              }}
            >
              {dia.texto}
            </button>
          ) : null}
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => {
              setAbierto(false);
              alBuscar();
            }}
          >
            Filtrar
          </button>
          <hr />
          <p className="menu-label" id="viewItemsLabel">
            Vista
          </p>
          <div role="group" aria-labelledby="viewItemsLabel" style={{ display: "contents" }}>
            {(["full", "compact"] as const).map((v) => (
              <button
                key={v}
                type="button"
                className="view-opt"
                aria-pressed={v === vista}
                onClick={() => {
                  setAbierto(false);
                  if (v !== vista) alVista(v);
                }}
              >
                {v === "full" ? <IconoVistaExpandida /> : <IconoVistaCompacta />}
                <span>{v === "full" ? "Expandida" : "Compacta"}</span>
              </button>
            ))}
          </div>
          <hr />
          <button type="button" onClick={configurar}>
            Configuración
          </button>
        </div>
      ) : null}
    </div>
  );
}
