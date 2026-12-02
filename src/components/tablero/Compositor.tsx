"use client";

// Crear rápido (docs/02, sección 2): el «+» de una columna abre un campo ahí mismo.
// Enter guarda (y deja el campo listo para otra), Esc cancela, salir del campo guarda si hay texto.

import { useEffect, useRef } from "react";
import { columna, type ColumnaId } from "@/lib/tablero/tipos";

interface Props {
  col: ColumnaId;
  alGuardar: (titulo: string) => void;
  alCerrar: (regresarFoco: boolean) => void;
}

export function Compositor({ col, alGuardar, alCerrar }: Props) {
  const campo = useRef<HTMLTextAreaElement>(null);
  const abierto = useRef(true);

  useEffect(() => {
    abierto.current = true;
    campo.current?.focus();
    return () => {
      abierto.current = false;
    };
  }, []);

  const guardar = () => {
    const ta = campo.current;
    if (!ta) return;
    const texto = ta.value;
    ta.value = "";
    alGuardar(texto);
  };

  return (
    <div className="composer">
      <textarea
        ref={campo}
        id={`composer-${col}`}
        rows={2}
        placeholder="Nuevo pendiente"
        aria-label={`Nuevo pendiente en ${columna(col).nombre}`}
        enterKeyHint="done"
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            guardar();
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            if (campo.current) campo.current.value = "";
            abierto.current = false;
            alCerrar(true);
          }
        }}
        onBlur={() => {
          setTimeout(() => {
            if (!abierto.current) return;
            abierto.current = false;
            guardar();
            alCerrar(false);
          }, 0);
        }}
      />
      <p>Enter guarda · Esc cancela</p>
    </div>
  );
}
