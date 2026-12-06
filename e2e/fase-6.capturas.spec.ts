// Capturas de la Fase 6 (anillos, empezar y cerrar el día, concentración) contra el prototipo,
// a la misma hora simulada y el mismo ancho. Van en docs/capturas/fase-6/ (JPEG, como la Fase 7).
// Solo corren con `pnpm capturas`.
import { expect, test, type Page } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

test.skip(!process.env.CAPTURAS, "Solo con `pnpm capturas`");

const CARPETA = resolve(__dirname, "../docs/capturas/fase-6");
const PROTOTIPO = pathToFileURL(resolve(__dirname, "../prototype/index.html")).href;
const a = (hora: string) => new Date(`2026-12-01T${hora}:00-06:00`);

async function foto(page: Page, nombre: string, proyecto: string, lado: "prototipo" | "tablero") {
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${CARPETA}/${proyecto}-${nombre}-${lado}.jpg`, type: "jpeg", quality: 72, animations: "disabled" });
}

/** El prototipo desde cero; abre solo «Empezar mi día» (una vez al día). */
async function prototipo(page: Page, hora: string) {
  await page.clock.setFixedTime(a(hora));
  await page.goto(PROTOTIPO);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator("dialog#plan[open]")).toBeVisible();
  await page.waitForTimeout(2600);
}

async function tablero(page: Page, hora: string, consulta = "") {
  await page.clock.setFixedTime(a(hora));
  await page.goto(`/prueba${consulta}${consulta ? "&" : "?"}empezar`); // «Empezar mi día» está apagada (decisión 183)
  await expect(page.locator(".card").first()).toBeVisible();
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
}

for (const tema of ["light", "dark"] as const) {
  test(`tablero con anillos y «Empezar mi día» abajo (${tema})`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: tema });
    await prototipo(page, "10:00");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1800);
    await foto(page, `anillos-${tema}`, info.project.name, "prototipo");

    await tablero(page, "10:00");
    await page.waitForTimeout(1800);
    await foto(page, `anillos-${tema}`, info.project.name, "tablero");
  });
}

test("empezar mi día", async ({ page }, info) => {
  await prototipo(page, "09:00");
  await foto(page, "empezar", info.project.name, "prototipo");

  await tablero(page, "09:00", "?dia=nuevo");
  await page.locator(".foot .day-btn").click(); // paquete 2: ya no se abre solo
  await expect(page.locator("dialog.ritual-dlg[open]")).toBeVisible();
  await page.waitForTimeout(2600);
  await foto(page, "empezar", info.project.name, "tablero");
});

test("cerrar mi día", async ({ page }, info) => {
  await prototipo(page, "18:00");
  await page.locator("#planGo").click();
  await page.waitForTimeout(800);
  await page.locator("#dayBtn").click();
  await page.waitForTimeout(2800);
  await foto(page, "cerrar", info.project.name, "prototipo");

  await tablero(page, "18:00", "?dia=nuevo");
  await page.locator(".foot .day-btn").click(); // paquete 2: ya no se abre solo
  await page.locator("dialog.ritual-dlg[open] .btn-wide").click();
  await page.waitForTimeout(800);
  await page.locator(".foot .day-btn").click();
  await page.waitForTimeout(2800);
  await foto(page, "cerrar", info.project.name, "tablero");
});

test("concentración", async ({ page }, info) => {
  await prototipo(page, "10:00");
  await page.keyboard.press("Escape");
  await page.locator("#stDay").click();
  await foto(page, "concentracion", info.project.name, "prototipo");

  await tablero(page, "10:00");
  await page.locator("#stDay").click();
  await foto(page, "concentracion", info.project.name, "tablero");
});
