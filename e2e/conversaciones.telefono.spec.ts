// Conversaciones en teléfono (docs/02, sección 30): la burbuja cabe arriba y el panel abre a lo
// ancho, sin recorrerse de lado; se contesta ahí mismo.
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("la burbuja cabe en el encabezado y el panel no se sale de la pantalla", async ({ page }) => {
  await abrirTablero(page);
  const boton = page.getByRole("button", { name: /^Conversaciones/ });
  await expect(boton).toHaveAccessibleName("Conversaciones: te tocan 2");
  await boton.click();
  const panel = page.getByRole("region", { name: "Conversaciones" });
  await panel.locator(".chat-main").first().click();
  await expect(panel.locator(".chat-hilo")).toBeVisible();
  const ancho = page.viewportSize()!.width;
  const caja = (await panel.boundingBox())!;
  expect(caja.x).toBeGreaterThanOrEqual(0);
  expect(caja.x + caja.width).toBeLessThanOrEqual(ancho);
  expect(await panel.evaluate((p) => p.scrollWidth <= p.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await panel.getByPlaceholder(/Escríbele a/).fill("Va, hoy queda");
  await page.keyboard.press("Enter");
  await expect(boton).toHaveAccessibleName("Conversaciones: te toca 1");
});
