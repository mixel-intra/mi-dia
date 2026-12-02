"use client";

// La hoja de la ficha (docs/03, «Abrir una ficha existente» y «Crear con detalle»).
//
// Abrir: columna con su punto y «Listo»; título editable; «Más detalles» cerrado con notas,
// estado, prioridad, fecha, etiqueta y «Eliminar pendiente». Se guarda al tocar «Listo», al dar
// Enter en el título o al cerrar: no hay botón Guardar.
// Crear: misma hoja con todo a la vista, «Cancelar» y «Agregar».
// (Estatus, avance e historial llegan en la Fase 3; «Para» y la conversación, en la Fase 4.)

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { columna, ETAPAS, PRIORIDADES, type ColumnaId, type Etiqueta, type Ficha, type Prioridad } from "@/lib/tablero/tipos";

export interface ValoresHoja {
  title: string;
  notes: string;
  col: ColumnaId;
  priority: Prioridad;
  dueOn: string | null;
  tagId: string | null;
}

export type CierreHoja = { tipo: "cancelar" } | { tipo: "eliminar" } | { tipo: "guardar"; valores: ValoresHoja };

interface Props {
  /** Ficha que se edita; nula al crear. */
  ficha: Ficha | null;
  /** Al crear: columna donde nacerá y valores iniciales. */
  inicial: ValoresHoja;
  etiquetas: Etiqueta[];
  alCerrar: (cierre: CierreHoja) => void;
}

export function HojaFicha({ ficha, inicial, etiquetas, alCerrar }: Props) {
  const crear = ficha === null;
  const dialogo = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLTextAreaElement>(null);
  const listo = useRef<HTMLButtonElement>(null);
  const motivo = useRef<"guardar" | "cancelar" | "eliminar">("guardar");
  const [v, setV] = useState<ValoresHoja>(inicial);
  const cerrado = useRef(false);

  const cambiar = <K extends keyof ValoresHoja>(campo: K, valor: ValoresHoja[K]) => setV((x) => ({ ...x, [campo]: valor }));

  const ajustarAlto = () => {
    const ta = titulo.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${ta.scrollHeight}px`;
  };

  useEffect(() => {
    const d = dialogo.current;
    if (!d || d.open) return;
    d.showModal();
    d.scrollTop = 0;
    if (crear) titulo.current?.focus();
    else listo.current?.focus();
    ajustarAlto();
  }, [crear]);

  useLayoutEffect(ajustarAlto, [v.title]);

  const cerrar = (como: "guardar" | "cancelar" | "eliminar") => {
    motivo.current = como;
    dialogo.current?.close();
  };

  const alCerrarDialogo = () => {
    if (cerrado.current) return;
    cerrado.current = true;
    const m = motivo.current;
    if (m === "guardar") alCerrar({ tipo: "guardar", valores: v });
    else alCerrar({ tipo: m });
  };

  const col = columna(crear ? inicial.col : ficha.col);

  return (
    <dialog
      ref={dialogo}
      className="hoja"
      aria-labelledby="fTitle"
      onClose={alCerrarDialogo}
      onCancel={() => {
        // Esc: al crear, cancela; al editar, cierra y guarda.
        if (crear) motivo.current = "cancelar";
      }}
      onClick={(e) => {
        if (e.target === dialogo.current) cerrar("guardar");
      }}
    >
      <form
        className="sheet"
        onSubmit={(e) => {
          e.preventDefault();
          cerrar("guardar");
        }}
      >
        <div className="grabber" aria-hidden="true" />
        <div className="sheet-head">
          {crear ? (
            <button className="text-btn" type="button" onClick={() => cerrar("cancelar")}>
              Cancelar
            </button>
          ) : null}
          <span className={`kicker tone-${col.tono}`}>{crear ? "Nuevo pendiente" : col.nombre}</span>
          <button className="text-btn" type="submit" ref={listo}>
            {crear ? "Agregar" : "Listo"}
          </button>
        </div>

        <label className="sr-only" htmlFor="fTitle">
          Título
        </label>
        <textarea
          ref={titulo}
          className="f-title"
          id="fTitle"
          rows={1}
          placeholder="Título"
          enterKeyHint="done"
          value={v.title}
          onChange={(e) => cambiar("title", e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              cerrar("guardar");
            }
          }}
        />

        <details className={`more${crear ? " flat" : ""}`} open={crear || undefined}>
          <summary>Más detalles</summary>
          <div className="more-body">
            <label className="sr-only" htmlFor="fNotes">
              Notas
            </label>
            <textarea
              className="f-notes"
              id="fNotes"
              rows={3}
              placeholder="Notas"
              value={v.notes}
              onChange={(e) => cambiar("notes", e.target.value)}
            />

            <fieldset className="field">
              <legend>Estado</legend>
              <div className="seg">
                {ETAPAS.map((c) => (
                  <label key={c.id}>
                    <input
                      type="radio"
                      name="fStatus"
                      value={c.id}
                      checked={v.col === c.id}
                      onChange={() => cambiar("col", c.id)}
                    />
                    <span>{c.corto}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="field">
              <legend>Prioridad</legend>
              <div className="seg">
                {PRIORIDADES.map((p) => (
                  <label key={p.id}>
                    <input
                      type="radio"
                      name="fPrio"
                      value={p.id}
                      checked={v.priority === p.id}
                      onChange={() => cambiar("priority", p.id)}
                    />
                    <span>{p.nombre}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="grid2">
              <div className="field">
                <label htmlFor="fDue">Fecha</label>
                <input
                  type="date"
                  id="fDue"
                  value={v.dueOn ?? ""}
                  onChange={(e) => cambiar("dueOn", e.target.value || null)}
                />
              </div>
              <div className="field">
                <label htmlFor="fTag">Etiqueta</label>
                <select id="fTag" value={v.tagId ?? ""} onChange={(e) => cambiar("tagId", e.target.value || null)}>
                  <option value="">Sin etiqueta</option>
                  {etiquetas.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {crear ? null : (
              <button className="danger-btn" type="button" onClick={() => cerrar("eliminar")}>
                Eliminar pendiente
              </button>
            )}
          </div>
        </details>
      </form>
    </dialog>
  );
}
