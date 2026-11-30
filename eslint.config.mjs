import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // prototype/ y design/ son la referencia de Eyder: se consultan, no se lintean.
  globalIgnores([".next/**", "out/**", "next-env.d.ts", "prototype/**", "design/**", "supabase/.temp/**"]),
]);
