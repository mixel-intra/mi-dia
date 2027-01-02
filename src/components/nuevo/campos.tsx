"use client";

// Los campos que se eligen de un menú: columna, persona, fecha, etiqueta y repetir.

import { useRef, useState, type ReactNode } from "react";
import { esMismaRepeticion, fechasRapidas, repeticionesRapidas } from "@/lib/tablero/nuevo";
import { textoRegla, type ReglaRepetir } from "@/lib/tablero/repetir";
import { ETAPAS, type ColumnaId, type Etiqueta, type Persona } from "@/lib/tablero/tipos";
import { Cara, Icono, IconoEtiqueta } from "./iconos";
import { Menu } from "./Menu";

export interface DeMenu {
  ancla: HTMLElement;
  alCerrar: () => void;
}

/** Un valor que, al tocarlo, abre su menú. */
export function BotonMenu({ nombre, menu, children, className = "n-val" }: { nombre: string; menu: (m: DeMenu) => ReactNode; children: ReactNode; className?: string }) {
  const boton = useRef<HTMLButtonElement>(null);
  const [ancla, setAncla] = useState<HTMLElement | null>(null);
  return (
    <>
      <button
        ref={boton}
        type="button"
        className={className}
        aria-haspopup="menu"
        aria-expanded={ancla !== null}
        title={nombre}
        onClick={() => setAncla((a) => (a ? null : boton.current))}
      >
        <span className="sr-only">{nombre}: </span>
        {children}
        <Icono i="abajo" className="n-flecha" />
      </button>
      {ancla ? menu({ ancla, alCerrar: () => setAncla(null) }) : null}
    </>
  );
}

export function MenuColumna({ valor, alElegir, ...m }: DeMenu & { valor: ColumnaId; alElegir: (c: ColumnaId) => void }) {
  return <Menu {...m} nombre="Estado" opciones={ETAPAS.map((c) => ({ texto: c.nombre, puesta: c.id === valor, alElegir: () => alElegir(c.id) }))} />;
}

export function MenuPersona({ personas, valor, conmigo, alElegir, ...m }: DeMenu & { personas: Persona[]; valor: string; conmigo?: boolean; alElegir: (id: string) => void }) {
  return (
    <Menu
      {...m}
      nombre="Persona"
      opciones={[
        ...(conmigo ? [{ texto: "Para mí", puesta: !valor, alElegir: () => alElegir("") }] : []),
        ...personas.map((p) => ({ texto: p.name, icono: <Cara nombre={p.name} chica />, puesta: conmigo ? p.id === valor : undefined, alElegir: () => alElegir(p.id) })),
      ]}
    />
  );
}

/** A quién más se le cuenta (docs/02, sección 67). Tocar a alguien lo pone o lo quita. */
export function ConCopia({ personas, para, valor, vacio = "Nadie", antes = "", alCambiar }: { personas: Persona[]; para: string; valor: readonly string[]; vacio?: string; antes?: string; alCambiar: (persona: string, si: boolean) => void }) {
  const van = personas.filter((p) => valor.includes(p.id));
  return (
    <BotonMenu
      nombre="Con copia"
      menu={(m) => (
        <Menu
          {...m}
          nombre="Con copia"
          opciones={personas
            .filter((p) => p.id !== para)
            .map((p) => ({ texto: p.name, icono: <Cara nombre={p.name} chica />, puesta: valor.includes(p.id), alElegir: () => alCambiar(p.id, !valor.includes(p.id)) }))}
        />
      )}
    >
      {van.length ? <Cara nombre={van[0].name} chica /> : null}
      {van.length ? `${antes}${van[0].name.split(" ")[0]}${van.length > 1 ? ` y ${van.length - 1} más` : ""}` : vacio}
    </BotonMenu>
  );
}
export const conOSin = (lista: readonly string[], id: string, si: boolean) => (si ? [...lista, id] : lista.filter((x) => x !== id));

export function MenuFecha({ hoy, valor, alElegir, ...m }: DeMenu & { hoy: string; valor: string | null; alElegir: (f: string | null) => void }) {
  return (
    <Menu
      {...m}
      nombre="Para cuándo"
      opciones={[
        ...fechasRapidas(hoy).map((f) => ({ texto: f.texto, puesta: f.valor === valor, alElegir: () => alElegir(f.valor) })),
        { texto: "Sin fecha", puesta: !valor, alElegir: () => alElegir(null) },
      ]}
      pie={
        <input
          type="date"
          className="n-campo"
          aria-label="Otra fecha"
          defaultValue={valor ?? ""}
          // Al escribirla con teclado pasa por años a medias: solo cuenta una fecha completa.
          onChange={(e) => {
            if (/^20\d\d-/.test(e.target.value)) alElegir(e.target.value);
          }}
          onKeyDown={(e) => e.key === "Enter" && m.alCerrar()}
        />
      }
    />
  );
}

export function MenuEtiqueta({
  etiquetas,
  valor,
  vacio = "Sin etiqueta",
  alElegir,
  alCrear,
  ...m
}: DeMenu & { etiquetas: Etiqueta[]; valor: string | null; vacio?: string; alElegir: (id: string | null) => void; alCrear?: (nombre: string) => Etiqueta }) {
  return (
    <Menu
      {...m}
      nombre="Etiqueta"
      opciones={[
        { texto: vacio, puesta: !valor, alElegir: () => alElegir(null) },
        ...etiquetas.map((e) => ({ texto: e.name, icono: <IconoEtiqueta etiqueta={e} />, puesta: e.id === valor, alElegir: () => alElegir(e.id) })),
      ]}
      pie={
        alCrear ? (
          <input
            className="n-campo"
            placeholder="Nueva etiqueta"
            aria-label="Nueva etiqueta"
            maxLength={40}
            autoComplete="off"
            onKeyDown={(e) => {
              const nombre = e.currentTarget.value.trim();
              if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
              e.preventDefault();
              if (!nombre) return;
              alElegir(alCrear(nombre).id);
              m.alCerrar();
            }}
          />
        ) : null
      }
    />
  );
}

export function MenuRepetir({ hoy, valor, alElegir, ...m }: DeMenu & { hoy: string; valor: ReglaRepetir | null; alElegir: (r: ReglaRepetir | null) => void }) {
  const rapidas = repeticionesRapidas(hoy);
  const propia = valor && !rapidas.some((r) => esMismaRepeticion(r.regla, valor)) ? valor : null;
  return (
    <Menu
      {...m}
      nombre="Repetir"
      opciones={[
        ...rapidas.map((r) => ({ texto: r.texto, puesta: esMismaRepeticion(r.regla, valor), alElegir: () => alElegir(r.regla) })),
        ...(propia ? [{ texto: textoRegla(propia), puesta: true, alElegir: () => undefined }] : []),
      ]}
    />
  );
}
