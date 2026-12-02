// Capturas del tablero y del prototipo a la misma hora simulada y el mismo ancho
// (1280 px en «escritorio», 390 px en «telefono»). Se guardan en docs/capturas/fase-2/.

import { expect, test } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { AHORA, abrirTablero } from "./ayudas";

const CARPETA = resolve(__dirname, "../docs/capturas/fase-2");
const PROTOTIPO = pathToFileURL(resolve(__dirname, "../prototype/index.html")).href;

for (const tema of ["light", "dark"] as const) {
  test(`captura del prototipo y del tablero (${tema})`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: tema });

    await page.clock.setFixedTime(AHORA);
    await page.goto(PROTOTIPO);
    await page.waitForTimeout(1200); // el plan del día se abre solo a los 650 ms
    if (await page.locator("dialog#plan[open]").count()) await page.keyboard.press("Escape");
    await page.waitForTimeout(1800); // el sol termina de recorrer el arco
    await page.screenshot({ path: `${CARPETA}/${info.project.name}-${tema}-prototipo.png`, animations: "disabled" });

    await abrirTablero(page);
    await expect(page.locator(".card").first()).toBeVisible();
    await page.addStyleTag({ content: "nextjs-portal{display:none!important}" }); // botón de desarrollo de Next
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${CARPETA}/${info.project.name}-${tema}-tablero.png`, animations: "disabled" });
  });
}
