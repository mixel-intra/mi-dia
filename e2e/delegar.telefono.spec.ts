// Fase 4 en teléfono (390 px): Enviados como hoja desde abajo. Desde el paquete 2 se abre
// desde el título de la columna (la tira de anillos ya no sale en teléfono).
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("Enviados se abre desde el título y sale desde abajo", async ({ page }) => {
  await abrirTablero(page);
  // El icono de Enviados volvió al encabezado (decisión 168); el título también lo abre.
  await expect(page.locator(".btn-enviados")).toBeVisible();
  await expect(page.locator("#stSent")).toBeHidden();
  await page.locator(".col-switch").click();
  await page.locator(".col-menu button", { hasText: "Enviados" }).click();
  const panel = page.locator("dialog.drawer");
  await expect(panel.locator(".sent-sum")).toContainText("1 de 6 resueltos");
  await page.waitForTimeout(500);
  const caja = (await panel.boundingBox())!;
  expect(caja.width).toBe(390);
  expect(Math.round(caja.y + caja.height)).toBeGreaterThanOrEqual(843);
});
