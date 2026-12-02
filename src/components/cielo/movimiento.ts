/** `prefers-reduced-motion: reduce`: sin animaciones, sin transiciones y sin confeti (07). */
export function sinMovimiento(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
