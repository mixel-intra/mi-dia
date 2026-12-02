// Fase 4 en teléfono (390 px): Enviados desde el botón del encabezado, como hoja desde abajo.
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("Enviados se abre desde el encabezado y sale desde abajo", async ({ page }) => {
  await abrirTablero(page);
  const boton = page.getByRole("button", { name: "Enviados", exact: true });
  await expect(boton.locator(".lbl")).toBeHidden(); // solo el icono
  await boton.click();
  const panel = page.locator("dialog.drawer");
  await expect(panel.locator(".sent-sum")).toHaveText("6 enviados · 1 hecho · 2 sin acomodar");
  await page.waitForTimeout(500);
  const caja = (await panel.boundingBox())!;
  expect(caja.width).toBe(390);
  expect(Math.round(caja.y + caja.height)).toBeGreaterThanOrEqual(843);
});
