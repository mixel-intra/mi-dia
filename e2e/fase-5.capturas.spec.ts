// Capturas de la Fase 5 (la campana abierta) contra el prototipo, a la misma hora simulada y el
// mismo ancho. Se guardan en docs/capturas/fase-5/. Solo corren con `pnpm capturas`.
import { expect, test, type Page } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { AHORA, abrirTablero } from "./ayudas";

test.skip(!process.env.CAPTURAS, "Solo con `pnpm capturas`");

const CARPETA = resolve(__dirname, "../docs/capturas/fase-5");
const PROTOTIPO = pathToFileURL(resolve(__dirname, "../prototype/index.html")).href;

async function foto(page: Page, nombre: string, proyecto: string, lado: "prototipo" | "tablero") {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${CARPETA}/${proyecto}-${nombre}-${lado}.png`, animations: "disabled" });
}

for (const tema of ["light", "dark"] as const) {
  test(`campana abierta (${tema})`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: tema });
    await page.clock.setFixedTime(AHORA);
    await page.goto(PROTOTIPO);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForTimeout(1200);
    if (await page.locator("dialog#plan[open]").count()) await page.keyboard.press("Escape");
    await page.waitForTimeout(1800);
    await page.locator("#bellBtn").click();
    await foto(page, `campana-${tema}`, info.project.name, "prototipo");

    await abrirTablero(page);
    await expect(page.locator(".card").first()).toBeVisible();
    await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
    await page.locator(".btn-campana").click();
    await foto(page, `campana-${tema}`, info.project.name, "tablero");
  });
}
