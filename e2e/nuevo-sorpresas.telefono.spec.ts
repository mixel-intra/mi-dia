// La sorpresa en teléfono (docs/02, sección 55).
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("el cumpleaños atrasado cabe, y el recuerdo no tapa ni el menú ni el «+»", async ({ page }) => {
  await abrirTablero(page, "?nuevo&sorpresa=cumple&tarde");
  const ancho = page.viewportSize()!.width;
  const llegan = (await page.locator(".n-visita").boundingBox())!;
  expect(llegan.x + llegan.width).toBeLessThanOrEqual(ancho);
  await page.locator(".n-llegan").tap();
  await page.getByRole("button", { name: "Apagar la vela" }).tap();
  await expect(page.locator(".n-fiesta h1")).toHaveText("Feliz cumpleaños atrasado, Eyder");
  const titulo = (await page.locator(".n-fiesta h1").boundingBox())!;
  expect(titulo.x).toBeGreaterThanOrEqual(0);
  expect(titulo.x + titulo.width).toBeLessThanOrEqual(ancho);
  await page.getByRole("button", { name: "Cerrar" }).tap();
  await page.waitForTimeout(900);
  const [r, menu, mas] = await Promise.all([".n-recuerdo button", ".n-abremenu", ".n-fab"].map(async (q) => (await page.locator(q).boundingBox())!));
  expect(r.x).toBeGreaterThanOrEqual(menu.x + menu.width);
  expect(r.x + r.width).toBeLessThanOrEqual(mas.x);
});
