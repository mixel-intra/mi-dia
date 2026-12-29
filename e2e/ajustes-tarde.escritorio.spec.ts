// Ajustes de la tarde del 6 de diciembre en escritorio (docs/02, sección 27; decisiones 183 a 187).
// Contra /prueba; «hoy» es el martes 1 de diciembre de 2026.

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, ficha } from "./ayudas";

const panel = (page: Page) => page.locator("dialog.drawer[open]");
const hoja = (page: Page) => page.locator("dialog.hoja.ficha[open]");
const home = (page: Page) => page.locator(".daystart");

test("día sin empezar: el pie solo trae el reloj, sin «Empezar mi día»", async ({ page }) => {
  await abrirTablero(page, "?dia=nuevo");
  await expect(page.locator(".foot .dp-extra")).not.toHaveClass(/\bon\b/);
  await expect(page.getByRole("button", { name: "Empezar mi día" })).toHaveCount(0);
});

test("Esc sin nada abierto regresa a la bienvenida; con una ficha abierta solo la cierra", async ({ page }) => {
  await abrirTablero(page);
  await ficha(page, "Revisar la propuesta").click();
  await expect(hoja(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(hoja(page)).toHaveCount(0);
  await expect(home(page)).toHaveCount(0);

  await page.locator("body").click({ position: { x: 4, y: 4 } });
  await page.keyboard.press("Escape");
  await expect(home(page)).toBeVisible();
  await expect(home(page).getByRole("button", { name: "Ver tablero" })).toBeVisible();
  // Y de regreso al tablero con la misma tecla.
  await page.keyboard.press("Escape");
  await expect(home(page)).toHaveCount(0);
});

test("en concentración, Esc sale de concentración y no enseña la bienvenida", async ({ page }) => {
  await abrirTablero(page);
  await page.locator("#stDay").click();
  await expect(page.locator("html")).toHaveClass(/\bfocus\b/);
  await page.keyboard.press("Escape");
  await expect(page.locator("html")).not.toHaveClass(/\bfocus\b/);
  await expect(home(page)).toHaveCount(0);
});

test("la ficha se recoge al picar fuera, guarda lo escrito y no lleva palomita", async ({ page }) => {
  await abrirTablero(page);
  await ficha(page, "Revisar la propuesta").click();
  await expect(hoja(page).getByRole("button", { name: "Listo", exact: true })).toBeHidden();
  await hoja(page).locator("#fTitle").fill("Revisar la propuesta del hotel, ya");
  // Recogerse dura 190 ms: se apunta al pasar, porque en una máquina lenta no se alcanza a ver.
  await hoja(page).evaluate((d) => {
    new MutationObserver(() => {
      if (d.classList.contains("closing")) document.documentElement.dataset.seRecogio = "si";
    }).observe(d, { attributes: true, attributeFilter: ["class"] });
  });
  await page.mouse.click(200, 700);
  await expect(page.locator("html")).toHaveAttribute("data-se-recogio", "si");
  await expect(hoja(page)).toHaveCount(0);
  await expect(ficha(page, "Revisar la propuesta del hotel, ya")).toBeVisible();
});

test("con movimiento reducido la ficha se cierra sin recogerse", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrirTablero(page);
  await ficha(page, "Revisar la propuesta").click();
  await page.keyboard.press("Escape");
  await expect(hoja(page)).toHaveCount(0);
  await expect(page.locator("dialog.hoja.ficha.closing")).toHaveCount(0);
});

test("Enviados: sin palomita, y se filtra por mi etiqueta", async ({ page }) => {
  await abrirTablero(page);
  await page.locator(".btn-enviados").click();
  await expect(panel(page).getByRole("button", { name: "Listo", exact: true })).toBeHidden();

  const filas = panel(page).locator(".sent-row");
  const todas = await filas.count();
  await panel(page).getByRole("button", { name: "Filtrar por mi etiqueta" }).click();
  const menu = panel(page).getByRole("menu", { name: "Mi etiqueta" });
  await expect(menu.getByRole("menuitemradio")).toHaveText(["Marketing", "Operación", "Producto", "Ventas"]);
  await menu.getByRole("menuitemradio", { name: "Ventas" }).click();
  await expect(menu).toHaveCount(0);
  await expect(filas).toHaveCount(1);
  await expect(filas.first()).toContainText("Agendar llamada de seguimiento con el hotel");

  await panel(page).getByRole("button", { name: "Quitar el filtro de etiqueta" }).click();
  await expect(filas).toHaveCount(todas);

  // Esc cierra el panel, que se recoge.
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
});
