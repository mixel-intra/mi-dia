"use client";

// Notificaciones del sistema en este equipo (docs/02, sección 42): pedir permiso, registrar el
// equipo y abrir lo que se tocó. Quien las recibe con la ventana cerrada es public/sw.js.

import { useCallback, useEffect, useRef, useState } from "react";
import { leerDestino, type Destino, type EquipoQueRecibe } from "@/lib/notificaciones/notificacion";
import type { Horario } from "@/lib/notificaciones/horario";
import { guardar, leerGuardado } from "./useGuardado";

const CLAVE = "mi-dia:notificaciones";

/** `null`: aquí no se puede, no se enseña nada. `instalar`: en iPhone, primero va a la pantalla de inicio. */
export type EstadoNotificaciones = "si" | "no" | "bloqueadas" | "instalar" | null;

const sePuede = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const esApple = () => /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

const bytes = (b64: string) => Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function registrar(llave: string): Promise<EquipoQueRecibe> {
  await navigator.serviceWorker.register("/sw.js");
  const { pushManager } = await navigator.serviceWorker.ready;
  const esperada = bytes(llave);
  let s = await pushManager.getSubscription();
  const suya = s?.options.applicationServerKey ? new Uint8Array(s.options.applicationServerKey) : null;
  if (s && suya && suya.join() !== esperada.join()) {
    await s.unsubscribe();
    s = null;
  }
  s ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: esperada });
  const { endpoint = "", keys } = s.toJSON();
  return { endpoint, p256dh: keys?.p256dh ?? "", auth: keys?.auth ?? "" };
}

interface Opciones {
  /** Sin llave (falta en el servidor), no hay notificaciones. */
  llave: string | null;
  recibir: (e: EquipoQueRecibe) => Promise<void>;
  olvidar: (endpoint: string) => Promise<void>;
  /** ¿Ya tengo eso enfrente? */
  viendo: (d: Destino) => boolean;
  abrir: (d: Destino) => void;
  alFallar: () => void;
  leerHorario: () => Promise<Horario | null>;
  guardarHorario: (h: Horario | null) => Promise<void>;
}

export interface Notificaciones {
  estado: EstadoNotificaciones;
  alternar: () => void;
  /** `null`: a cualquier hora. `undefined`: todavía no se sabe. */
  horario: Horario | null | undefined;
  ponerHorario: (h: Horario | null) => void;
}

export function useNotificaciones(opciones: Opciones): Notificaciones {
  const { llave } = opciones;
  const [estado, setEstado] = useState<EstadoNotificaciones>(null);
  const ocupado = useRef(false);
  const o = useRef(opciones);
  useEffect(() => {
    o.current = opciones;
  });

  // Al abrir: si ya las había prendido aquí, se renuevan solas.
  useEffect(() => {
    if (!llave) return;
    let vigente = true;
    void (async () => {
      let e: EstadoNotificaciones = null;
      if (!sePuede()) e = esApple() && !window.matchMedia("(display-mode: standalone)").matches ? "instalar" : null;
      else if (Notification.permission === "denied") e = "bloqueadas";
      else if (Notification.permission === "granted" && leerGuardado(CLAVE) === "1") {
        e = "si";
        await registrar(llave).then((x) => o.current.recibir(x)).catch(() => {
          e = "no";
        });
      } else e = "no";
      if (vigente) setEstado(e);
    })();
    return () => {
      vigente = false;
    };
  }, [llave]);

  // Lo que pregunta y pide sw.js, y la dirección con la que abre si no había ventana.
  useEffect(() => {
    const direccion = new URL(window.location.href);
    const pedido = leerDestino(direccion.searchParams.get("abrir"));
    const t = window.setTimeout(() => {
      if (!direccion.searchParams.has("abrir")) return;
      direccion.searchParams.delete("abrir");
      window.history.replaceState(null, "", direccion);
      if (pedido) o.current.abrir(pedido);
    }, 0);
    if (!("serviceWorker" in navigator)) return () => clearTimeout(t);
    const alLlegar = (e: MessageEvent) => {
      const d = leerDestino(e.data?.abrir);
      if (e.data?.midia === "viendo") e.ports[0]?.postMessage(d !== null && o.current.viendo(d));
      else if (e.data?.midia === "abrir" && d) o.current.abrir(d);
    };
    navigator.serviceWorker.addEventListener("message", alLlegar);
    navigator.serviceWorker.startMessages();
    return () => {
      clearTimeout(t);
      navigator.serviceWorker.removeEventListener("message", alLlegar);
    };
  }, []);

  const alternar = useCallback(() => {
    if (!llave || ocupado.current || (estado !== "si" && estado !== "no")) return;
    ocupado.current = true;
    void (async () => {
      try {
        if (estado === "si") {
          setEstado("no");
          guardar(CLAVE, "0");
          const s = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
          if (s) {
            await s.unsubscribe();
            await o.current.olvidar(s.endpoint);
          }
          return;
        }
        // Lo primero tras el clic: Safari no deja preguntar después.
        const permiso = await Notification.requestPermission();
        if (permiso !== "granted") return setEstado(permiso === "denied" ? "bloqueadas" : "no");
        setEstado("si");
        await o.current.recibir(await registrar(llave));
        guardar(CLAVE, "1");
      } catch {
        if (estado === "no") setEstado("no");
        o.current.alFallar();
      } finally {
        ocupado.current = false;
      }
    })();
  }, [llave, estado]);

  // El horario es de la persona: se lee al estar prendidas aquí.
  const [horario, setHorario] = useState<Horario | null | undefined>(undefined);
  const prendidas = estado === "si";
  useEffect(() => {
    if (!prendidas) return;
    let vigente = true;
    o.current.leerHorario().then((h) => vigente && setHorario(h)).catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [prendidas]);
  // Los toques seguidos se juntan: se guarda cómo quedó.
  const porGuardar = useRef<{ t: number; antes: Horario | null } | null>(null);
  const ponerHorario = useCallback(
    (h: Horario | null) => {
      if (horario === undefined) return;
      const antes = porGuardar.current ? porGuardar.current.antes : horario;
      if (porGuardar.current) clearTimeout(porGuardar.current.t);
      setHorario(h);
      const t = window.setTimeout(() => {
        porGuardar.current = null;
        o.current.guardarHorario(h).catch(() => {
          setHorario(antes);
          o.current.alFallar();
        });
      }, 400);
      porGuardar.current = { t, antes };
    },
    [horario],
  );

  return { estado, alternar, horario, ponerHorario };
}

/** Lo que ya abrí no se queda en el centro de notificaciones. */
export function recogerNotificaciones(marca: string): void {
  if (!("serviceWorker" in navigator)) return;
  void navigator.serviceWorker
    .getRegistration()
    .then((r) => r?.getNotifications({ tag: marca }))
    .then((l) => l?.forEach((n) => n.close()))
    .catch(() => undefined);
}
