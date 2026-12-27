"use client";

import { useState } from "react";
import { Tablero } from "@/components/tablero/Tablero";
import {
  ETIQUETAS_DE_PRUEBA,
  PERSONAS_DE_PRUEBA,
  YO_DE_PRUEBA,
  avisosDePrueba,
  diaDePrueba,
  enviosDePrueba,
  fichaEnEsperaDePrueba,
  pedidaDePrueba,
  fichasDePrueba,
  historialDePrueba,
  recibidasDePrueba,
  sueltosDePrueba,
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
// ?espera: lo que me enviaron pide visto bueno: al cerrarlo, la tarjeta dice «En espera» (docs/02 §29).
// ?empezar: deja ver «Empezar mi día» en el pie y en el menú (oculto mientras se pule, decisión 183).
// ?chat=persona: el prototipo de un chat por persona (a mano es lo normal); ?chat=ficha, el de hoy.
// ?limpio: el prototipo con lo menos posible a la vista (a mano es lo normal); ?antes, como está publicado.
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
    // ?espera: quien me envió algo pidió su visto bueno; al cerrarlo queda «En espera».
    const espera = parametros.has("espera");
    // La muestra de «En espera» sale al abrir a mano o con ?muestra; las pruebas automáticas
    // (navigator.webdriver) parten de los datos de siempre, para no mover sus conteos.
    const muestra = parametros.has("muestra") || !navigator.webdriver;
    const base = vacio ? [] : [...fichasDePrueba(hoy), ...(muestra ? [fichaEnEsperaDePrueba(hoy)] : [])];
    const pedida = muestra && !vacio ? pedidaDePrueba(hoy) : null;
    const todas = base.map((f) => (espera && f.sentBy ? { ...f, pideOk: true, okAt: null } : f));
    const archivo = porArchivarSolas(todas, hoy, PERFIL_INICIAL.archiveDays);
    return {
      hoy,
      vista,
      archivo,
      fichas: todas.filter((f) => !archivo.includes(f)),
      historial: vacio ? {} : historialDePrueba(hoy),
      envios: vacio ? [] : [...enviosDePrueba(hoy, parametros.has("visto")), ...(pedida ? [pedida.envio] : [])],
      recibidas: vacio ? {} : recibidasDePrueba(hoy),
      avisos: vacio ? [] : [...(pedida ? [pedida.aviso] : []), ...avisosDePrueba(hoy, parametros.has("visto"))],
      dia: vacio ? SIN_DIA : diaDePrueba(hoy, dia),
      chat: (parametros.get("chat") ?? (navigator.webdriver || parametros.has("antes") ? "ficha" : "persona")) === "persona" ? (vacio ? {} : sueltosDePrueba(hoy)) : undefined,
      limpio: parametros.has("limpio") || (!navigator.webdriver && !parametros.has("antes")),
      home: parametros.has("home"),
      empezar: parametros.has("empezar"),
    };
  });
  return (
    <Tablero
      modo="memoria"
      fichasIniciales={inicio.fichas}
      etiquetas={ETIQUETAS_DE_PRUEBA}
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
      chatPorPersona={inicio.chat}
      limpio={inicio.limpio}
      bienvenida={inicio.home}
      empezar={inicio.empezar}
    />
  );
}
