"use client";

// Etiquetar a alguien del grupo con «@» (docs/02, sección 57).

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { llano } from "@/lib/tablero/chats";
import { arrobas, partirArrobas } from "@/lib/tablero/grupos";
import { ConLigas } from "./Adjuntos";
import { Cara } from "./iconos";
import { useMundo } from "./mundo";

/** El texto de un mensaje, con las etiquetas resaltadas si es de un grupo. */
export function Dicho({ texto, otro }: { texto: string; otro: string }) {
  const { grupos, nombre, yo } = useMundo();
  const g = texto.includes("@") ? grupos.grupo(otro) : null;
  if (!g) return <ConLigas texto={texto} />;
  return partirArrobas(texto, arrobas(g.miembros, nombre)).map((p, i) =>
    p.id ? (
      <b key={i} className={`n-arroba${p.id === yo ? " mia" : ""}`}>
        {p.texto}
      </b>
    ) : (
      <ConLigas key={i} texto={p.texto} />
    ),
  );
}

/** Lo que se escribe después de «@» busca a la gente del grupo. */
export function useArrobas(de: readonly string[] | undefined, texto: string, poner: (t: string) => void, campo: RefObject<HTMLTextAreaElement | null>) {
  const { nombre } = useMundo();
  const [cursor, setCursor] = useState(0);
  const [cual, setCual] = useState(0);
  const [cerrada, setCerrada] = useState("");
  const antes = texto.slice(0, cursor);
  const busca = de ? /(?:^|\s)@([\p{L}]*)$/u.exec(antes) : null;
  const lista = busca && cerrada !== antes ? arrobas(de!, nombre).filter((x) => llano(nombre(x.id)).split(" ").some((p) => p.startsWith(llano(busca[1])))) : [];
  const i = Math.min(cual, lista.length - 1);
  // Antes de la siguiente tecla, para que lo que se siga escribiendo caiga después del nombre.
  const ponerEn = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (ponerEn.current === null) return;
    campo.current?.focus({ preventScroll: true });
    campo.current?.setSelectionRange(ponerEn.current, ponerEn.current);
    ponerEn.current = null;
  }, [texto, campo]);
  const elegir = (dice: string) => {
    const inicio = `${antes.slice(0, antes.length - busca![1].length - 1)}${dice} `;
    poner(inicio + texto.slice(cursor).trimStart());
    setCursor(inicio.length);
    setCual(0);
    ponerEn.current = inicio.length;
  };
  return {
    mover: (e: { currentTarget: { selectionStart: number | null } }) => setCursor(e.currentTarget.selectionStart ?? 0),
    tecla: (e: KeyboardEvent) => {
      if (!lista.length || e.nativeEvent.isComposing) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") setCual((i + (e.key === "ArrowDown" ? 1 : -1) + lista.length) % lista.length);
      else if (e.key === "Enter" || e.key === "Tab") elegir(lista[i].dice);
      else if (e.key === "Escape") setCerrada(antes);
      else return;
      e.preventDefault();
      e.stopPropagation();
    },
    lista: lista.length ? (
      <div className="n-pop n-arrobas" role="listbox" aria-label="Etiquetar a">
        {lista.map((x, n) => (
          <button type="button" key={x.id} role="option" aria-selected={n === i} onPointerDown={(e) => e.preventDefault()} onClick={() => elegir(x.dice)}>
            <Cara nombre={nombre(x.id)} chica />
            <span>{nombre(x.id)}</span>
          </button>
        ))}
      </div>
    ) : null,
  };
}
