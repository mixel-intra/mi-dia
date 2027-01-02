"use client";

// Las secciones de Configuración del diseño nuevo (docs/02, secciones 49 y 63): Perfil, Apariencia,
// Notificaciones, Se repiten y Calendario.

import { COLORES_CALENDARIO } from "@/lib/tablero/colores-calendario";
import { ABAJO, ABAJOS, alAzar, BARBA, conParte, escribirMonito, GESTO, GORRO, GRUPOS_DE_PARTES, leerMonito, LENTES, ordenDe, PARTES, PEINADO, PELO, PELOS, PIEL, PIELES, ROPA, ROPAS, TENIS, TENIS_, type Monito as TipoMonito } from "@/lib/tablero/monito";
import { Icono } from "./iconos";
import { Monito } from "./Monito";
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { cuandoSeQuita, DURACIONES, MAX_ESTADO, MAX_PUESTO, preguntaDelDia, type Perfil } from "@/lib/tablero/configuracion";
import { COLORES_GLOBO, conColor, escribirGlobos, leerGlobos, pintaDe, vestirGlobos, type Lado } from "@/lib/tablero/globos";
import { CALMAS, dichoHasta, enCalma, type Calma } from "@/lib/tablero/grupos";
import { CLAVES_NUEVO, FONDOS } from "@/lib/tablero/nuevo";
import { rutaMini } from "./Escena";
import { proximaDespues, textoRegla, type Repeticion } from "@/lib/tablero/repetir";
import { vencimiento } from "@/lib/tiempo/tiempo";
import { IconoBasurero } from "../tablero/iconos";
import { useGuardado } from "../tablero/useGuardado";
import type { GruposMundo } from "../tablero/useGrupos";
import type { Apariencia } from "./Mesa";
import type { CalendarioMundo } from "../tablero/useCalendario";
import type { Notificaciones } from "../tablero/useNotificaciones";
import { Horario } from "./AjusteNotificaciones";
import { CONECTAR_GOOGLE } from "./Calendario";

type Tema = "claro" | "oscuro";
type DePerfil = { perfil: Perfil; alPerfil: (c: Partial<Perfil>) => void };

/** Botones de una sola elección. */
function Tramos<T extends string | number>({ nombre, valor, opciones, alElegir }: { nombre: string; valor: T; opciones: readonly { id: T; texto: string }[]; alElegir: (v: T) => void }) {
  return (
    <div className="n-aj-seg" role="radiogroup" aria-label={nombre}>
      {opciones.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={o.id === valor} onClick={() => alElegir(o.id)}>
          {o.texto}
        </button>
      ))}
    </div>
  );
}

const alEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (e.key === "Enter") e.currentTarget.blur();
};

const COLORES: Record<number, readonly string[]> = { [PIEL]: PIELES, [PELO]: PELOS, [ROPA]: ROPAS.map((r) => r[0]), [ABAJO]: ABAJOS, [TENIS_]: TENIS };
/** Lo que se ve mejor de cerca, solo la cabeza. */
const DE_CERCA: readonly number[] = [PEINADO, GESTO, BARBA, LENTES, GORRO];

