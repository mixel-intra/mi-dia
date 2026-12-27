"use client";

// Notas de voz en la conversación (docs/02, sección 25; decisión 178): grabar con el
// micrófono del equipo (hasta 2 minutos) y oír las que llegan. El audio se pide hasta que
// alguien le da reproducir.

import { useCallback, useEffect, useRef, useState } from "react";
import { duracionDeVoz, errorDeVoz, MAX_SEGUNDOS_DE_VOZ, segundosDeVoz, tipoDeVoz, type NotaDeVoz } from "@/lib/tablero/delegar";
import { IconoPausa, IconoReproducir } from "./iconos";

// En el orden en que se prefieren: opus pesa poco; Safari solo graba mp4.
const TIPOS = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

/** ¿Este navegador puede grabar? Solo se sabe en el navegador, ya montado. */
export function usePuedeGrabar(): boolean {
  const [puede, setPuede] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- solo se sabe en el navegador
    setPuede(typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia && TIPOS.some((t) => MediaRecorder.isTypeSupported(t)));
  }, []);
  return puede;
}

function aBase64(blob: Blob): Promise<string> {
  return new Promise((listo, falla) => {
    const lector = new FileReader();
    lector.onload = () => listo(String(lector.result).split(",")[1] ?? "");
    lector.onerror = () => falla(lector.error);
    lector.readAsDataURL(blob);
  });
}

export interface Grabadora {
  /** Milisegundos grabados; nulo si no se está grabando. */
  ms: number | null;
  empezar: () => Promise<void>;
  /** Detiene y manda. */
  mandar: () => void;
  /** Detiene y tira lo grabado. */
  cancelar: () => void;
}

/** Graba del micrófono. Al llegar a 2 minutos se detiene sola y manda lo que hay. */
export function useGrabadora(alTerminar: (nota: NotaDeVoz, blob: Blob) => void, alError: (texto: string) => void): Grabadora {
  const [ms, setMs] = useState<number | null>(null);
  const grabacion = useRef<{ rec: MediaRecorder; flujo: MediaStream; inicio: number; reloj: number; mandar: boolean } | null>(null);
  const refs = useRef({ alTerminar, alError });
  useEffect(() => {
    refs.current = { alTerminar, alError };
  });

  const detener = useCallback((mandar: boolean) => {
    const g = grabacion.current;
    if (!g) return;
    g.mandar = mandar;
    window.clearInterval(g.reloj);
    if (g.rec.state !== "inactive") g.rec.stop();
    else g.flujo.getTracks().forEach((t) => t.stop());
    setMs(null);
  }, []);

  const empezar = useCallback(async () => {
    if (grabacion.current) return;
    let flujo: MediaStream;
    try {
      flujo = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      refs.current.alError("No hay permiso para usar el micrófono. Actívalo en tu navegador.");
      return;
    }
    const tipo = TIPOS.find((t) => MediaRecorder.isTypeSupported(t));
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(flujo, { mimeType: tipo, audioBitsPerSecond: 32_000 });
    } catch {
      flujo.getTracks().forEach((t) => t.stop());
      refs.current.alError("Este navegador no graba un audio que se pueda mandar.");
      return;
    }
    const partes: Blob[] = [];
    const inicio = performance.now();
    rec.ondataavailable = (e) => {
      if (e.data.size) partes.push(e.data);
    };
    rec.onstop = () => {
      const g = grabacion.current;
      grabacion.current = null;
      flujo.getTracks().forEach((t) => t.stop());
      if (!g?.mandar) return;
      const duro = performance.now() - inicio;
      const mime = rec.mimeType || tipo || "";
      const blob = new Blob(partes, { type: mime });
      const error = errorDeVoz({ bytes: blob.size, ms: duro, mime });
      if (error) {
        refs.current.alError(error);
        return;
      }
      void aBase64(blob).then(
        (audio) => refs.current.alTerminar({ audio, mime: tipoDeVoz(mime)!, segundos: segundosDeVoz(duro) }, blob),
        () => refs.current.alError("No se pudo preparar la nota de voz."),
      );
    };
    const reloj = window.setInterval(() => {
      const va = performance.now() - inicio;
      setMs(va);
      if (va >= MAX_SEGUNDOS_DE_VOZ * 1000) detener(true);
    }, 200);
    grabacion.current = { rec, flujo, inicio, reloj, mandar: false };
    rec.start();
    setMs(0);
  }, [detener]);

  // Si se cierra a media grabación, el micrófono se suelta.
  useEffect(() => () => detener(false), [detener]);

  return { ms, empezar, mandar: () => detener(true), cancelar: () => detener(false) };
}

interface PropsDeVoz {
  segundos: number;
  /** Trae el audio (una dirección que el navegador puede tocar). */
  cargar: () => Promise<string>;
  alError: (texto: string) => void;
}

/** Tocar una nota: el audio se pide hasta el primer toque. `avance` va de 0 a 1. */
export function useReproductor({ segundos, cargar, alError }: PropsDeVoz) {
  const [estado, setEstado] = useState<"quieta" | "cargando" | "sonando">("quieta");
  const [va, setVa] = useState(0);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(
    () => () => {
      audio.current?.pause();
      audio.current = null;
    },
    [],
  );

  const tocar = async () => {
    const a = audio.current;
    if (estado === "sonando") {
      a?.pause();
      setEstado("quieta");
      return;
    }
    if (estado === "cargando") return;
    try {
      let el = a;
      if (!el) {
        setEstado("cargando");
        // El elemento se crea con el toque para que el teléfono lo deje sonar después.
        el = new Audio();
        el.preload = "auto";
        audio.current = el;
        el.ontimeupdate = () => setVa(el!.currentTime);
        el.onended = () => {
          setEstado("quieta");
          setVa(0);
        };
        el.src = await cargar();
      }
      await el.play();
      setEstado("sonando");
    } catch (e) {
      setEstado("quieta");
      // El teléfono a veces pide un segundo toque cuando el audio tardó en llegar: no es un error.
      if (e instanceof DOMException && e.name === "NotAllowedError" && audio.current?.src) return;
      audio.current = null;
      alError("No se pudo abrir la nota de voz. Revisa tu conexión.");
    }
  };

  return { estado, avance: Math.min(1, va / Math.max(1, segundos)), dice: duracionDeVoz(estado === "quieta" && va === 0 ? segundos : va), tocar };
}

/** Una nota en la conversación: reproducir o pausar, por dónde va y cuánto dura. */
export function ReproductorDeVoz(p: PropsDeVoz) {
  const { estado, avance, dice, tocar } = useReproductor(p);
  return (
    <span className="voz">
      <button
        type="button"
        className="voz-btn"
        aria-label={estado === "sonando" ? "Pausar la nota de voz" : "Reproducir la nota de voz"}
        aria-busy={estado === "cargando"}
        onClick={() => void tocar()}
      >
        {estado === "sonando" ? <IconoPausa /> : <IconoReproducir />}
      </button>
      <span className="voz-bar" aria-hidden="true">
        <i style={{ width: `${avance * 100}%` }} />
      </span>
      <span className="voz-t">{dice}</span>
    </span>
  );
}
