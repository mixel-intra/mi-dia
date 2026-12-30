// En un monitor grande el tablero usa todo el ancho (docs/02, sección 52).
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, ficha } from "./ayudas";

const COLUMNAS = ["inbox", "todo", "doing", "review", "done"];
const caja = async (page: Page, sel: string) => (await page.locator(sel).boundingBox())!;
const orillas = async (page: Page, sel: string) => {
  const c = await caja(page, sel);
  return { izq: Math.round(c.x), der: Math.round(c.x + c.width) };
};

/** Las cinco columnas van de `izq` a `der`, completas y sin hueco al final. */
async function llenan(page: Page, izq: number, der: number) {
  await expect
    .poll(async () => {
      const cajas = await Promise.all(COLUMNAS.map((c) => orillas(page, `#col-${c}`)));
      return [cajas[0].izq, cajas[4].der];
    })
    .toEqual([izq, der]);
}

for (const [ancho, alto] of [
  [1920, 1080],
  [3008, 1692],
]) {
  test(`a ${ancho} px la ventana llega a las orillas y las cinco columnas siguen a la vista`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await abrirTablero(page, "?nuevo");
    await expect.poll(() => orillas(page, ".n-win")).toEqual({ izq: 28, der: ancho - 28 });
    // 28 de margen, 68 del menú y 26 de aire; a la derecha, 26 y 28.
    const [izq, der] = [28 + 68 + 26, ancho - 28 - 26];
    await llenan(page, izq, der);

    await page.getByRole("button", { name: /^Chats/ }).click();
    await llenan(page, izq + 284, der);
    await page.getByRole("button", { name: /^Chats/ }).click();
    await llenan(page, izq, der);

    await page.locator("#col-done .card").first().click();
    await expect(page.locator(".n-panel")).toBeVisible();
    await llenan(page, izq, der - 448);
  });
}

test("con Chats y una ficha abiertos, si no caben las cinco, la ficha abierta queda a la vista", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await abrirTablero(page, "?nuevo");
  await page.getByRole("button", { name: /^Chats/ }).click();
  await llenan(page, 28 + 68 + 26 + 284, 1920 - 28 - 26);
  const ultima = page.locator("#col-done .card").first();
  const titulo = (await ultima.locator(".title").textContent())!;
  await ultima.click();
  await expect.poll(async () => { const c = (await ficha(page, titulo).boundingBox())!; return c.x + c.width; }).toBeLessThanOrEqual((await caja(page, ".n-panel")).x);
});

test("en Equipo, la última persona sigue a la vista con Chats o un chat abiertos", async ({ page }) => {
  await page.setViewportSize({ width: 3008, height: 1692 });
  await abrirTablero(page, "?nuevo&muchos");
  await page.getByRole("button", { name: /^Equipo/ }).click();
  const ultima = () => orillas(page, ".n-equipo > .n-persona >> nth=-1").then((c) => c.der);
  // Llena la mesa: a lo mucho sobran los píxeles del redondeo.
  await expect.poll(ultima).toBeGreaterThan(2954 - 8);
  await page.getByRole("button", { name: /^Chats/ }).click();
  await expect.poll(ultima).toBeLessThanOrEqual(2954);
  await expect.poll(ultima).toBeGreaterThan(2954 - 8);
  await page.locator(".n-equipo .n-hd").first().click();
  await expect(page.locator(".n-panel")).toBeVisible();
  await expect.poll(ultima).toBeLessThanOrEqual(2954 - 448);
});
