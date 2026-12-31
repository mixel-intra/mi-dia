// Fin de año en teléfono (docs/02, sección 56).
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("la invitación no tapa ni el menú ni el «+», y el 2027 cabe junto a la lupa", async ({ page }) => {
  await abrirTablero(page, "?nuevo&sorpresa=fin");
  const caja = async (q: string) => (await page.locator(q).boundingBox())!;
  const invita = page.getByRole("button", { name: "Prende el último cohete" });
  await page.waitForTimeout(900);
  const [i, cerrado] = [(await invita.boundingBox())!, await caja(".n-abremenu")];
  expect(i.y + i.height).toBeLessThanOrEqual(cerrado.y);
  await page.locator(".n-abremenu").tap();
  await page.waitForTimeout(700);
  const [mas, riel] = [await caja(".n-fab"), await caja(".n-riel")];
  expect(i.x + i.width).toBeLessThanOrEqual(mas.x);
  expect(i.y + i.height).toBeLessThanOrEqual(riel.y);
  await invita.tap();
  await expect(page.locator(".n-ultimo h1")).toBeVisible({ timeout: 8000 });
  await page.getByRole("button", { name: "Cerrar" }).tap();
  await page.waitForTimeout(900);
  const [visto, titulo, lupa] = [await caja(".n-fin.visto"), await caja(".n-esc h1"), await caja(".n-lupa")];
  expect(visto.x).toBeGreaterThanOrEqual(titulo.x + titulo.width);
  expect(visto.x + visto.width).toBeLessThanOrEqual(lupa.x + 1);
  expect(Math.abs(visto.y + visto.height / 2 - (lupa.y + lupa.height / 2))).toBeLessThan(16);
});
