"use client";

// Configuración (paquete 1, punto 12; prototipo, #profile). Escritorio: ventana de 900 × 640 con
// la barra de secciones a la izquierda. Teléfono: hoja inferior; primero la lista de secciones y,
// al tocar una, esa sección con una flecha para volver.
// Secciones: Perfil, Etiquetas, Mi día (tablero, lo que se repite, jornada), Archivo (la lista,
// su buscador y «Regresar al tablero»; decisión 167) y Atajos.

import { textoDeFondo } from "@/lib/tablero/bienvenida";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  ATAJOS,
  DIAS_ARCHIVO,
  ICONOS_ETIQUETA,
  LADO_FOTO,
  MAX_ESTADO,
  MAX_PUESTO,
  RACHA_ROJA,
  TEXTO_JORNADA,
  avancePerfil,
  buscar,
  subtituloPerfil,
  textoDiaPerfil,
  textoDiasArchivo,
  type Perfil,
} from "@/lib/tablero/configuracion";
import { MAX_ETIQUETA, PALETA_ETIQUETAS } from "@/lib/tablero/etiquetas";
import type { Etiqueta, Ficha } from "@/lib/tablero/tipos";
import { haceCuanto } from "@/lib/tiempo/tiempo";
import { IconoBasurero, IconoCamara, IconoLupa, IconoPalomita, IconoVolver } from "./iconos";
import { AjusteAvisos, AjusteCalendario, AjusteChat, AjustePerfil } from "../nuevo/Ajustes";
import { AjusteRobots, type DeRobots } from "../nuevo/Robots";
import type { CalendarioMundo } from "./useCalendario";
import type { Notificaciones } from "./useNotificaciones";
import { DibujoEtiqueta, MarcaEtiqueta, nombreIcono } from "./MarcaEtiqueta";
import { iniciales } from "./PanelEnviados";

export type SeccionConfig = "me" | "chat" | "notif" | "cal" | "robots" | "labels" | "day" | "archive" | "keys";

const SECCIONES: { id: SeccionConfig; nombre: string; dibujo: ReactNode }[] = [
  {
    id: "me",
    nombre: "Perfil",
    dibujo: (
      <>
        <circle cx="8" cy="5.6" r="2.6" />
        <path d="M2.8 13.4c.6-2.4 2.7-3.8 5.2-3.8s4.6 1.4 5.2 3.8" />
      </>
    ),
  },
  {
    id: "chat",
    nombre: "Chat",
    dibujo: <path d="M8 2.500c3.300 0 5.800 2.200 5.800 5s-2.500 5-5.800 5c-.8 0-1.500-.1-2.200-.3L2.900 13.300l.8-2.500C2.800 10 2.200 8.800 2.200 7.500c0-2.800 2.500-5 5.800-5z" />,
  },
  {
    id: "notif",
    nombre: "Notificaciones",
    dibujo: <path d="M4 11.200V7a4 4 0 0 1 8 0v4.200l1.200.1H2.800zM6.700 13.500c.7.600 1.900.600 2.600 0" />,
  },
  {
    id: "cal",
    nombre: "Calendario",
    dibujo: <path d="M2.600 6.400h10.800M4 3.500h8a1.400 1.400 0 0 1 1.400 1.400v7a1.400 1.400 0 0 1-1.400 1.400H4a1.400 1.400 0 0 1-1.400-1.400v-7A1.400 1.400 0 0 1 4 3.500zM5.500 2.200v2.400M10.500 2.200v2.400" />,
  },
  {
    id: "robots",
    nombre: "Robots",
    dibujo: <path d="M3.500 5.800h9v6.700h-9zM8 5.800V3.200M6.900 3.200h2.200M6 8.600v.8M10 8.600v.8M1.700 8.200v2M14.300 8.200v2" />,
  },
  {
    id: "labels",
    nombre: "Etiquetas",
    dibujo: (
      <>
        <path d="M2.4 8.3V3.4a1 1 0 0 1 1-1h4.9l5.5 5.5a1 1 0 0 1 0 1.4l-4.5 4.5a1 1 0 0 1-1.4 0z" />
        <circle cx="5.4" cy="5.4" r=".9" />
      </>
    ),
  },
  {
    id: "day",
    nombre: "Mi día",
    dibujo: (
      <>
        <circle cx="8" cy="8" r="2.8" />
        <path d="M8 1.8v1.4M8 12.8v1.4M1.8 8h1.4M12.8 8h1.4M3.6 3.6l1 1M11.4 11.4l1 1M12.4 3.6l-1 1M4.6 11.4l-1 1" />
      </>
    ),
  },
  {
    id: "archive",
    nombre: "Archivo",
    dibujo: (
      <>
        <path d="M2.4 3.4h11.200v2.800H2.400zM3.400 6.200v6.400h9.200V6.200" />
        <path d="M6.400 8.800h3.200" />
      </>
    ),
  },
  {
    id: "keys",
    nombre: "Atajos",
    dibujo: (
      <path d="M5.500 5.500h5v5h-5zM5.500 5.500V4a1.500 1.500 0 1 0-1.500 1.500zM10.500 5.500H12A1.500 1.500 0 1 0 10.500 4zM10.500 10.500V12a1.500 1.500 0 1 0 1.500-1.500zM5.500 10.500H4A1.500 1.500 0 1 0 5.500 12z" />
    ),
  },
];

