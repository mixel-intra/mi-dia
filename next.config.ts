import type { NextConfig } from "next";

// Se publica en Vercel desde GitHub Actions (ver docs/despliegue.md).
// Desde la Fase 2, `/` es el tablero real (src/app/page.tsx); el prototipo ya no se sirve.
const nextConfig: NextConfig = {
  // `next dev` escribe un AGENTS.md genérico en la raíz; las instrucciones del repo viven en CLAUDE.md.
  agentRules: false,
  // El botón de Next en la esquina tapaba el menú del teléfono.
  devIndicators: false,
  // Una nota de voz viaja en una acción de servidor: hasta 2.2 MB de audio, unos 3 MB en base64.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  env: {
    // La versión de esta construcción (el commit que publica GitHub Actions). El tablero la compara con
    // /api/version para recargarse cuando se publica otra (decisión 116). En desarrollo, «local».
    NEXT_PUBLIC_VERSION_MI_DIA: (process.env.GITHUB_SHA ?? process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 12),
  },
};

export default nextConfig;
