import type { NextConfig } from "next";

// Se publica en Vercel desde GitHub Actions (ver docs/despliegue.md).
// Desde la Fase 2, `/` es el tablero real (src/app/page.tsx); el prototipo ya no se sirve.
const nextConfig: NextConfig = {
  // `next dev` escribe un AGENTS.md genérico en la raíz; las instrucciones del repo viven en CLAUDE.md.
  agentRules: false,
};

export default nextConfig;
