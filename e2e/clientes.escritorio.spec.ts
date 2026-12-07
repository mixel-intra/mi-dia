// Clientes en escritorio (docs/02, sección 28; decisión 188). Contra /prueba?clientes, que trae
// el catálogo (Hilton, Maspor Marine) y me pone como quien lo lleva; con ?clientes=equipo solo lo veo.

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, columna, ficha } from "./ayudas";

const hoja = (page: Page) => page.locator("dialog.hoja.ficha[open]");
const config = (page: Page) => page.locator("dialog.settings[open]");
const masDetalles = (page: Page) => hoja(page).locator("summary", { hasText: "Más detalles" });
const abrirConfig = (page: Page) => page.getByRole("button", { name: "Mi perfil y configuración" }).click();

test("sin clientes en el catálogo, la ficha no trae el campo ni el filtro el grupo", async ({ page }) => {
  await abrirTablero(page);
  await ficha(page, "Revisar la propuesta").click();
  await masDetalles(page).click();
  await expect(hoja(page).getByLabel("Cliente")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.locator(".filters").getByRole("button", { name: "Filtros" }).click();
  await expect(page.locator("dialog.hoja-filtros[open]")).not.toContainText("Cliente");
  await page.keyboard.press("Escape");
  await abrirConfig(page);
  await expect(config(page).locator(".set-nav").getByRole("button", { name: "Clientes" })).toHaveCount(0);
});

test("pongo el cliente en «Más detalles», sale en gris en la tarjeta, se filtra y se quita", async ({ page }) => {
  await abrirTablero(page, "?clientes");
  await ficha(page, "Revisar la propuesta").click();
  await masDetalles(page).click();
  await hoja(page).getByLabel("Cliente").selectOption({ label: "Hilton" });
  await page.keyboard.press("Escape");
  await expect(ficha(page, "Revisar la propuesta").locator(".meta .cli")).toHaveText("Hilton");

  await page.locator(".filters").getByRole("button", { name: "Filtros" }).click();
  const filtros = page.locator("dialog.hoja-filtros[open]");
  await filtros.locator("label.chip", { hasText: "Hilton" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".filters .pill")).toHaveText(["Hilton"]);
  await expect(page.locator(".board .card")).toHaveCount(1);

  // Con un solo cliente filtrado, lo nuevo nace con ese cliente.
  await columna(page, "doing").getByRole("button", { name: "Nuevo pendiente en Hoy" }).click();
  await page.keyboard.type("Mandar la cotización");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(ficha(page, "Mandar la cotización").locator(".meta .cli")).toHaveText("Hilton");

  await ficha(page, "Revisar la propuesta").click();
  await masDetalles(page).click();
  await hoja(page).getByLabel("Cliente").selectOption({ label: "Ninguno" });
  await page.keyboard.press("Escape");
  await expect(ficha(page, "Revisar la propuesta")).toHaveCount(0); // el filtro ya no la deja ver
  await page.locator(".filters .pill").first().click();
  await expect(ficha(page, "Revisar la propuesta").locator(".meta .cli")).toHaveCount(0);
});

test("quien lleva el catálogo agrega, renombra y elimina clientes en Configuración, con «Deshacer»", async ({ page }) => {
  await abrirTablero(page, "?clientes");
  await abrirConfig(page);
  await config(page).locator(".set-nav").getByRole("button", { name: "Clientes" }).click();
  const nombres = config(page).getByLabel("Nombre del cliente");
  await expect(nombres).toHaveCount(2);

  const nuevo = config(page).getByLabel("Agregar cliente");
  await nuevo.fill("  Viking   Yachts ");
  await nuevo.press("Enter");
  await expect(nuevo).toHaveValue("");
  await expect.poll(() => nombres.evaluateAll((l) => l.map((i) => (i as HTMLInputElement).value))).toEqual(["Hilton", "Maspor Marine", "Viking Yachts"]);

  // Repetido (sin importar mayúsculas): no se agrega y el texto se queda para corregirlo.
  await nuevo.fill("hilton");
  await nuevo.press("Enter");
  await expect(nombres).toHaveCount(3);
  await expect(nuevo).toHaveValue("hilton");
  await nuevo.fill("");

  await nombres.nth(1).fill("Maspor");
  await nombres.nth(1).press("Enter");
  await expect.poll(() => nombres.evaluateAll((l) => l.map((i) => (i as HTMLInputElement).value))).toEqual(["Hilton", "Maspor", "Viking Yachts"]);

  await config(page).getByRole("button", { name: "Eliminar el cliente Viking Yachts" }).click();
  await expect(nombres).toHaveCount(2);
  await config(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(nombres).toHaveCount(3);
});

test("el resto del equipo usa los clientes pero no ve la sección para cambiarlos", async ({ page }) => {
  await abrirTablero(page, "?clientes=equipo");
  await ficha(page, "Revisar la propuesta").click();
  await masDetalles(page).click();
  await expect(hoja(page).getByLabel("Cliente").locator("option")).toHaveText(["Ninguno", "Hilton", "Maspor Marine"]);
  await page.keyboard.press("Escape");
  await abrirConfig(page);
  await expect(config(page).locator(".set-nav button")).toHaveText(["Perfil", "Etiquetas", "Mi día", "Archivo", "Atajos"]);
});
