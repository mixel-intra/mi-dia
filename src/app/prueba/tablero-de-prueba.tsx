"use client";

import { sumarDias } from "@/lib/tiempo/tiempo";
import type { MisFechas } from "@/lib/tablero/sorpresas";
import { useState } from "react";
import { Tablero } from "@/components/tablero/Tablero";
import {
  ETIQUETAS_DE_PRUEBA,
  PERSONAS_DE_PRUEBA,
  YO_DE_PRUEBA,
  avisosDePrueba,
  diaDePrueba,
  directosDePrueba,
  notasDePrueba,
  TEMAS_DE_PRUEBA,
  fotosDePrueba,
  gruposDePrueba,
  mensajesDeGrupos,
  mensajesDeRobots, citasDePrueba,
  ROBOTS_DE_PRUEBA,
  GENTE_DE_PRUEBA,
  enviosDePrueba,
  fichaEnEsperaDePrueba,
  pedidaDePrueba,
  fichasDePrueba,
  historialDePrueba,
  MAS_PERSONAS,
  masEnvios,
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
// La mitad pública de una llave de notificaciones que nadie guardó: enseña el interruptor, no manda.
const LLAVE_DE_PRUEBA = "BCHbVhI7yOU6Ia46T8W0G03nHRLbi6zGhTSpBVjW1Lkvz1HnUISMoFmEXVYemXtI8MLPckPg3oDr_aQyJiQ0FOM";

// ?dia=nuevo|empezado|cerrado elige cómo empieza el día (ver diaDePrueba).
// ?visto: lo que Diego ya cerró espera mi visto bueno (paquete 1, punto 7).
// ?espera: lo que me enviaron pide visto bueno: al cerrarlo, la tarjeta dice «En espera» (docs/02 §29).
// ?empezar: deja ver «Empezar mi día» en el pie y en el menú (oculto mientras se pule, decisión 183).
// ?home: abre con el home de bienvenida, como la app real (paquete 2). Sin él, entra directo al tablero.
// ?muchos: más gente y más pendientes, para ver Equipo cuando no caben todas (docs/02 §35).
// ?fotos: Ana me mandó cinco fotos y un Word (docs/02 §47).
// ?grupos: dos grupos, un chat fijo y Luis en junta (docs/02 §57). Sale solo al abrir a mano.
// ?citas: dos citas y un pendiente del que estoy al tanto, en los chats (docs/02 §66 y §67). Sale solo a mano.
// ?juntas: con dos calendarios conectados (docs/02 §54); ?juntas=falla: el segundo perdió el permiso.
// ?nuevo / ?antes: el diseño nuevo (docs/02 §34) sale al abrir a mano, desde su inicio (?tablero lo
// salta); las pruebas de siempre ven el publicado y las suyas lo piden con ?nuevo.
/** `?sorpresa=cumple` o `?sorpresa=aniversario` (con `&anos=3`); `&nina`, `&monito=3-3-10…` (el avatar que ya eligió) y `&tarde` para dos días después.
 * `?sorpresa=fin` es fin de año (docs/02 §56); con `&tarde`, ya en enero. Sin él no sale, aunque hoy sea 31. */
function fechasDePrueba(p: URLSearchParams, hoy: string): MisFechas | null {
  const cual = p.get("sorpresa");
  if (!cual) return null;
  const dia = sumarDias(hoy, p.has("tarde") ? -2 : 0);
  const nina = p.has("nina");
  if (cual === "fin") return { nina };
  return cual === "cumple" ? { cumple: dia.slice(5), nina } : { entro: `${Number(dia.slice(0, 4)) - Number(p.get("anos") ?? 1)}${dia.slice(4)}`, nina };
}

/**
 * Los ejemplos traen horas fijas de hoy («7:52», «10:00»). Si aún no dan esas horas, se recorren a
 * hace un momento, en el mismo orden: un mensaje del futuro nunca quedaría leído y trabaría el chat.
 */
function yaPaso<T>(x: T, ahora: number): T {
  if (typeof x === "string") {
    const t = /^\d{4}-\d{2}-\d{2}T/.test(x) ? Date.parse(x) : NaN;
    return (t > ahora ? new Date(ahora - Math.max(1000, 86_400 - (t - ahora) / 1000)).toISOString() : x) as T;
  }
  if (Array.isArray(x)) return x.map((y) => yaPaso(y, ahora)) as T;
  if (x && typeof x === "object" && Object.getPrototypeOf(x) === Object.prototype)
    return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, yaPaso(v, ahora)])) as T;
  return x;
}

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
    const nuevo = parametros.has("nuevo") || (!navigator.webdriver && !parametros.has("antes"));
    // En el nuevo ya no se pide visto bueno de lo propio (decisión 208).
    const pedida = muestra && !vacio && !nuevo ? pedidaDePrueba(hoy) : null;
    const todas = base.map((f) => (espera && f.sentBy ? { ...f, pideOk: true, okAt: null } : f));
    const archivo = porArchivarSolas(todas, hoy, PERFIL_INICIAL.archiveDays);
    const conGrupos = nuevo && !vacio && (parametros.has("grupos") || !navigator.webdriver);
    const conRobots = conGrupos && (parametros.has("robots") || !navigator.webdriver);
    const conCitas = nuevo && !vacio && (parametros.has("citas") || !navigator.webdriver);
    const datos = yaPaso({
      hoy,
      nuevo,
      vista,
      archivo,
      fichas: todas.filter((f) => !archivo.includes(f)),
      historial: vacio ? {} : historialDePrueba(hoy),
      envios: vacio ? [] : [...enviosDePrueba(hoy, parametros.has("visto")), ...(pedida ? [pedida.envio] : []), ...(parametros.has("muchos") ? masEnvios(hoy) : [])],
      recibidas: vacio ? {} : recibidasDePrueba(hoy),
      directos: vacio ? [] : [...directosDePrueba(hoy), ...notasDePrueba(hoy), ...(parametros.has("fotos") ? fotosDePrueba(hoy) : []), ...(conGrupos ? mensajesDeGrupos(hoy) : []), ...(conRobots ? mensajesDeRobots(hoy) : [])],
      temas: vacio ? [] : TEMAS_DE_PRUEBA,
      personas: parametros.has("muchos") ? [...PERSONAS_DE_PRUEBA, ...MAS_PERSONAS] : PERSONAS_DE_PRUEBA,
      avisos: vacio ? [] : [...(pedida ? [pedida.aviso] : []), ...avisosDePrueba(hoy, parametros.has("visto"))],
      dia: vacio ? SIN_DIA : diaDePrueba(hoy, dia),
      home: parametros.has("home") || (nuevo && !navigator.webdriver && !parametros.has("tablero")),
      empezar: parametros.has("empezar"),
      fechas: fechasDePrueba(parametros, hoy),
      monito: parametros.get("monito") ?? undefined,
      fin: parametros.get("sorpresa") === "fin" ? (parametros.has("tarde") ? "2027-01-01" : "2026-12-31") : null,
      calendario: parametros.get("juntas") === "falla" ? ("falla" as const) : parametros.has("juntas") ? ("conectada" as const) : ("sin" as const),
      conGrupos,
      conRobots,
    }, Date.now());
    // Aparte: una cita es para después, y lo de arriba recorta a ahora lo que aún no pasa.
    return conCitas ? { ...datos, directos: [...datos.directos, ...citasDePrueba(hoy).map((m) => ({ ...m, at: yaPaso(m.at, Date.now()) }))] } : datos;
  });
  const [grupos] = useState(() => (inicio.conGrupos ? gruposDePrueba(Date.now()) : null));
  return (
    <Tablero
      modo="memoria"
      fichasIniciales={inicio.fichas}
      etiquetas={ETIQUETAS_DE_PRUEBA}
      personas={inicio.personas}
      yo={YO_DE_PRUEBA}
      perfil={{ ...PERFIL_INICIAL, role: "Dirección General", monito: inicio.monito }}
      archivoInicial={inicio.archivo}
      vistaInicial={inicio.vista}
      historialInicial={inicio.historial}
      enviosIniciales={inicio.envios}
      recibidasIniciales={inicio.recibidas}
      directosIniciales={inicio.directos}
      genteInicial={GENTE_DE_PRUEBA}
      temasIniciales={inicio.temas}
      avisosIniciales={inicio.avisos}
      diaInicial={inicio.dia}
      zona={ZONA_DEL_EQUIPO}
      hoyInicial={inicio.hoy}
      bienvenida={inicio.home}
      empezar={inicio.empezar}
      nuevo={inicio.nuevo}
      misFechas={inicio.fechas}
      diaDelFin={inicio.fin}
      llaveNotificaciones={LLAVE_DE_PRUEBA}
      calendarioInicial={inicio.calendario}
      gruposIniciales={grupos}
      robotsIniciales={inicio.conRobots ? ROBOTS_DE_PRUEBA : undefined}
    />
  );
}
