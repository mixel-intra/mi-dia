// Ajustes del 6 de diciembre en teléfono (docs/02, sección 24; decisiones 172 a 177).

import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("la raya de la columna a la vista lleva el color de esa columna; los demás puntos siguen grises", async ({ page }) => {
  await abrirTablero(page);
  const color = (sel: string) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).backgroundColor);
  const gris = await color(".col-dots i:not(.on)");
  await page.locator(".col-switch").click();
  await page.locator(".col-menu button", { hasText: "Hoy" }).click();
  await expect(page.locator(".col-switch")).toContainText("Hoy");
  const hoy = await color(".col-dots i.on");
  expect(hoy).not.toBe(gris);
  expect(await color(".col-dots i:not(.on)")).toBe(gris);
  await page.locator(".col-switch").click();
  await page.locator(".col-menu button", { hasText: "En revisión" }).click();
  await expect(page.locator(".col-switch")).toContainText("En revisión");
  await expect.poll(() => color(".col-dots i.on")).not.toBe(hoy);
  await expect(page.locator(".col-dots i.on")).toHaveCount(1);
});

test("crear y cancelar no dejan la página desplazada", async ({ page }) => {
  await abrirTablero(page);
  await page.locator("button.fab").click();
  const hoja = page.locator("dialog.hoja.ficha[open]");
  await hoja.getByPlaceholder("¿Qué hay que hacer?").fill("Algo");
  // Lo que hace Safari al salir el teclado: desplaza la página aunque no tenga a dónde.
  await page.evaluate(() => {
    document.body.style.minHeight = "150vh";
    document.documentElement.style.overflow = "auto";
    window.scrollTo(0, 120);
  });
  await hoja.getByRole("button", { name: "Cancelar" }).click();
  await expect(hoja).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});
