"use client";

import { useState } from "react";
import { Tablero } from "@/components/tablero/Tablero";
import {
  CLIENTES_DE_PRUEBA,
  ETIQUETAS_DE_PRUEBA,
  PERSONAS_DE_PRUEBA,
  YO_DE_PRUEBA,
  avisosDePrueba,
  diaDePrueba,
  enviosDePrueba,
  fichasDePrueba,
  historialDePrueba,
  recibidasDePrueba,
  type ModoDiaDePrueba,
} from "@/lib/tablero/datos-de-prueba";
import { PERFIL_INICIAL, porArchivarSolas } from "@/lib/tablero/configuracion";
import { SIN_DIA } from "@/lib/tablero/dia";
import { relojDe } from "@/lib/tablero/fechas";
import type { Vista } from "@/lib/tablero/tipos";
import { ZONA_DEL_EQUIPO } from "@/lib/tiempo/tiempo";

// ?vacio muestra el tablero sin fichas, como lo verá alguien la primera vez.
// ?vista=compact abre en la vista compacta (en memoria la vista no se guarda al recargar).
// ?dia=nuevo|empezado|cerrado elige cómo empieza el día (ver diaDePrueba).
// ?visto: lo que Diego ya cerró espera mi visto bueno (paquete 1, punto 7).
// ?empezar: deja ver «Empezar mi día» en el pie y en el menú (oculto mientras se pule, decisión 183).
// ?home: abre con el home de bienvenida, como la app real (paquete 2). Sin él, entra directo al tablero.
export default function TableroDePrueba() {
  const [inicio] = useState(() => {
    const hoy = relojDe(ZONA_DEL_EQUIPO).hoy;
    const parametros = new URLSearchParams(window.location.search);
    const vacio = parametros.has("vacio");
    const vista: Vista = parametros.get("vista") === "compact" ? "compact" : "full";
    const modoDia = parametros.get("dia");
    const dia = (["nuevo", "empezado", "cerrado"].includes(modoDia ?? "") ? modoDia : "abierto") as ModoDiaDePrueba;
    // Como al abrir la app: lo que lleva 7 días o más en Hecho ya está en el archivo.
    const todas = vacio ? [] : fichasDePrueba(hoy);
    const archivo = porArchivarSolas(todas, hoy, PERFIL_INICIAL.archiveDays);
    return {
      hoy,
      vista,
      archivo,
      fichas: todas.filter((f) => !archivo.includes(f)),
      historial: vacio ? {} : historialDePrueba(hoy),
      envios: vacio ? [] : enviosDePrueba(hoy, parametros.has("visto")),
      recibidas: vacio ? {} : recibidasDePrueba(hoy),
      avisos: vacio ? [] : avisosDePrueba(hoy, parametros.has("visto")),
      dia: vacio ? SIN_DIA : diaDePrueba(hoy, dia),
      home: parametros.has("home"),
      empezar: parametros.has("empezar"),
      // Clientes (decisión 188): `?clientes` trae el catálogo y soy quien lo lleva; `?clientes=equipo`, solo lo veo.
      clientes: parametros.has("clientes") ? CLIENTES_DE_PRUEBA : [],
      admin: parametros.has("clientes") && parametros.get("clientes") !== "equipo",
    };
  });
  return (
    <Tablero
      modo="memoria"
      fichasIniciales={inicio.fichas}
      etiquetas={ETIQUETAS_DE_PRUEBA}
      clientes={inicio.clientes}
      admin={inicio.admin}
      personas={PERSONAS_DE_PRUEBA}
      yo={YO_DE_PRUEBA}
      perfil={{ ...PERFIL_INICIAL, role: "Dirección General" }}
      archivoInicial={inicio.archivo}
      vistaInicial={inicio.vista}
      historialInicial={inicio.historial}
      enviosIniciales={inicio.envios}
      recibidasIniciales={inicio.recibidas}
      avisosIniciales={inicio.avisos}
      diaInicial={inicio.dia}
      zona={ZONA_DEL_EQUIPO}
      hoyInicial={inicio.hoy}
      bienvenida={inicio.home}
      empezar={inicio.empezar}
    />
  );
}
