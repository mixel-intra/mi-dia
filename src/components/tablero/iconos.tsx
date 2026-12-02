// Iconos SVG de línea del prototipo (prototype/src/body.html, ICON). Heredan el color del texto.

export function IconoPalomita() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2.5 6.4l2.3 2.3 4.7-5.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconoCalendario() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <rect x="1.2" y="2.2" width="9.6" height="8.6" rx="2" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M1.5 5h9M4 1v2M8 1v2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function IconoBandera() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2.5 11V1.5M2.5 2h6.3l-1.4 2.4L8.8 6.8H2.5" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconoMas({ tam = 13, grosor = 1.8 }: { tam?: number; grosor?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 14 14" aria-hidden="true">
      <path d="M7 1.5v11M1.5 7h11" stroke="currentColor" strokeWidth={grosor} strokeLinecap="round" />
    </svg>
  );
}