/** Así salgo en la página de un grupo: se elige una parte y luego cómo va. */
function TuMonito({ id, perfil, alPerfil }: DePerfil & { id: string }) {
  const m = leerMonito(perfil.monito, id);
  const [cual, setCual] = useState(0);
  const pon = (n: TipoMonito) => alPerfil({ monito: escribirMonito(n) });
  const grupo = GRUPOS_DE_PARTES[cual];
  return (
    <section className="n-aj-mono" aria-label="Tu avatar">
      <div className="n-aj-yo">
        <Monito de={m} px={8} />
        <button type="button" aria-label="Uno al azar" title="Uno al azar" onClick={() => pon(alAzar())}>
          <Icono i="dado" />
        </button>
      </div>
      <div className="n-aj-partes" role="tablist" aria-label="Qué cambiar">
        {GRUPOS_DE_PARTES.map((g, i) => (
          <button key={g.nombre} type="button" role="tab" aria-selected={i === cual} onClick={() => setCual(i)}>
            {g.nombre}
          </button>
        ))}
      </div>
      <div className="n-aj-caja" key={cual} role="tabpanel" aria-label={grupo.nombre} tabIndex={0}>
        {grupo.partes.map((parte) => {
          const { nombre, opciones } = PARTES[parte];
          const colores = COLORES[parte];
          const cabeza = DE_CERCA.includes(parte);
          return (
            <div key={parte}>
              <h4 aria-hidden="true">{nombre}</h4>
              <div className={`n-aj-opc${colores ? " col" : ""}`} role="radiogroup" aria-label={nombre}>
                {ordenDe(parte).map((v) => (
                  <button key={v} type="button" role="radio" aria-checked={m[parte] === v} aria-label={opciones[v]} title={opciones[v]} onClick={() => pon(conParte(m, parte, v))}>
                    {colores ? <i style={{ background: colores[v] }} /> : <Monito de={conParte(m, parte, v)} px={cabeza ? 4 : 3} cabeza={cabeza} />}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function AjustePerfil({ nombre, perfil, alPerfil, hoy, foto, conMonito }: DePerfil & { nombre: string; hoy: string; foto: ReactNode; conMonito?: string }) {
  const [texto, setTexto] = useState(perfil.status);
  const limpio = texto.replace(/\s+/g, " ").trim();
  // Lo que se escribe por primera vez dura hoy.
  const dias = perfil.status ? perfil.statusDays : 1;
  const guardar = (statusDays: number) => alPerfil({ status: limpio, statusDays: limpio ? statusDays : 0 });
  return (
    <div className="pane n-aj-per">
      <div className="n-aj-foto">
        {limpio ? <p className="n-globo">{limpio}</p> : null}
        {foto}
      </div>
      <h3>{nombre}</h3>
      <input
        type="text"
        className="n-aj-puesto"
        defaultValue={perfil.role}
        placeholder="Tu puesto"
        maxLength={MAX_PUESTO}
        aria-label="Puesto"
        autoComplete="off"
        onBlur={(e) => {
          const v = e.target.value.trim();
          if (v !== perfil.role) alPerfil({ role: v });
        }}
        onKeyDown={alEnter}
      />
      <input
        type="text"
        className="n-aj-estado"
        value={texto}
        placeholder={preguntaDelDia(hoy)}
        maxLength={MAX_ESTADO}
        aria-label="Estado"
        autoComplete="off"
        onChange={(e) => setTexto(e.target.value)}
        onBlur={() => limpio !== perfil.status && guardar(dias)}
        onKeyDown={alEnter}
      />
      <div className={`n-aj-abre${limpio ? " si" : ""}`}>
        <div>
          <p>Se queda</p>
          <Tramos nombre="Cuánto dura el estado" valor={dias} opciones={DURACIONES.map((d) => ({ id: d.dias as number, texto: d.texto }))} alElegir={guardar} />
          <p className="n-aj-hasta" aria-live="polite">{perfil.status ? cuandoSeQuita(dias, perfil.statusOn, hoy) : ""}</p>
        </div>
      </div>
      {conMonito ? <h4 className="pf-h">Así sales en los grupos</h4> : null}
      {conMonito ? <TuMonito id={conMonito} perfil={perfil} alPerfil={alPerfil} /> : null}
    </div>
  );
}

const MUESTRA: [Lado, string][] = [
  ["el", "¿Cómo vas con la propuesta?"],
  ["yo", "Ya casi. Me falta el precio."],
  ["yo", "Te la mando a las 5"],
  ["el", "Va, aquí la espero"],
];

/** El fondo y cuánto se ve: lo mismo en el menú de mi foto y en Configuración. */
export function ElegirFondo({ fondo, ver, alFondo, alVer }: Pick<Apariencia, "fondo" | "ver" | "alFondo" | "alVer">) {
  return (
    <>
      <div className="n-fondos" role="group" aria-label="Fondo">
        {FONDOS.map((f) => (
          <button key={f.id} type="button" aria-pressed={f.id === fondo} aria-label={f.nombre} title={f.nombre} style={{ backgroundImage: `url("${rutaMini(f.id)}")` }} onClick={() => alFondo(f.id)} />
        ))}
      </div>
      <label className="n-ver">
        Transparencia del fondo
        <input type="range" className="n-rango" min={0} max={100} value={ver} style={{ "--p": `${ver}%` } as CSSProperties} onChange={(e) => alVer(Number(e.target.value))} />
      </label>
    </>
  );
}

/** Cómo se ve Mi día: el tablero y, abajo, los globos del chat. */
export function AjusteApariencia({ apariencia: a, ...p }: DePerfil & { apariencia: Apariencia }) {
  return (
    <div className="pane n-aj-chat n-aj-apa">
      <div className="n-anima">
        <span>Tema</span>
        <Tramos nombre="Tema" valor={a.tema} opciones={[{ id: "claro" as Tema, texto: "Claro" }, { id: "oscuro" as Tema, texto: "Oscuro" }]} alElegir={(t) => t !== a.tema && a.alTema()} />
      </div>
      <h4 className="pf-h">Fondo</h4>
      <ElegirFondo {...a} />
      <div className="n-anima">
        <span id="n-aj-anima">Animaciones de fondo</span>
        <button type="button" className="n-sw" role="switch" aria-checked={a.anima} aria-labelledby="n-aj-anima" onClick={a.alAnima} />
      </div>
      <h4 className="pf-h">Colores del chat</h4>
      <Globos {...p} tema={a.tema} />
    </div>
  );
}

function Globos({ perfil, alPerfil, tema }: DePerfil & { tema: Tema }) {
  const [lado, setLado] = useState<Lado>("yo");
  // Mientras se mueve la barra se ve aquí; se guarda al soltar.
  const [globos, setGlobos] = useState(() => leerGlobos(perfil.bubbles));
  const id = useId();
  const g = globos[lado];
  const { clase, estilo } = vestirGlobos(escribirGlobos(globos), tema);
  const guardar = (con = globos) => {
    const bubbles = escribirGlobos(con);
    if (bubbles !== perfil.bubbles) alPerfil({ bubbles });
  };
  const pista = [0, 50, 100].map((fuerza) => pintaDe({ ...g, fuerza }, lado, tema).fondo).join(", ");
  return (
    <>
      <div className={`n-aj-muestra${clase}`} style={estilo} role="img" aria-label="Así se ve tu chat">
        {MUESTRA.map(([de, texto]) => (
          <span key={texto} className={`n-g${de === "yo" ? " yo" : ""}`}>
            {texto}
          </span>
        ))}
      </div>
      <Tramos nombre="Qué globos" valor={lado} opciones={[{ id: "yo", texto: "Lo que mando" }, { id: "el", texto: "Lo que me mandan" }]} alElegir={setLado} />
      <div className="n-aj-cols" role="radiogroup" aria-label="Color">
        {COLORES_GLOBO.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={c.id === g.color}
            aria-label={c.nombre}
            title={c.nombre}
            onClick={() => {
              const con = { ...globos, [lado]: conColor(g, c.id) };
              setGlobos(con);
              guardar(con);
            }}
          >
            <i style={c.hex ? { background: c.hex } : undefined} />
          </button>
        ))}
      </div>
      <label className="n-aj-int" htmlFor={id}>
        Intensidad
        <input
          type="range"
          id={id}
          className="n-rango"
          min={0}
          max={100}
          value={g.fuerza}
          style={{ "--pista": `linear-gradient(90deg, ${pista})` } as CSSProperties}
          onChange={(e) => setGlobos({ ...globos, [lado]: { ...g, fuerza: Number(e.target.value) } })}
          onPointerUp={() => guardar()}
          onKeyUp={() => guardar()}
          onBlur={() => guardar()}
        />
      </label>
    </>
  );
}

/** Apagado, o por cuánto tiempo. Al prenderlo empieza en una hora. */
function NoMolestar({ grupos, zona, hoy }: { grupos: GruposMundo; zona: string; hoy: string }) {
  const [cual, setCual] = useState<Calma | "">("");
  const hasta = enCalma(grupos.lado, new Date().getTime()) ? grupos.lado.calmaHasta : null;
  const poner = (c: Calma | "") => {
    setCual(c);
    grupos.calmar(c || null);
  };
  return (
    <>
      <div className="n-anima">
        <span>
          <span id="n-aj-calma">No molestar</span>
          {hasta ? <small>{dichoHasta(hasta, zona, hoy)}</small> : null}
        </span>
        <button type="button" className="n-sw" role="switch" aria-checked={hasta !== null} aria-labelledby="n-aj-calma" onClick={() => poner(hasta ? "" : "1h")} />
      </div>
      {hasta ? <Tramos nombre="Por cuánto tiempo" valor={cual} opciones={CALMAS} alElegir={poner} /> : null}
    </>
  );
}

export function AjusteAvisos({ estado, alternar, horario, ponerHorario, grupos, zona, hoy }: Partial<Notificaciones> & { grupos?: GruposMundo; zona: string; hoy: string }) {
  const [recordar, setRecordar] = useGuardado(CLAVES_NUEVO.preguntas);
  const nota = estado === "bloqueadas" ? "Bloqueadas en los ajustes" : estado === "instalar" ? "Agrega Mi día a tu pantalla de inicio" : "";
  return (
    <div className="pane n-aj-not">
      {estado ? <div className="n-anima">
        <span>
          <span id="n-aj-recibir">Recibir notificaciones</span>
          {nota ? <small>{nota}</small> : null}
        </span>
        {nota ? null : <button type="button" className="n-sw" role="switch" aria-checked={estado === "si"} aria-labelledby="n-aj-recibir" onClick={alternar} />}
      </div> : null}
      {estado === "si" && horario !== undefined && ponerHorario ? <Horario horario={horario} poner={ponerHorario} /> : null}
      {grupos?.hay ? <NoMolestar grupos={grupos} zona={zona} hoy={hoy} /> : null}
      <div className="n-anima">
        <span>
          <span id="n-aj-preguntas">Recordarme lo que me preguntan</span>
          <small>Un circulito en el chat hasta que contestes</small>
        </span>
        <button type="button" className="n-sw" role="switch" aria-checked={recordar !== "0"} aria-labelledby="n-aj-preguntas" onClick={() => setRecordar(recordar === "0" ? "1" : "0")} />
      </div>
    </div>
  );
}

/** Lo que se crea solo en Hoy: cada cuándo, cuándo toca y dejar de repetirlo. */
export function AjusteRepetidas({ repeticiones, hoy, alQuitar }: { repeticiones: readonly Repeticion[]; hoy: string; alQuitar: (id: string) => void }) {
  return (
    <div className="pane">
      {repeticiones.length ? (
        <ul className="arch-list" aria-label="Se repiten">
          {repeticiones.map((r) => {
            const proxima = proximaDespues(r, hoy);
            return (
              <li key={r.id}>
                <span className="arch-txt">
                  <b>{r.title}</b>
                  <small>
                    {textoRegla(r)}
                    {proxima ? ` · ${vencimiento(proxima, hoy).texto.toLowerCase()}` : ""}
                  </small>
                </span>
                <button type="button" className="icon-sm" aria-label={`Dejar de repetir ${r.title}`} title="Dejar de repetir" onClick={() => alQuitar(r.id)}>
                  <IconoBasurero />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="pf-note">Nada se repite todavía. En un pendiente, elige «Repetir».</p>
      )}
    </div>
  );
}

export function AjusteCalendario({ conexion, desconectar, guardarEn, colores, pintarCalendario }: CalendarioMundo) {
  const cuentas = conexion?.cuentas ?? [];
  return (
    <div className="pane n-aj-cal">
      {cuentas.length ? (
        <ul>
          {cuentas.map((c) => (
            <li key={c.id}>
              <span>
                <b>{c.correo}</b>
                {c.falla ? (
                  <small className="mal">Google ya no la deja ver. Vuelve a conectarla.</small>
                ) : cuentas.length === 1 || c.guarda ? (
                  <small>Aquí se guarda lo que apartas</small>
                ) : (
                  <button type="button" onClick={() => guardarEn(c.id)}>
                    Guardar aquí lo que aparto
                  </button>
                )}
              </span>
              <button type="button" className="n-aj-quita" aria-label={`Quitar ${c.correo}`} onClick={() => desconectar(c.id)}>
                Quitar
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p>Tus juntas salen en Mi día, y lo que apartas se guarda en tu calendario. Solo tú las ves.</p>
      )}
      {conexion?.calendarios.length ? (
        <section className="n-aj-tintes" aria-label="Color de cada calendario">
          {conexion.calendarios.map((c) => (
            <div key={c.id} role="radiogroup" aria-label={`Color de ${c.nombre}`}>
              <b>{c.nombre}</b>
              <span>
                {COLORES_CALENDARIO.map((x) => (
                  <button key={x.id} type="button" role="radio" aria-checked={colores[c.id] === x.id} aria-label={x.nombre} title={x.nombre} onClick={() => pintarCalendario(c.id, x.id)}>
                    <i style={{ background: x.hex }} />
                  </button>
                ))}
              </span>
            </div>
          ))}
        </section>
      ) : null}
      <a className="n-bt" href={CONECTAR_GOOGLE}>
        {cuentas.some((c) => c.falla) ? "Volver a conectar" : cuentas.length ? "Conectar otra cuenta" : "Conectar Google"}
      </a>
    </div>
  );
}
