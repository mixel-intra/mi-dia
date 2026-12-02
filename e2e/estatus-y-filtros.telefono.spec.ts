// Fase 3 en el teléfono (390 px): los filtros se abren desde el encabezado y la barra solo
// aparece mientras hay algo filtrado; la vista se cambia desde el menú «···».

import { expect, test } from "@playwright/test";
import { abrirTablero, ficha } from "./ayudas";

test.beforeEach(async ({ page }) => {
  await abrirTablero(page);
});

test("filtros desde el encabezado: la barra aparece con pastillas solo mientras hay algo filtrado", async ({ page }) => {
  const barra = page.locator(".filters");
  await expect(barra).toBeHidden();
  await expect(page.locator(".btn-vista")).toBeHidden();

  await page.getByRole("button", { name: "Filtros", exact: true }).click();
  const hoja = page.locator("dialog.hoja-filtros[open]");
  await expect(hoja.getByRole("searchbox", { name: "Buscar pendientes" })).toBeVisible();
  await hoja.locator("label.chip", { hasText: "Vencidos" }).click();
  await hoja.getByRole("button", { name: "Ver 1 de 15" }).click();

  await expect(barra).toBeVisible();
  await expect(barra.locator(".pill")).toHaveText(["Vencidos"]);
  await expect(page.locator(".btn-filtros .badge")).toBeVisible();
  await expect(page.locator("nav.segments button", { hasText: "Hoy" }).locator(".n")).toHaveText("1");

  // La búsqueda de la hoja también se vuelve pastilla.
  await page.getByRole("button", { name: "Filtros", exact: true }).click();
  await hoja.getByRole("searchbox", { name: "Buscar pendientes" }).fill("pixel");
  await hoja.getByRole("button", { name: "Ver 1 de 15" }).click();
  await expect(barra.locator(".pill")).toHaveText(["“pixel”", "Vencidos"]);

  await barra.getByRole("button", { name: "Limpiar" }).click();
  await expect(barra).toBeHidden();
  await expect(page.locator(".btn-filtros .badge")).toHaveCount(0);
});

test("la vista se cambia desde el menú «···»", async ({ page }) => {
  await page.getByRole("button", { name: "Más opciones" }).click();
  await page.getByRole("menuitem", { name: "Cambiar a vista compacta" }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.locator("#board")).toHaveClass(/compact/);
  await page.locator("nav.segments button", { hasText: "Hoy" }).click();
  await expect(ficha(page, "Recibir el pago de la factura de noviembre").locator(".last")).toBeHidden();

  await page.getByRole("button", { name: "Más opciones" }).click();
  await expect(page.getByRole("menuitem")).toHaveText("Cambiar a vista expandida");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Más opciones" })).toBeFocused();
});

test("la hoja: estatus y avance también en el teléfono", async ({ page }) => {
  await page.locator("nav.segments button", { hasText: "Hoy" }).click();
  const titulo = "Creativos de la campaña de diciembre";
  await ficha(page, titulo).click();
  const hoja = page.locator("dialog.hoja[open]");
  await hoja.getByLabel("Estatus", { exact: true }).fill("Faltan dos piezas");
  await hoja.getByRole("slider", { name: "Avance" }).fill("62");
  await expect(hoja.locator(".prog output")).toHaveText("60%");
  await hoja.getByRole("button", { name: "Listo" }).click();
  await expect(ficha(page, titulo).locator(".last")).toHaveText("Faltan dos piezas");
  await expect(ficha(page, titulo).locator(".pbar span")).toHaveText("60%");
});
