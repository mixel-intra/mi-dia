// El tablero en teléfono (390 px, pantalla táctil): una columna a la vez, el título dice cuál
// y deja cambiarla (paquete 2, punto 5), y arrastre manteniendo presionado.

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, columna, ficha, titulos } from "./ayudas";

test.beforeEach(async ({ page }) => {
  await abrirTablero(page);
});

/** En teléfono el título es la columna: se toca y se elige otra de la lista (paquete 2, punto 5). */
async function irA(page: Page, nombre: string) {
  await page.locator(".col-switch").click();
  await page.locator(".col-menu button", { hasText: nombre }).click();
  await expect(page.locator(".col-switch span").first()).toHaveText(nombre);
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

test("una columna a la vez; el título dice cuál y la cambia", async ({ page }) => {
  await expect(page.locator("nav.segments")).toHaveCount(0);
  const titulo = page.locator(".col-switch");
  await expect(titulo).toBeVisible();
  await expect(titulo).toHaveText("Recibidos2");
  await expect(page.locator(".eyebrow")).toContainText("Mi día · mar 1 de dic");
  await expect(page.locator(".top-actions > .btn-primary")).toBeHidden(); // «Nuevo» ahora es el «+» flotante
  await expect(page.locator("button.fab")).toBeVisible();

  await titulo.click();
  await expect(page.locator(".col-menu button")).toHaveText(["Recibidos2", "Por hacer4", "Hoy4", "En revisión2", "Hecho3", "Enviados1/6"]);
  await page.locator(".col-menu button", { hasText: "Hoy" }).click();
  await expect(titulo).toHaveText("Hoy4");
  // El desplazamiento es suave (≈ 500 ms) y el título cambia a medio camino: se mide al llegar.
  await expect
    .poll(async () => {
      const hoy = (await columna(page, "doing").boundingBox())!;
      return hoy.x + hoy.width;
    })
    .toBeLessThan(390);
  expect((await columna(page, "doing").boundingBox())!.x).toBeGreaterThan(0);
  await expect(page.locator(".foot .hint")).toBeHidden();
});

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

test("la hoja sale desde abajo", async ({ page }) => {
  await irA(page, "Por hacer");
  await ficha(page, "Armar caso de éxito").click();
  const hoja = page.locator("dialog.hoja");
  await expect(hoja.locator(".grabber")).toBeVisible();
  await page.waitForTimeout(400);
  const caja = (await hoja.boundingBox())!;
  expect(Math.round(caja.y + caja.height)).toBeGreaterThanOrEqual(843);
  expect(caja.width).toBe(390);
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
