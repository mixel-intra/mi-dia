import type { MetadataRoute } from "next";

// /manifest.webmanifest: Mi día como app en Android (y en Chrome de escritorio). El navegador lo
// pide sin cookies, por eso es ruta pública en src/lib/supabase/proxy.ts. Los íconos están en
// public/ (el original de 1024 en design/icono-app-1024.png) y caben en la zona segura, así que
// el mismo sirve como «maskable».
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mi día",
    short_name: "Mi día",
    description: "Tablero personal de pendientes de intra.",
    lang: "es-MX",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f5f0",
    theme_color: "#f6f5f0",
    icons: [
      { src: "/icono-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
