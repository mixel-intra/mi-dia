import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Pruebas unitarias puras. Vitest no lee los alias de tsconfig, por eso se repite "@".
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