/** La cara: la foto o, si no hay, las iniciales. */
export function Cara({ clase, foto, nombre }: { clase: string; foto: string | null; nombre: string }) {
  return (
    <span className={clase} style={foto ? { backgroundImage: `url(${foto})` } : undefined} aria-hidden="true">
      {foto ? null : iniciales(nombre)}
    </span>
  );
}

/** Recorta la imagen a un cuadro de 192 px y la regresa como JPEG (data URL). */
export function recortarFoto(archivo: File): Promise<string> {
  return new Promise((listo, falla) => {
    const lector = new FileReader();
    lector.onerror = () => falla(new Error("No se pudo leer la imagen"));
    lector.onload = () => {
      const imagen = new Image();
      imagen.onerror = () => falla(new Error("No se pudo leer la imagen"));
      imagen.onload = () => {
        const lienzo = document.createElement("canvas");
        const lado = Math.min(imagen.width, imagen.height);
        lienzo.width = lienzo.height = LADO_FOTO;
        const ctx = lienzo.getContext("2d");
        if (!ctx) return falla(new Error("No se pudo leer la imagen"));
        ctx.drawImage(imagen, (imagen.width - lado) / 2, (imagen.height - lado) / 2, lado, lado, 0, 0, LADO_FOTO, LADO_FOTO);
        listo(lienzo.toDataURL("image/jpeg", 0.82));
      };
      imagen.src = String(lector.result);
    };
    lector.readAsDataURL(archivo);
  });
}

interface Props {
  /** Con el diseño nuevo no hay día, columnas con fondo ni vista compacta: aquí tampoco. */
  nuevo?: boolean;
  tema?: "claro" | "oscuro";
  /** Sin ellas (o si este navegador no las ofrece), no hay sección. */
  notificaciones?: Notificaciones;
  /** Mis calendarios conectados. Si no se pueden conectar, no hay sección. */
  calendario?: CalendarioMundo;
  /** Mi id, para enseñar mi monito; sin él no se ofrece. */
  conMonito?: string;
  /** Mis robots; solo para quien puede crearlos. */
  robots?: DeRobots;
  /** Sección con la que se abre; sin valor: Perfil en escritorio, la lista en el teléfono. */
  seccionInicial?: SeccionConfig;
  nombre: string;
  perfil: Perfil;
  alPerfil: (cambios: Partial<Perfil>) => void;
  /** El plan de hoy (planeadas y hechas) o nulo si no he empezado el día. */
  planHoy: { planeadas: number; hechas: number } | null;
  racha: number;
  etiquetas: Etiqueta[];
  /** Regresa falso si no se pudo (nombre vacío o repetido): el campo vuelve a como estaba. */
  alEditarEtiqueta: (etiqueta: Etiqueta) => boolean;
  alEliminarEtiqueta: (id: string) => void;
  /** Crea «Etiqueta N» y regresa su id, para abrirla y dejar el cursor en su nombre. */
  alNuevaEtiqueta: () => string | null;
  /** Qué tanto se nota la columna detrás de las fichas, de 0 a 100 (paquete 2, punto 4). Se guarda en este equipo. */
  fondo: number;
  alFondo: (valor: number) => void;
  /** Lo archivado, para la sección Archivo. */
  archivadas: readonly Ficha[];
  /** «Regresar al tablero»: la ficha vuelve a Hecho. */
  alRegresar: (ficha: Ficha) => void;
  hoy: string;
  repetidas: number;
  alVerRepetidas: () => void;
  alError: (texto: string) => void;
  alCerrar: () => void;
  /** El aviso inferior: un diálogo deja inerte la página, así que se pinta aquí dentro. */
  aviso?: ReactNode;
}

