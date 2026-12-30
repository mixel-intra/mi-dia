// Quién está en Mi día (docs/02, sección 41), contra /prueba?nuevo: ahí están Ana y Sofía.
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("el punto verde sale solo en quien está, en Chats, en su chat y en Equipo", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-tres").click();
  const chats = page.locator(".n-chats");
  const punto = (quien: RegExp) => chats.getByRole("button", { name: quien }).getByRole("img", { name: "Está en Mi día" });
  await expect(punto(/Ana Ríos/)).toBeVisible();
  await expect(punto(/Sofía Méndez/)).toBeVisible();
  await expect(punto(/Diego Lara/)).toHaveCount(0);
  await chats.getByRole("button", { name: /Ana Ríos/ }).click();
  await expect(page.locator(".n-panel").getByRole("img", { name: "Está en Mi día" })).toBeVisible();
  await page.locator(".n-dos").click();
  await expect(page.locator(".n-equipo .n-viva.si")).toHaveCount(2);
});

test("el mío se apaga a los 5 minutos sin moverme y vuelve al moverme", async ({ page }) => {
  await page.clock.install();
  await page.goto("/prueba?nuevo&tablero");
  const mio = page.locator(".n-riel .n-viva");
  await expect(mio).toHaveClass(/si/);
  // De un salto: cuadro por cuadro habría que pintar 6 minutos de fuegos artificiales y en GitHub no alcanza.
  await page.clock.fastForward(6 * 60_000);
  await expect(mio).not.toHaveClass(/si/);
  await page.mouse.move(300, 300);
  await expect(mio).toHaveClass(/si/);
});
