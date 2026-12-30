// Arrastrar con el dedo en teléfono (390 px): se levanta al mantener presionado (docs/02, sección 2).

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, ficha, titulos } from "./ayudas";

test.beforeEach(async ({ page }) => {
  await abrirTablero(page, "?nuevo");
});

/** Los puntitos llevan a cada columna. */
async function irA(page: Page, nombre: string) {
  await page.getByRole("button", { name: `Ir a ${nombre}` }).tap();
  await expect(page.getByRole("button", { name: `Ir a ${nombre}` })).toHaveAttribute("aria-current", "true");
  await page.waitForTimeout(600);
}

/** Toque real por CDP: Chrome lo convierte en eventos de puntero de tipo «touch». */
async function tocar(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  return {
    async presionar(x: number, y: number) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    },
    async mover(x: number, y: number) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
    },
    async soltar() {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    },
  };
}

test("mantener presionado y arrastrar con el dedo reacomoda la ficha", async ({ page }) => {
  await irA(page, "Por hacer");
  const origen = (await ficha(page, "Armar caso de éxito").boundingBox())!;
  const tercera = (await ficha(page, "Cotizar licencias de CRM").boundingBox())!;
  const t = await tocar(page);
  const x = origen.x + origen.width / 2;
  await t.presionar(x, origen.y + 20);
  await page.waitForTimeout(350); // 220 ms para levantarla
  await expect(page.locator(".ghost")).toBeVisible();
  for (let y = origen.y + 20; y <= tercera.y + tercera.height - 5; y += 12) {
    await t.mover(x, y);
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(150);
  await t.soltar();
  await expect(page.locator(".ghost")).toHaveCount(0);
  expect(await titulos(page, "todo")).toEqual([
    "Definir oferta de enero: garantía y bonos",
    "Cotizar licencias de CRM para 2027",
    "Armar caso de éxito para la propuesta",
    "Agendar sesión de fotos del equipo",
  ]);
});

test("deslizar rápido con el dedo no levanta la ficha", async ({ page }) => {
  await irA(page, "Por hacer");
  const antes = await titulos(page, "todo");
  const origen = (await ficha(page, "Armar caso de éxito").boundingBox())!;
  const t = await tocar(page);
  await t.presionar(origen.x + 40, origen.y + 20);
  for (let d = 0; d < 120; d += 20) {
    await t.mover(origen.x + 40, origen.y + 20 + d);
    await page.waitForTimeout(10);
  }
  await t.soltar();
  await page.waitForTimeout(300);
  await expect(page.locator(".ghost")).toHaveCount(0);
  expect(await titulos(page, "todo")).toEqual(antes);
});

test("con el dedo en el borde, el tablero se recorre y la ficha cambia de columna", async ({ page }) => {
  await irA(page, "Por hacer");
  const titulo = "Agendar sesión de fotos del equipo";
  const origen = (await ficha(page, titulo).boundingBox())!;
  const t = await tocar(page);
  const y = origen.y + 20;
  await t.presionar(origen.x + 60, y);
  await page.waitForTimeout(350);
  await expect(page.locator(".ghost")).toBeVisible();
  for (let x = origen.x + 60; x <= 382; x += 16) {
    await t.mover(x, y);
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(500); // cerca del borde: el tablero se desplaza solo
  for (let x = 382; x >= 195; x -= 16) {
    await t.mover(x, y);
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(150);
  await t.soltar();
  await expect(page.locator(".ghost")).toHaveCount(0);
  expect(await titulos(page, "todo")).not.toContain(titulo);
  const otras = [...(await titulos(page, "doing")), ...(await titulos(page, "review")), ...(await titulos(page, "done"))];
  expect(otras).toContain(titulo);
  await expect(page.locator(".toast.show")).toContainText(/Movido a|Marcado como hecho/);
});
