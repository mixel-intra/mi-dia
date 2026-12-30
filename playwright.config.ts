import { defineConfig, devices } from "@playwright/test";

// Pruebas del tablero en el navegador (`pnpm e2e`). Corren contra /prueba, que solo existe en
// desarrollo: el tablero con datos de ejemplo en memoria, sin base ni sesión.
// Usa el Chrome instalado en la máquina (en GitHub Actions ya viene en ubuntu-latest), así no
// se descarga otro navegador.
const PUERTO = Number(process.env.PUERTO_E2E ?? 3000);

export default defineConfig({
  testDir: "e2e",
  // Solo se prueba el diseño vigente, con ?nuevo (decisión 271). Las capturas se toman aparte (`pnpm capturas`).
  testIgnore: process.env.CAPTURAS ? [] : ["**/*capturas.spec.ts"],
  outputDir: "test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  timeout: 30_000,
  use: {
    baseURL: `http://localhost:${PUERTO}`,
    channel: "chrome",
    locale: "es-MX",
    timezoneId: "America/Merida",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "escritorio",
      testMatch: /(escritorio|capturas)\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1280, height: 800 } },
    },
    {
      name: "telefono",
      testMatch: /(telefono|capturas)\.spec\.ts/,
      use: { ...devices["Pixel 7"], channel: "chrome", viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: {
    // Next 16 solo permite un `next dev` por carpeta: si ya tienes `pnpm dev` corriendo, se reusa.
    command: `pnpm exec next dev -p ${PUERTO}`,
    url: `http://localhost:${PUERTO}/prueba`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
