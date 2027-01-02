"use client";

// Dictar con el micrófono (docs/02, sección 65). Lo entiende el propio navegador; donde no sabe, no se ofrece.

import { useCallback, useEffect, useRef, useState } from "react";
import { conDictado, errorDeDictado, juntarDictado } from "@/lib/tablero/dictado";
import { useEnNavegador } from "../tablero/useGuardado";

interface Oido {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
}
type ConOido = { SpeechRecognition?: new () => Oido; webkitSpeechRecognition?: new () => Oido };
const elOido = () => (window as unknown as ConOido).SpeechRecognition ?? (window as unknown as ConOido).webkitSpeechRecognition;

/** `alternar` empieza después de lo escrito o lo detiene; `parar` deja el texto como está. */
export function useDictado(alTexto: (texto: string) => void, alError: (texto: string) => void) {
  const puede = useEnNavegador() && elOido() !== undefined;
  const [oye, setOye] = useState(false);
  const vivo = useRef<Oido | null>(null);
  const refs = useRef({ alTexto, alError });
  useEffect(() => {
    refs.current = { alTexto, alError };
  });
  const parar = useCallback(() => {
    const o = vivo.current;
    vivo.current = null;
    setOye(false);
    if (!o) return;
    // Lo que llegue después ya no cuenta: el texto pudo cambiar o haberse mandado.
    o.onresult = o.onerror = o.onend = null;
    o.abort();
  }, []);
  const alternar = (antes: string) => {
    if (vivo.current) return parar();
    const Oidor = elOido();
    if (!Oidor) return;
    const o = new Oidor();
    o.lang = "es-MX";
    o.continuous = true;
    o.interimResults = true;
    o.onresult = (e) => refs.current.alTexto(conDictado(antes, juntarDictado(Array.from(e.results, (r) => r[0].transcript))));
    o.onerror = (e) => {
      const dice = errorDeDictado(e.error);
      if (dice) refs.current.alError(dice);
    };
    o.onend = parar;
    vivo.current = o;
    setOye(true);
    try {
      o.start();
    } catch {
      parar();
      refs.current.alError(errorDeDictado("")!);
    }
  };
  useEffect(() => parar, [parar]);
  return { puede, oye, alternar, parar };
}
