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

/** Se repite (paquete 1, punto 6; design/icons/repetir.svg). */
export function IconoRepetir() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path
        d="M2 5.2A4 4 0 0 1 9.2 3.4L10.4 4.6M10.4 2v2.6H7.8M10 6.8A4 4 0 0 1 2.8 8.6L1.6 7.4M1.6 10V7.4h2.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Basurero (design/icons/basurero.svg): eliminar una enviada. */
export function IconoBasurero() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M2.8 4.3h10.4M6.3 4.3V2.9c0-.4.3-.7.7-.7h2c.4 0 .7.3.7.7v1.4M4.2 4.3l.6 8.3c0 .7.6 1.2 1.3 1.2h3.8c.7 0 1.3-.5 1.3-1.2l.6-8.3M6.7 7v4M9.3 7v4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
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

// ── Fase 3 (design/icons/): estatus, buscar, filtros, quitar, menú y vistas ──

export function IconoEstatus() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path
        d="M2.5 2v4.2a1.6 1.6 0 0 0 1.6 1.6h5.4M7.2 5.4l2.4 2.4-2.4 2.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconoBuscar() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <circle cx="6" cy="6" r="4.3" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9.4 9.4l3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function IconoFiltros({ tam = 14 }: { tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 4h12M4.5 8h7M6.5 12h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconoQuitar() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="9" cy="9" r="8" fill="currentColor" opacity=".14" />
      <path d="M6.4 6.4l5.2 5.2M11.6 6.4l-5.2 5.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function IconoMenu() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="3" cy="8" r="1.5" fill="currentColor" />
      <circle cx="8" cy="8" r="1.5" fill="currentColor" />
      <circle cx="13" cy="8" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function IconoVistaExpandida() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M2 2.8h10M2 8.2h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M2 5.2h6M2 10.8h6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity=".55" />
    </svg>
  );
}

export function IconoVistaCompacta() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M2 3.5h10M2 7h10M2 10.5h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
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

// ── Fase 4: delegar ──

export function IconoCampana() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 1.8a4.2 4.2 0 0 0-4.2 4.2v2.5L2.6 11h10.8l-1.2-2.5V6A4.2 4.2 0 0 0 8 1.8zM6.4 13.2a1.7 1.7 0 0 0 3.2 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Conversaciones: la burbuja del encabezado, del mismo trazo que la campana. */
export function IconoConversaciones() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 2.2c3.4 0 6 2.3 6 5.2s-2.6 5.2-6 5.2c-.7 0-1.4-.1-2-.3L3 13.6l.7-2.5A4.9 4.9 0 0 1 2 7.4c0-2.9 2.600-5.200 6-5.200z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Mi etiqueta: una etiqueta de línea, para el filtro de Enviados. */
export function IconoEtiqueta() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 3.3v4.1c0 .3.1.5.3.7l5.600 5.600c.4.4 1 .4 1.400 0l3.900-3.900c.4-.4.4-1 0-1.400L8.100 2.800a1 1 0 0 0-.7-.3H3.300a.8.8 0 0 0-.8.800z" />
      <circle cx="5.400" cy="5.400" r=".6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconoBurbuja() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2 2.3h8a1 1 0 0 1 1 1v4.2a1 1 0 0 1-1 1H6.3L3.7 10.7V8.5H2a1 1 0 0 1-1-1V3.3a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

/** La flecha del botón para mandar un mensaje. */
export function IconoMandar() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 13V3.5M4 7.3l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconoExpandir() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M8.2 1.8h4v4M12.2 1.8L7.8 6.2M5.8 12.2h-4v-4M1.8 12.2l4.4-4.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** El avión de papel del botón «Enviados». */
export function IconoEnviados() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M14 2L1.8 6.6l4.7 2.1 2.1 4.7z M6.5 8.7L10 5.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function IconoCerrar() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M2.5 2.5l9 9M11.5 2.5l-9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/** Sol: «Empezar mi día» y la marca «Hoy» de las fichas del plan (Fase 6). */
export function IconoSol() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8 1.6v1.6M8 12.8v1.6M1.6 8h1.6M12.8 8h1.6M3.5 3.5l1.1 1.1M11.4 11.4l1.1 1.1M3.5 12.5l1.1-1.1M11.4 4.6l1.1-1.1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Luna: «Cerrar mi día» (Fase 6). */
export function IconoLuna() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M13 9.6A5.6 5.6 0 1 1 6.6 2.9 4.5 4.5 0 0 0 13 9.6z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

/** Caja: archivar lo hecho (paquete 1, punto 13). */
export function IconoCaja() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M2.2 5.2h11.6v7.2c0 .8-.6 1.4-1.4 1.4H3.6c-.8 0-1.4-.6-1.4-1.4zM1.6 2.6h12.8v2.6H1.6zM6.2 8.2h3.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Cámara: cambiar la foto del perfil. */
export function IconoCamara() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M2 5.6c0-.8.6-1.4 1.4-1.4h1.4l.9-1.4h4.6l.9 1.4h1.4c.8 0 1.4.6 1.4 1.4v6c0 .8-.6 1.4-1.4 1.4H3.4c-.8 0-1.4-.6-1.4-1.4z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="8.4" r="2.3" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

/** Flecha para volver a la lista de secciones (Configuración en el teléfono). */
export function IconoVolver() {
  return (
    <svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M7.6 2.4L4 6l3.6 3.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Lupa grande del buscador (F o ⌘K). */
export function IconoLupa() {
  return (
    <svg width="18" height="18" viewBox="0 0 14 14" aria-hidden="true">
      <circle cx="6" cy="6" r="4.3" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9.4 9.4l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** De quién ver: una sola persona, en dos trazos (design/icons/personas.svg). */
export function IconoPersonas() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="9" cy="6.2" r="2.9" />
      <path d="M3.4 15.2c.7-2.900 2.800-4.400 5.600-4.400s4.900 1.500 5.600 4.400" />
    </svg>
  );
}

/** Retirar: la flecha que regresa (design/icons/regresar.svg). */
export function IconoRegresar() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5.8 3.5L2.7 6.6l3.1 3.1" />
      <path d="M2.7 6.6h6.6a3.5 3.5 0 0 1 0 7H7.2" />
    </svg>
  );
}

// ── Notas de voz (decisión 178) ──

export function IconoMicrofono() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="5.6" y="1.6" width="4.8" height="8.2" rx="2.4" fill="none" stroke="currentColor" strokeWidth="1.6"/>
      <path d="M3.2 7.6a4.8 4.8 0 0 0 9.6 0M8 12.4v2.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
    </svg>
  );
}

export function IconoReproducir() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4.6 2.8v10.4l8.4-5.2z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
    </svg>
  );
}

export function IconoPausa() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5.2 3v10M10.8 3v10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}
