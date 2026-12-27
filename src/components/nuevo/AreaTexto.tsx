"use client";

import { useLayoutEffect, useRef, type Ref, type TextareaHTMLAttributes } from "react";

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string; ref?: Ref<HTMLTextAreaElement> };

/** Un campo que crece con lo escrito. Chrome lo hace con CSS (`field-sizing`); Safari no siempre. */
export function AreaTexto({ value, ref, ...resto }: Props) {
  const caja = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    const el = caja.current;
    if (!el || CSS.supports("field-sizing", "content")) return;
    const medir = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    };
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, [value]);
  return (
    <textarea
      {...resto}
      value={value}
      ref={(el) => {
        caja.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
      }}
    />
  );
}
