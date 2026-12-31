"use client";

// El perfil de una persona (docs/02, sección 47): se abre al tocar su nombre en el chat.

import { useEffect, useMemo, useRef, useState } from "react";
import { esFoto, type Archivo } from "@/lib/tablero/adjuntos";
import { archivosDelChat, juntarArchivos } from "@/lib/tablero/chats";
import { haceCuanto } from "@/lib/tablero/presencia";
import { movimientoReducido } from "../tablero/useFlip";
import { Hoja } from "./Adjuntos";
import { Cara, Icono, type NombreIcono } from "./iconos";
import { primero, useMundo } from "./mundo";
import { CabezaPanel } from "./Panel";
import { Visor } from "./Visor";

/** «En junta hasta las 11:30», «En línea», «Hace 12 min» o nada, si nunca ha entrado. */
export function useCuandoEstuvo(otro: string): { aqui: boolean; junta: boolean; dice: string } {
  const { estaAqui, ocupado, ultimaVez, zona, hoy, minutos } = useMundo();
  const aqui = estaAqui(otro);
  const junta = ocupado(otro);
  const [vez, setVez] = useState<{ de: string; at: string | null } | null>(null);
  const pregunta = useRef(ultimaVez);
  useEffect(() => {
    pregunta.current = ultimaVez;
  });
  useEffect(() => {
    if (aqui || !otro) return;
    let vigente = true;
    pregunta.current(otro).then(
      (at) => vigente && setVez({ de: otro, at }),
      () => undefined,
    );
    return () => {
      vigente = false;
    };
  }, [otro, aqui]);
  return useMemo(() => {
    // `minutos` cambia cada minuto: con él avanza la cuenta.
    void minutos;
    if (junta) return { aqui, junta: true, dice: junta };
    if (aqui) return { aqui, junta: false, dice: "En línea" };
    return { aqui, junta: false, dice: vez?.de === otro && vez.at ? haceCuanto(vez.at, new Date().getTime(), zona, hoy) : "" };
  }, [aqui, junta, vez, otro, zona, hoy, minutos]);
}

/** Todo lo que nos hemos mandado: en el chat y en los pendientes entre los dos. */
function useArchivosCon(otro: string): Archivo[] {
  const { chat, enviados, fichas, archivo, archivosDeFichas } = useMundo();
  const [deFichas, setDeFichas] = useState<Archivo[]>([]);
  const ids = [...enviados.filter((e) => e.para === otro), ...[...fichas, ...archivo].filter((f) => f.sentBy === otro)].map((f) => f.id).join();
  useEffect(() => {
    if (!ids) return;
    let vigente = true;
    archivosDeFichas(ids.split(",")).then(
      (l) => vigente && setDeFichas(l),
      () => undefined,
    );
    return () => {
      vigente = false;
    };
  }, [ids, archivosDeFichas]);
  return useMemo(() => juntarArchivos(archivosDelChat(chat.filter((m) => m.otro === otro)), deFichas), [chat, otro, deFichas]);
}

function Cuadro({ a, alVer }: { a: Archivo; alVer: (a: Archivo) => void }) {
  const src = a.chica ?? (esFoto(a) ? a.url : null);
  return (
    <button type="button" data-pieza={a.id} aria-label={src ? `Ver ${a.nombre}` : undefined} title={esFoto(a) ? undefined : a.nombre} onClick={() => alVer(a)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" draggable={false} loading="lazy" className={esFoto(a) ? "" : "hoja"} />
      ) : (
        <span>
          <Hoja nombre={a.nombre} />
          <small>{a.nombre}</small>
        </span>
      )}
    </button>
  );
}

