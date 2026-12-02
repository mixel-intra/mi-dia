import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Dos grupos de pruebas:
//   unidad → src/**/*.test.ts, funciones puras (`pnpm test`).
//   base   → supabase/pruebas/**/*.test.ts, las migraciones aplicadas en un PostgreSQL en
//            memoria (PGlite): permisos, cuentas y «hoy» (`pnpm db:probar`).
// Vitest no lee los alias de tsconfig, por eso se repite "@".
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    projects: [
      { extends: true, test: { name: "unidad", include: ["src/**/*.test.ts"] } },
      {
        extends: true,
        test: {
          name: "base",
          include: ["supabase/pruebas/**/*.test.ts"],
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
