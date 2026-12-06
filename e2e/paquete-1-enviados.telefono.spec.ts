// Paquete 1, bloque 3 en teléfono (390 px, pantalla táctil): el avance con el dedo sobre la
// barra, el visto bueno en la hoja y la pregunta de eliminar en Enviados (puntos 7, 8 y 9).
import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrirTablero, aviso, ficha } from "./ayudas";

const CREATIVOS = "Creativos de la campaña de diciembre";

/** En teléfono el título es la columna: se toca y se elige otra de la lista (paquete 2, punto 5). */
async function irA(page: Page, nombre: string) {
  await page.locator(".col-switch").click();
  await page.locator(".col-menu button", { hasText: nombre }).click();
  await expect(page.locator(".col-switch span").first()).toHaveText(nombre);
  await page.waitForTimeout(600);
}

/** Un dedo de verdad (eventos táctiles de Chrome): toca la barra, se desliza y suelta. */
async function deslizarBarra(page: Page, tarjeta: Locator, porcentaje: number) {
  const riel = (await tarjeta.locator(".pbar i").boundingBox())!;
  const y = Math.round(riel.y + riel.height / 2);
  const x0 = Math.round(riel.x + riel.width * 0.4);
  const x1 = Math.round(riel.x + (riel.width * porcentaje) / 100);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y }] });
  for (let i = 1; i <= 6; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: Math.round(x0 + ((x1 - x0) * i) / 6), y }] });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

test("9 · con el dedo sobre la barra: cambia el avance sin abrir la ficha, sin arrastrarla y sin mover la columna", async ({ page }) => {
  await abrirTablero(page);
  await irA(page, "Hoy");
  const tarjeta = ficha(page, CREATIVOS);
  await expect(tarjeta).toBeInViewport();
  await page.waitForTimeout(400);
  const antes = await page.locator(".board").evaluate((el) => el.scrollLeft);
  await deslizarBarra(page, tarjeta, 80);
  await expect(tarjeta.locator(".pbar span")).toHaveText("80%");
  await expect(aviso(page)).toContainText("Avance 80%");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await expect(page.locator(".ghost")).toHaveCount(0);
  expect(await page.locator(".board").evaluate((el) => el.scrollLeft)).toBe(antes);
  await expect(tarjeta.locator(".pbar")).toHaveAttribute("title", "Hoy: de 40% a 80%");
});

test("9 · con el dedo hasta 100: pasa a Hecho y «Deshacer» la regresa con su 40%", async ({ page }) => {
  await abrirTablero(page);
  await irA(page, "Hoy");
  await page.waitForTimeout(400);
  await deslizarBarra(page, ficha(page, CREATIVOS), 100);
  await expect(aviso(page)).toContainText("Marcado como hecho");
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(ficha(page, CREATIVOS).locator(".pbar span")).toHaveText("40%");
});

test("7 y 8 · en teléfono: el interruptor de visto bueno cabe debajo de «Para» y la pregunta de eliminar no se sale de la hoja", async ({ page }) => {
  await abrirTablero(page, "?visto");
  await page.keyboard.press("n");
  const hoja = page.locator("dialog.hoja[open]");
  await hoja.getByRole("button", { name: "Más detalles" }).click();
  await hoja.locator("#fTo").selectOption({ label: "Ana Ríos" });
  const fila = (await hoja.locator("#fOkRow").boundingBox())!;
  expect(fila.x).toBeGreaterThanOrEqual(0);
  expect(fila.x + fila.width).toBeLessThanOrEqual(390);
  await hoja.getByRole("button", { name: "Cancelar" }).click();
  await expect(hoja).toHaveCount(0);

  await page.locator(".col-switch").click();
  await page.locator(".col-menu button", { hasText: "Enviados" }).click();
  const panel = page.locator("dialog.drawer");
  // La que espera mi visto bueno vive en «Te toca», que llega plegada (paquete 2, punto 6).
  await panel.locator(".sx-turn-h").click();
  const leads = panel.locator(".sent-row", { hasText: "Reporte de leads de la semana" });
  await leads.locator(".s-top").click();
  await expect(leads.locator(".s-ok span")).toHaveText("Diego ya lo cerró. ¿Quedó bien?");
  await leads.getByRole("button", { name: "Eliminar este pendiente" }).click();
  for (const caja of [leads.locator(".s-ask"), leads.locator(".s-ok")]) {
    const c = (await caja.boundingBox())!;
    expect(c.x).toBeGreaterThanOrEqual(0);
    expect(c.x + c.width).toBeLessThanOrEqual(390);
  }
  await leads.getByRole("button", { name: "Eliminar", exact: true }).click();
  await expect(aviso(page)).toContainText("Eliminado del tablero de Diego");
  await expect(aviso(page)).toBeInViewport();
});
