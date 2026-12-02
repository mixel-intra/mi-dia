import type { NextConfig } from "next";

// Se publica en Vercel desde GitHub Actions (ver docs/despliegue.md).
const nextConfig: NextConfig = {
  // Mientras la app con cuentas se construye por fases, la raíz muestra el prototipo de Eyder
  // (copiado a public/prototipo/ por scripts/copiar-prototipo.mjs). Cuando la Fase 2 tenga el
  // tablero real, se quita esta reescritura. El estado de la app y la base está en /estado.
  async rewrites() {
    return {
      beforeFiles: [{ source: "/", destination: "/prototipo/index.html" }],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
