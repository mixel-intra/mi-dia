"use client";

import { useState } from "react";
import { Tablero } from "@/components/tablero/Tablero";
import { ETIQUETAS_DE_PRUEBA, fichasDePrueba } from "@/lib/tablero/datos-de-prueba";
import { relojDe } from "@/lib/tablero/fechas";
import { ZONA_DEL_EQUIPO } from "@/lib/tablero/tiempo-temporal";

// ?vacio muestra el tablero sin fichas, como lo verá alguien la primera vez.
export default function TableroDePrueba() {
  const [inicio] = useState(() => {
    const hoy = relojDe(ZONA_DEL_EQUIPO).hoy;
    const vacio = new URLSearchParams(window.location.search).has("vacio");
    return { hoy, fichas: vacio ? [] : fichasDePrueba(hoy) };
  });
  return (
    <Tablero
      modo="memoria"
      fichasIniciales={inicio.fichas}
      etiquetas={ETIQUETAS_DE_PRUEBA}
      zona={ZONA_DEL_EQUIPO}
      hoyInicial={inicio.hoy}
    />
  );
}
