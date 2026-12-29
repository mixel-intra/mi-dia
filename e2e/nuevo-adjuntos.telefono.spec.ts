// Adjuntos (docs/02, sección 38) en teléfono, contra /prueba?nuevo.
import { expect, test } from "@playwright/test";
import { foto, pdf } from "./archivos-de-prueba";
import { abrirTablero, ficha } from "./ayudas";

test("en la plática de una ficha: foto y PDF caben, y la foto se abre y se cierra con un toque", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await ficha(page, "Revisar la propuesta del hotel boutique").tap();
  const panel = page.locator(".n-panel .n-pg:not([inert])");
  await panel.getByLabel("Archivos para enviar").setInputFiles([await foto(page), pdf("Propuesta con un nombre muy largo para que no quepa en un renglón final v3.pdf")]);
  await expect(panel.locator(".n-bandeja img")).toHaveCount(2);
  await panel.getByRole("button", { name: "Enviar", exact: true }).tap();
  await expect(panel.locator("button.n-doc")).toBeInViewport();
  // Sin teclado abierto, enviar no lo abre.
  await expect(panel.locator('.n-pie input[type="text"]')).not.toBeFocused();
  await expect(panel.locator(".n-g.yo").first().getByRole("button", { name: /Ver foto/ })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  for (const g of await panel.locator(".n-g.trae").all()) {
    const c = (await g.boundingBox())!;
    expect(c.x).toBeGreaterThanOrEqual(0);
    expect(c.x + c.width).toBeLessThanOrEqual(390);
  }
  await panel.getByRole("button", { name: /Ver foto/ }).tap();
  await expect(page.locator(".n-visor")).toBeVisible();
  await page.locator(".n-visor").tap({ position: { x: 195, y: 110 } });
  await expect(page.locator(".n-visor")).toHaveCount(0);
  await expect(panel).toBeVisible();
});
