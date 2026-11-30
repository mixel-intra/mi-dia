import type { NextConfig } from "next";

// Se publica en el VPS de intra con Dokploy (build Nixpacks), igual que mesa.
// Sin `output: "standalone"` a propósito: Nixpacks arranca con `pnpm start`
// (next start) y así no hay que copiar a mano .next/static ni public.
const nextConfig: NextConfig = {};

export default nextConfig;
