// El diseño nuevo (docs/02, sección 34) en teléfono, contra /prueba?nuevo.
import { expect, test } from "@playwright/test";
import { abrirTablero, aviso, ficha } from "./ayudas";

test("se entra deslizando, se crea con el «+» de abajo y la ficha es la pantalla", async ({ page }) => {
  await abrirTablero(page, "?nuevo&home");
  const inicio = page.locator(".n-inicio");
  await expect(inicio).toContainText("Desliza hacia arriba");
  const cdp = await page.context().newCDPSession(page);
  const toque = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: y === undefined ? [] : [{ x: 190, y }] });
  await toque("touchStart", 700);
  for (let y = 660; y >= 380; y -= 40) await toque("touchMove", y);
  await toque("touchEnd");
  await expect(inicio).toHaveCount(0);

  await page.locator(".n-mas").tap();
  const d = page.locator("dialog.n-crear");
  await d.getByLabel("Título").fill("Llamar al hotel");
  await d.getByRole("button", { name: "Agregar" }).tap();
  await expect(aviso(page)).toContainText("Agregado a Por hacer");
  await expect(ficha(page, "Llamar al hotel")).toBeInViewport();
  await ficha(page, "Llamar al hotel").tap();
  const panel = page.locator(".n-panel");
  await expect.poll(async () => (await panel.boundingBox())?.x).toBe(0);
  expect((await panel.boundingBox())!.width).toBe(390);
  await panel.getByRole("button", { name: "Cerrar" }).tap();
  await expect(panel).toHaveCount(0);
});

test("nada se sale de la pantalla ni la desplaza", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  const ancho = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(await ancho()).toBeLessThanOrEqual(0);
  await page.locator(".n-yo").tap();
  const caja = (await page.locator(".n-pop").boundingBox())!;
  expect(caja.x).toBeGreaterThanOrEqual(0);
  expect(caja.x + caja.width).toBeLessThanOrEqual(390);
  expect(caja.y).toBeGreaterThanOrEqual(0);
  await page.getByRole("menuitem", { name: "Modo claro" }).tap();
  await expect(page.locator("html")).toHaveAttribute("data-nuevo", "claro");
  expect(await ancho()).toBeLessThanOrEqual(0);
});

test("en el chat, deslizar responde y dejar presionado destaca", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-tres").tap();
  await page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ }).tap();
  const p = page.locator(".n-panel");
  const m = p.locator(".n-g", { hasText: "¿Te mando la liga?" });
  await expect.poll(async () => (await p.boundingBox())?.x).toBe(0);
  await page.waitForTimeout(500);
  const c = (await m.boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  const dedo = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y: c.y + c.height - 12 }] });
  await dedo("touchStart", c.x + 20);
  for (let d = 15; d <= 105; d += 15) await dedo("touchMove", c.x + 20 + d);
  await dedo("touchEnd");
  await expect(p.locator(".n-cita")).toContainText("Respondes a Ana");
  await p.getByRole("button", { name: "Cancelar respuesta" }).tap();

  await page.waitForTimeout(400);
  const c2 = (await m.boundingBox())!;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c2.x + 20, y: c2.y + c2.height - 12 }] });
  await page.waitForTimeout(600);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.locator(".n-pop").getByRole("menuitem", { name: "Destacar" }).tap();
  await expect(m.getByRole("button", { name: "Quitar de destacados" })).toBeAttached();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
