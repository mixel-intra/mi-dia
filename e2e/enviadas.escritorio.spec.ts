// Lo que le pedí a alguien: quitarlo de su tablero o traérmelo (docs/02, sección 19).
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, aviso, columna } from "./ayudas";

const panel = (page: Page) => page.locator(".n-panel .n-pg:not([inert])");
const carta = (page: Page, titulo: string) => page.locator(".n-equipo .n-carta", { hasText: titulo });
const menu = (page: Page) => page.locator(".n-pop [role^=menuitem]");

async function abrir(page: Page, titulo: string) {
  await carta(page, titulo).locator(".n-ir").click();
  await panel(page).getByRole("button", { name: "Más opciones" }).click();
}

test.beforeEach(async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-dos").click();
});

test("eliminar la quita de su tablero, y Deshacer la regresa", async ({ page }) => {
  await abrir(page, "Probar el flujo");
  await menu(page).filter({ hasText: "Eliminar" }).click();
  await expect(aviso(page)).toContainText("Eliminado del tablero de");
  await expect(carta(page, "Probar el flujo")).toHaveCount(0);
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(carta(page, "Probar el flujo")).toBeVisible();
});

test("«Pasarlo a mi día» solo mientras no la ha tomado, y queda en Por hacer", async ({ page }) => {
  await abrir(page, "Probar el flujo");
  await expect(menu(page).filter({ hasText: "Eliminar" })).toBeVisible();
  await expect(menu(page).filter({ hasText: "Pasarlo a mi día" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await abrir(page, "Agendar llamada");
  await menu(page).filter({ hasText: "Pasarlo a mi día" }).click();
  await expect(aviso(page)).toContainText("Regresó a tu Por hacer");
  await page.locator(".n-uno").click();
  await expect(columna(page, "todo").locator(".card").first()).toContainText("Agendar llamada");
});