export function Configuracion({
  nuevo = false,
  tema = "claro",
  notificaciones,
  calendario,
  conMonito,
  robots,
  seccionInicial,
  nombre,
  perfil,
  alPerfil,
  planHoy,
  racha,
  etiquetas,
  alEditarEtiqueta,
  alEliminarEtiqueta,
  alNuevaEtiqueta,
  fondo,
  alFondo,
  archivadas,
  alRegresar,
  hoy,
  repetidas,
  alVerRepetidas,
  alError,
  alCerrar,
  aviso,
}: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const archivo = useRef<HTMLInputElement>(null);
  const cuerpo = useRef<HTMLDivElement>(null);
  const [seccion, setSeccion] = useState<SeccionConfig>(seccionInicial ?? "me");
  // En el teléfono se entra por la lista de secciones, salvo que se pida una.
  const [dentro, setDentro] = useState(seccionInicial !== undefined);
  const [textoArchivo, setTextoArchivo] = useState("");
  const enArchivo = buscar(textoArchivo, { fichas: [], enviados: [], archivo: archivadas, etiqueta: (id) => etiquetas.find((t) => t.id === id)?.name ?? "", persona: () => "" }, "archivo");
  const [abierta, setAbierta] = useState("");
  const enfocar = useRef("");

  useEffect(() => {
    const d = dialogo.current;
    if (!d || d.open) return;
    d.showModal();
    d.focus();
  }, []);

  // El color y el icono de una etiqueta se recogen al picar fuera.
  useEffect(() => {
    const d = dialogo.current;
    if (!abierta || !d) return;
    const alPicar = (e: PointerEvent) => {
      const en = e.target instanceof Element ? e.target : null;
      if (en?.closest(".pf-pick, .pf-mark")) return;
      setAbierta("");
    };
    d.addEventListener("pointerdown", alPicar);
    return () => d.removeEventListener("pointerdown", alPicar);
  }, [abierta]);

  // El cursor en el nombre de la etiqueta recién creada.
  useEffect(() => {
    if (!enfocar.current) return;
    const campo = dialogo.current?.querySelector<HTMLInputElement>(`.pf-lab[data-id="${enfocar.current}"] input`);
    enfocar.current = "";
    campo?.focus();
    campo?.select();
  });

  const ir = (id: SeccionConfig) => {
    setSeccion(id);
    setDentro(true);
    if (cuerpo.current) cuerpo.current.scrollTop = 0;
  };
  const nombreDe = (s: (typeof SECCIONES)[number]) => (nuevo && s.id === "day" ? "Se repiten" : s.nombre);
  const secciones = SECCIONES.filter((s) => (s.id === "chat" ? nuevo : s.id === "notif" ? nuevo && Boolean(notificaciones?.estado) : s.id === "cal" ? nuevo && Boolean(calendario?.conexion?.ofrece) : s.id === "robots" ? nuevo && robots !== undefined : true));
  const actual = SECCIONES.find((s) => s.id === seccion);
  const titulo = actual ? nombreDe(actual) : "Configuración";

  const foto = (
    <>
      <button
        type="button"
        className={`pf-av${!nuevo && racha >= RACHA_ROJA ? " hot" : ""}`}
        aria-label="Cambiar foto"
        style={{ "--p": nuevo ? 0 : avancePerfil(planHoy) } as CSSProperties}
        onClick={() => archivo.current?.click()}
      >
        <Cara clase="pf-face" foto={perfil.photo} nombre={nombre} />
        <span className="pf-cam" aria-hidden="true">
          <IconoCamara />
        </span>
      </button>
      <input
        ref={archivo}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          recortarFoto(f)
            .then((photo) => alPerfil({ photo }))
            .catch(() => alError("No se pudo leer esa imagen."));
        }}
      />
    </>
  );

  return (
    <dialog
      ref={dialogo}
      className="hoja settings"
      aria-labelledby="setTitle"
      tabIndex={-1}
      onClose={alCerrar}
      onClick={(e) => {
        if (e.target === dialogo.current) dialogo.current.close();
      }}
    >
      <div className={`set${dentro ? " in-pane" : ""}`}>
        <aside className="set-side">
          <div className="set-me">
            <Cara clase="set-face" foto={perfil.photo} nombre={nombre} />
            <span className="me-txt">
              <b>{nombre}</b>
              <small>{subtituloPerfil(perfil, false)}</small>
            </span>
          </div>
          <nav className="set-nav" aria-label="Secciones de configuración">
            {secciones.map((s) => (
              <button key={s.id} type="button" aria-current={s.id === seccion ? "page" : undefined} onClick={() => ir(s.id)}>
                <span className="set-ic">
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                    {s.dibujo}
                  </svg>
                </span>
                <span>{nombreDe(s)}</span>
              </button>
            ))}
          </nav>
        </aside>
        <section className="set-main">
          <header className="set-head">
            <button type="button" className="set-back" aria-label="Volver a las secciones" onClick={() => setDentro(false)}>
              <IconoVolver />
            </button>
            <h2 id="setTitle">{titulo}</h2>
            <button className="text-btn ok-btn" type="button" aria-label="Listo" title="Listo" onClick={() => dialogo.current?.close()}>
              <IconoPalomita />
            </button>
          </header>
          <div className="set-body" ref={cuerpo}>
            {seccion === "chat" ? <AjusteChat perfil={perfil} alPerfil={alPerfil} tema={tema} /> : null}
            {seccion === "notif" && notificaciones ? <AjusteAvisos {...notificaciones} /> : null}
            {seccion === "cal" && calendario ? <AjusteCalendario {...calendario} /> : null}
            {seccion === "robots" && robots ? <AjusteRobots {...robots} /> : null}
            {seccion === "me" && nuevo ? <AjustePerfil nombre={nombre} perfil={perfil} alPerfil={alPerfil} hoy={hoy} foto={foto} conMonito={conMonito} /> : null}
            {seccion === "me" && !nuevo ? (
              <div className="pane">
                <div className="pf-hero">
                  {foto}
                  <div className="pf-id">
                    <h3>{nombre}</h3>
                    <input
                      type="text"
                      defaultValue={perfil.role}
                      placeholder="Tu puesto"
                      maxLength={MAX_PUESTO}
                      aria-label="Puesto"
                      autoComplete="off"
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v !== perfil.role) alPerfil({ role: v });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.currentTarget.blur();
                      }}
                    />
                    <input
                      type="text"
                      defaultValue={perfil.status}
                      placeholder="¿En qué andas hoy?"
                      maxLength={MAX_ESTADO}
                      aria-label="Estado"
                      autoComplete="off"
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v !== perfil.status) alPerfil({ status: v });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.currentTarget.blur();
                      }}
                    />
                  </div>
                </div>
                {nuevo ? null : <p className="pf-day">{textoDiaPerfil(planHoy, racha)}</p>}
              </div>
            ) : null}

            {seccion === "labels" ? (
              <div className="pane">
                <p className="pf-note">Son tuyas. Quien recibe una ficha usa las suyas.</p>
                <div className="pf-labels">
                  {etiquetas.map((l) => (
                    <div key={l.id} style={{ display: "contents" }}>
                      <div className="pf-lab" data-id={l.id}>
                        <button
                          type="button"
                          className="pf-mark"
                          aria-expanded={abierta === l.id}
                          aria-label={`Color e icono de ${l.name}`}
                          onClick={() => setAbierta(abierta === l.id ? "" : l.id)}
                        >
                          <MarcaEtiqueta color={l.color} icono={l.icon} />
                        </button>
                        <input
                          key={l.name}
                          type="text"
                          defaultValue={l.name}
                          maxLength={MAX_ETIQUETA}
                          aria-label="Nombre de la etiqueta"
                          autoComplete="off"
                          onBlur={(e) => {
                            const v = e.target.value.replace(/\s+/g, " ").trim();
                            if (v === l.name) return;
                            if (!v || !alEditarEtiqueta({ ...l, name: v })) e.target.value = l.name;
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              e.currentTarget.blur();
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="icon-sm s-trash"
                          aria-label={`Eliminar la etiqueta ${l.name}`}
                          title="Eliminar"
                          onClick={() => alEliminarEtiqueta(l.id)}
                        >
                          <IconoBasurero />
                        </button>
                      </div>
                      {abierta === l.id ? (
                        <div className="pf-pick">
                          <div className="pf-row" role="radiogroup" aria-label="Color">
                            {PALETA_ETIQUETAS.map((c) => (
                              <button
                                key={c}
                                type="button"
                                className="tag-col"
                                role="radio"
                                aria-checked={c === l.color}
                                aria-label={`Color ${PALETA_ETIQUETAS.indexOf(c) + 1}`}
                                style={{ "--tag": c } as CSSProperties}
                                onClick={() => alEditarEtiqueta({ ...l, color: c })}
                              />
                            ))}
                          </div>
                          <div className="pf-row" role="radiogroup" aria-label="Icono">
                            {ICONOS_ETIQUETA.map((k) => (
                              <button
                                key={k || "punto"}
                                type="button"
                                className="pf-ic"
                                role="radio"
                                aria-checked={(l.icon ?? "") === k}
                                aria-label={k ? `Icono ${nombreIcono(k)}` : "Sin icono, solo color"}
                                style={{ color: l.color }}
                                onClick={() => alEditarEtiqueta({ ...l, icon: k })}
                              >
                                {k ? <DibujoEtiqueta icono={k} /> : <i style={{ background: l.color }} />}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ))}
                  <button
                    type="button"
                    className="more-btn"
                    onClick={() => {
                      const id = alNuevaEtiqueta();
                      if (!id) return;
                      setAbierta(id);
                      enfocar.current = id;
                    }}
                  >
                    Nueva etiqueta
                  </button>
                </div>
              </div>
            ) : null}

            {seccion === "day" ? (
              <div className="pane">
                {nuevo ? null : (
                  <>
                <h4 className="pf-h">Tablero</h4>
                <p className="pf-note">Qué tanto se nota la columna detrás de las fichas.</p>
                <label className="pf-range" htmlFor="skinFill">
                  <span>Sin fondo</span>
                  <input
                    type="range"
                    id="skinFill"
                    min={0}
                    max={100}
                    step={5}
                    value={fondo}
                    aria-label="Qué tanto se nota la columna detrás de las fichas"
                    aria-valuetext={textoDeFondo(fondo)}
                    onChange={(e) => alFondo(Number(e.target.value))}
                  />
                  <output htmlFor="skinFill">{textoDeFondo(fondo)}</output>
                </label>
                <h4 className="pf-h">Se repiten</h4>
                  </>
                )}
                <p className="pf-note">Las tareas que se crean solas en tu Hoy cuando les toca.</p>
                <button className="more-btn" type="button" disabled={!repetidas} onClick={alVerRepetidas}>
                  {repetidas ? `Ver las tareas que se repiten (${repetidas})` : "Todavía no se repite ninguna"}
                </button>
                {nuevo ? null : (
                  <>
                    <h4 className="pf-h">Jornada</h4>
                    <p className="pf-note">{TEXTO_JORNADA}</p>
                  </>
                )}
              </div>
            ) : null}

            {seccion === "archive" ? (
              <div className="pane">
                {archivadas.length ? (
                  <label className="f-search glass arch-search">
                    <IconoLupa />
                    <input
                      type="search"
                      value={textoArchivo}
                      placeholder="Buscar en el archivo"
                      aria-label="Buscar en el archivo"
                      autoComplete="off"
                      onChange={(e) => setTextoArchivo(e.target.value)}
                    />
                  </label>
                ) : null}
                {enArchivo.length ? (
                  <ul className="arch-list" aria-label="Archivo">
                    {enArchivo.map((r) =>
                      r.tipo === "archivo" ? (
                        <li key={r.ficha.id}>
                          <span className="arch-txt">
                            <b>{r.ficha.title}</b>
                            <small>{r.ficha.doneOn ? `Hecho ${haceCuanto(r.ficha.doneOn, hoy)}` : "Hecho"}</small>
                          </span>
                          <button className="link-sm" type="button" aria-label={`Regresar al tablero: ${r.ficha.title}`} onClick={() => alRegresar(r.ficha)}>
                            Regresar al tablero
                          </button>
                        </li>
                      ) : null,
                    )}
                  </ul>
                ) : (
                  <p className="pf-note">{textoArchivo.trim() ? `Nada con «${textoArchivo.trim()}».` : "El archivo está vacío."}</p>
                )}
                <h4 className="pf-h">Cuándo se archiva</h4>
                <p className="pf-note">Lo hecho se guarda solo en el archivo después de:</p>
                <div className="pf-seg" role="radiogroup" aria-label="Archivar lo hecho después de">
                  {DIAS_ARCHIVO.map((d) => (
                    <button key={d} type="button" role="radio" aria-checked={perfil.archiveDays === d} onClick={() => alPerfil({ archiveDays: d })}>
                      {textoDiasArchivo(d)}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {seccion === "keys" ? (
              <div className="pane">
                <dl className="keys">
                  {ATAJOS.filter(([tecla]) => !nuevo || tecla !== "E").map(([tecla, que]) => (
                    <div key={tecla}>
                      <dt>
                        <kbd>{tecla}</kbd>
                      </dt>
                      <dd>{que}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
          </div>
        </section>
      </div>
      {aviso}
    </dialog>
  );
}