export function PanelPersona({ otro }: { otro: string }) {
  const { yo, nombre, gente, refrescarGente, enviados, fichas, chat, ir, volverA, pedir } = useMundo();
  const { aqui, junta, dice } = useCuandoEstuvo(otro);
  const archivos = useArchivosCon(otro);
  const [viendo, setViendo] = useState<Archivo | null>(null);
  const [saludo, setSaludo] = useState("");
  const cara = useRef<HTMLButtonElement>(null);
  const reloj = useRef(0);
  const refresca = useRef(refrescarGente);
  useEffect(() => {
    // Su estado pudo cambiar desde que abrí la app.
    refresca.current();
    return () => clearTimeout(reloj.current);
  }, []);
  const quien = nombre(otro);
  const p = gente[otro];
  const pendientes = enviados.filter((e) => e.para === otro && e.col !== "done").length + fichas.filter((f) => f.sentBy === otro && f.col !== "done").length;
  const destacados = chat.filter((m) => m.otro === otro && m.destacado).length;
  const saludar = () => {
    clearTimeout(reloj.current);
    setSaludo(aqui ? `Hola, ${primero(nombre(yo))}` : "Regreso al rato");
    reloj.current = window.setTimeout(() => setSaludo(""), 2200);
    if (!movimientoReducido()) cara.current?.animate([0, -7, 6, -3, 0].map((g) => ({ transform: `rotate(${g}deg)` })), { duration: 620, easing: "ease-in-out" });
  };
  const globo = saludo || p?.estado;
  const fila = (texto: string, n: number, alAbrir: () => void) => (
    <button type="button" className="n-pfila" onClick={alAbrir}>
      <span>{texto}</span>
      <small>{n || ""}</small>
      <Icono i="adelante" />
    </button>
  );
  const accion = (i: NombreIcono) => (
    <i>
      <Icono i={i} />
    </i>
  );
  return (
    <>
      <div className={`n-aura${aqui ? "" : " no"}`} aria-hidden="true">
        <Cara nombre={quien} />
      </div>
      <CabezaPanel titulo="" />
      <div className="n-sc n-perfil">
        <div className="n-retrato">
          {globo ? (
            <span className="n-globo" key={globo} aria-live="polite">
              {globo}
            </span>
          ) : null}
          <button type="button" ref={cara} onClick={saludar}>
            <span className="sr-only">Saludar a {primero(quien)}</span>
            <Cara nombre={quien} vivo sinEstado />
          </button>
        </div>
        <h2>{quien}</h2>
        {p?.puesto ? <p>{p.puesto}</p> : null}
        {dice ? <p className={junta ? "j" : aqui ? "si" : "no"}>{dice}</p> : null}
        <div className="n-pacc">
          <button type="button" onClick={() => volverA({ k: "chat", id: otro })}>
            {accion("burbuja")}
            Mensaje
          </button>
          {p?.correo ? (
            <a href={`mailto:${p.correo}`} title={p.correo}>
              {accion("correo")}
              Correo
            </a>
          ) : null}
          <button type="button" onClick={() => pedir(otro)}>
            {accion("mas")}
            Pedirle algo
          </button>
        </div>
        {archivos.length ? (
          <div className="n-pcaja">
            {fila("Fotos y archivos", archivos.length, () => ir({ k: "archivos", id: otro }, true))}
            <div className="n-ptira">
              {archivos.slice(-12).reverse().map((a) => (
                <Cuadro key={a.id} a={a} alVer={setViendo} />
              ))}
            </div>
          </div>
        ) : null}
        <div className="n-pcaja">
          {fila("Pendientes", pendientes, () => ir({ k: "lista", id: otro }, true))}
          {destacados ? fila("Destacados", destacados, () => ir({ k: "destacados", id: otro }, true)) : null}
        </div>
      </div>
      {viendo ? <Visor a={viendo} lista={archivos} alCerrar={() => setViendo(null)} /> : null}
    </>
  );
}

export function PanelArchivos({ otro }: { otro: string }) {
  const archivos = useArchivosCon(otro);
  const [viendo, setViendo] = useState<Archivo | null>(null);
  return (
    <>
      <CabezaPanel titulo="Fotos y archivos" />
      <div className="n-sc">
        <div className="n-rej">
          {[...archivos].reverse().map((a) => (
            <Cuadro key={a.id} a={a} alVer={setViendo} />
          ))}
        </div>
      </div>
      {viendo ? <Visor a={viendo} lista={archivos} alCerrar={() => setViendo(null)} /> : null}
    </>
  );
}
