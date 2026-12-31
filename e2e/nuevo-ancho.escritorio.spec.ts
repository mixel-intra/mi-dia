// En un monitor grande el tablero usa el ancho, con aire a los lados (docs/02, sección 52).
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, ficha } from "./ayudas";

/** El aire a cada lado de la ventana: 28 px y, desde 1500, crece; más despacio desde 1800. */
const aire = (ancho: number) => Math.round(Math.max(28, Math.min((ancho - 1400) * 0.28, ancho * 0.08 - 32)));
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
  test(`a ${ancho} px la ventana deja aire a los lados y las cinco columnas siguen a la vista`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await abrirTablero(page, "?nuevo");
    await expect.poll(() => orillas(page, ".n-win")).toEqual({ izq: aire(ancho), der: ancho - aire(ancho) });
    // El aire, 68 del menú y 26 de margen; a la derecha, 26 y el aire.
    const [izq, der] = [aire(ancho) + 68 + 26, ancho - aire(ancho) - 26];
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

for (const [ancho, lado] of [
  [1440, 28],
  [1800, 112],
  [3008, 209],
]) {
  test(`a ${ancho} px quedan ${lado} px libres a cada lado y la foto se ve pareja a través de la ventana`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 1000 });
    await abrirTablero(page, "?nuevo");
    await expect.poll(() => orillas(page, ".n-win")).toEqual({ izq: lado, der: ancho - lado });
    // La copia desenfocada empieza donde la foto: su esquina más su desplazamiento dan lo mismo.
    // Se espera: la ventana puede seguir acomodándose cuando ya redondea a su lugar.
    const desfase = () => page.evaluate(() => {
      const x = (sel: string) => parseFloat(getComputedStyle(document.querySelector(sel)!).backgroundPositionX);
      const win = document.querySelector(".n-win")!.getBoundingClientRect().left;
      return Math.abs(win - 90 + x(".n-vid") - x(".n-foto"));
    });
    await expect.poll(desfase).toBeLessThan(0.5);
  });
}

test("con Chats y una ficha abiertos, si no caben las cinco, la ficha abierta queda a la vista", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await abrirTablero(page, "?nuevo");
  await page.getByRole("button", { name: /^Chats/ }).click();
  await llenan(page, aire(1920) + 68 + 26 + 284, 1920 - aire(1920) - 26);
  const ultima = page.locator("#col-done .card").first();
  const titulo = (await ultima.locator(".title").textContent())!;
  await ultima.click();
  await expect.poll(async () => { const c = (await ficha(page, titulo).boundingBox())!; return c.x + c.width; }).toBeLessThanOrEqual((await caja(page, ".n-panel")).x);
});

test("en Equipo, la última persona sigue a la vista con Chats o un chat abiertos", async ({ page }) => {
  await page.setViewportSize({ width: 3008, height: 1692 });
  await abrirTablero(page, "?nuevo&muchos");
  await page.getByRole("button", { name: /^Equipo/ }).click();
  const der = 3008 - aire(3008) - 26;
  const ultima = () => orillas(page, ".n-equipo > .n-persona >> nth=-1").then((c) => c.der);
  // Llena la mesa: a lo mucho sobran los píxeles del redondeo.
  await expect.poll(ultima).toBeGreaterThan(der - 8);
  await page.getByRole("button", { name: /^Chats/ }).click();
  await expect.poll(ultima).toBeLessThanOrEqual(der);
  await expect.poll(ultima).toBeGreaterThan(der - 8);
  await page.locator(".n-equipo .n-hd").first().click();
  await expect(page.locator(".n-panel")).toBeVisible();
  await expect.poll(ultima).toBeLessThanOrEqual(der - 448);
});
