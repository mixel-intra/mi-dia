// La versión con la que se construyó esta copia de Mi día: el commit que publicó GitHub Actions
// (next.config.ts la pone en NEXT_PUBLIC_VERSION_MI_DIA); «local» en desarrollo. La usan
// /api/version (lo que está publicado) y el tablero (lo que tiene abierto) — decisión 116.
export const VERSION_LOCAL = process.env.NEXT_PUBLIC_VERSION_MI_DIA || "local";
