"use client";

import { useState } from "react";
import { Tablero } from "@/components/tablero/Tablero";
import {
  ETIQUETAS_DE_PRUEBA,
  PERSONAS_DE_PRUEBA,
  YO_DE_PRUEBA,
  avisosDePrueba,
  enviosDePrueba,
  fichasDePrueba,
  historialDePrueba,
  recibidasDePrueba,
} from "@/lib/tablero/datos-de-prueba";
import { relojDe } from "@/lib/tablero/fechas";
import type { Vista } from "@/lib/tablero/tipos";
import { ZONA_DEL_EQUIPO } from "@/lib/tiempo/tiempo";

// ?vacio muestra el tablero sin fichas, como lo verá alguien la primera vez.
// ?vista=compact abre en la vista compacta (en memoria la vista no se guarda al recargar).
export default function TableroDePrueba() {
  const [inicio] = useState(() => {
    const hoy = relojDe(ZONA_DEL_EQUIPO).hoy;
    const parametros = new URLSearchParams(window.location.search);
    const vacio = parametros.has("vacio");
    const vista: Vista = parametros.get("vista") === "compact" ? "compact" : "full";
    return {
      hoy,
      vista,
      fichas: vacio ? [] : fichasDePrueba(hoy),
      historial: vacio ? {} : historialDePrueba(hoy),
      envios: vacio ? [] : enviosDePrueba(hoy),
      recibidas: vacio ? {} : recibidasDePrueba(hoy),
      avisos: vacio ? [] : avisosDePrueba(hoy),
    };
  });
  return (
    <Tablero
      modo="memoria"
      fichasIniciales={inicio.fichas}
      etiquetas={ETIQUETAS_DE_PRUEBA}
      personas={PERSONAS_DE_PRUEBA}
      yo={YO_DE_PRUEBA}
      vistaInicial={inicio.vista}
      historialInicial={inicio.historial}
      enviosIniciales={inicio.envios}
      recibidasIniciales={inicio.recibidas}
      avisosIniciales={inicio.avisos}
      zona={ZONA_DEL_EQUIPO}
      hoyInicial={inicio.hoy}
    />
  );
}
