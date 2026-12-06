// Fase 3 en el teléfono (390 px): los filtros se abren desde el menú «···» («Buscar y filtrar»,
// paquete 2) y la barra solo aparece mientras hay algo filtrado; la vista se cambia ahí mismo.

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, ficha } from "./ayudas";

test.beforeEach(async ({ page }) => {
  await abrirTablero(page);
});

/** En teléfono el título es la columna: se toca y se elige otra de la lista (paquete 2, punto 5). */
async function irA(page: Page, nombre: string) {
  await page.locator(".col-switch").click();
  await page.locator(".col-menu button", { hasText: nombre }).click();
  await expect(page.locator(".col-switch span").first()).toHaveText(nombre);
  await page.waitForTimeout(600);
}

async function abrirFiltros(page: Page) {
  await page.getByRole("button", { name: "Mi perfil y configuración" }).click();
  await page.locator(".menu-perfil").getByRole("button", { name: "Buscar y filtrar" }).click();
}

test("filtros desde el menú: la barra aparece con pastillas solo mientras hay algo filtrado", async ({ page }) => {
  const barra = page.locator(".filters");
  await expect(barra).toBeHidden();
  await expect(page.locator(".btn-vista")).toBeHidden();
  await expect(page.locator(".btn-filtros")).toBeHidden(); // sin filtros, el botón del encabezado no sale

  await abrirFiltros(page);
  const hoja = page.locator("dialog.hoja-filtros[open]");
  await expect(hoja.getByRole("searchbox", { name: "Buscar pendientes" })).toBeVisible();
  await hoja.locator("label.chip", { hasText: "Vencidos" }).click();
  await hoja.getByRole("button", { name: "Ver 1 de 15" }).click();

  await expect(barra).toBeVisible();
  await expect(barra.locator(".pill")).toHaveText(["Vencidos"]);
  await expect(page.locator(".btn-filtros .badge")).toBeVisible();
  await page.locator(".col-switch").click();
  await expect(page.locator(".col-menu button", { hasText: "Hoy" }).locator(".n")).toHaveText("1");
  await page.keyboard.press("Escape");

  // Con algo filtrado, el botón del encabezado regresa. La búsqueda de la hoja también se vuelve pastilla.
  await page.locator(".btn-filtros").click();
  await hoja.getByRole("searchbox", { name: "Buscar pendientes" }).fill("pixel");
  await hoja.getByRole("button", { name: "Ver 1 de 15" }).click();
  await expect(barra.locator(".pill")).toHaveText(["“pixel”", "Vencidos"]);

  await barra.getByRole("button", { name: "Limpiar" }).click();
  await expect(barra).toBeHidden();
  await expect(page.locator(".btn-filtros .badge")).toHaveCount(0);
});

test("el menú «···»: mi nombre y puesto, Vista (Expandida, Compacta) y Configuración (paquete 1, punto 12)", async ({ page }) => {
  const boton = page.getByRole("button", { name: "Mi perfil y configuración" });
  // En teléfono también es mi inicial, con el anillo del avance de hoy (decisión 169).
  await expect(boton.locator(".menu-face")).toBeVisible();
  await boton.click();
  const menu = page.locator(".menu-perfil");
  await expect(menu.locator(".me-row b")).toHaveText("Eyder");
  await expect(menu.locator(".me-row small")).toHaveText("Dirección General");
  await expect(menu.locator(".menu-label")).toHaveText("Vista");
  await expect(menu.getByRole("button", { name: "Expandida" })).toHaveAttribute("aria-pressed", "true");

  await menu.getByRole("button", { name: "Compacta" }).click();
  await expect(menu).toHaveCount(0);
  await expect(page.locator("#board")).toHaveClass(/compact/);
  await irA(page, "Hoy");
  await expect(ficha(page, "Recibir el pago de la factura de noviembre").locator(".last")).toBeHidden();

  await boton.click();
  await expect(menu.getByRole("button", { name: "Compacta" })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(boton).toBeFocused();
});

test("Configuración en el teléfono: hoja inferior al 92%, primero la lista de secciones y cada una con su flecha para volver", async ({ page }) => {
  await page.getByRole("button", { name: "Mi perfil y configuración" }).click();
  await page.locator(".menu-perfil").getByRole("button", { name: "Configuración" }).click();
  const config = page.locator("dialog.settings[open]");
  const medidas = await config.evaluate((d: HTMLElement) => ({ alto: d.offsetHeight / window.innerHeight, ancho: d.offsetWidth, vista: window.innerWidth }));
  expect(medidas.ancho).toBe(medidas.vista);
  expect(medidas.alto).toBeCloseTo(0.92, 1);

  await expect(config.locator(".set-nav button")).toHaveText(["Perfil", "Etiquetas", "Mi día", "Archivo", "Atajos"]);
  await expect(config.locator(".set-main")).toBeHidden();
  await config.locator(".set-nav").getByRole("button", { name: "Archivo" }).click();
  await expect(config.locator(".set-side")).toBeHidden();
  await expect(config.locator("h2")).toHaveText("Archivo");
  await expect(config.getByRole("radio", { name: "7 días" })).toHaveAttribute("aria-checked", "true");
  // Los cinco botones de días caben en el ancho de la hoja.
  const seg = (await config.locator(".pf-seg").boundingBox())!;
  expect(seg.x + seg.width).toBeLessThanOrEqual(medidas.vista);

  await config.getByRole("button", { name: "Volver a las secciones" }).click();
  await expect(config.locator(".set-nav")).toBeVisible();
  await config.locator(".set-nav").getByRole("button", { name: "Perfil" }).click();
  await expect(config.getByLabel("Puesto")).toHaveValue("Dirección General");
});

test("la hoja: estatus y avance también en el teléfono", async ({ page }) => {
  await irA(page, "Hoy");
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
