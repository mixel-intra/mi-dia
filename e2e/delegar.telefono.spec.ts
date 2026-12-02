// Fase 4 en teléfono (390 px): Enviados como hoja desde abajo. Desde la Fase 6 se abre con el
// anillo de Enviados de la tira de arriba; el botón del encabezado ya no sale (decisión 95).
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("Enviados se abre desde su anillo y sale desde abajo", async ({ page }) => {
  await abrirTablero(page);
  await expect(page.locator(".btn-enviados")).toBeHidden();
  await page.locator("#stSent").click();
  const panel = page.locator("dialog.drawer");
  await expect(panel.locator(".sent-sum")).toHaveText("6 enviados · 1 hecho · 2 sin acomodar");
  await page.waitForTimeout(500);
  const caja = (await panel.boundingBox())!;
  expect(caja.width).toBe(390);
  expect(Math.round(caja.y + caja.height)).toBeGreaterThanOrEqual(843);
});
