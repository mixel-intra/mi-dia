// El visor con el dedo y las reacciones al dejar presionado (docs/02, secciones 47 y 48).
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero } from "./ayudas";

const panel = (page: Page) => page.locator(".n-panel .n-pg:not([inert])");

async function chatConAna(page: Page) {
  await abrirTablero(page, "?nuevo&fotos");
  await page.locator(".n-abremenu").tap();
  await page.locator(".n-tres").tap();
  await page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ }).tap();
  await expect(panel(page).locator(".n-mos")).toBeVisible();
}

/** Un dedo que arrastra, con eventos de toque de verdad. */
async function arrastra(page: Page, de: [number, number], a: [number, number]) {
  const c = await page.context().newCDPSession(page);
  const punto = (x: number, y: number) => [{ x, y }];
  await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: punto(...de) });
  for (let i = 1; i <= 8; i++) {
    await c.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: punto(de[0] + ((a[0] - de[0]) * i) / 8, de[1] + ((a[1] - de[1]) * i) / 8) });
    await page.waitForTimeout(16);
  }
  await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

test("de lado cambia, un toque la deja sola y hacia abajo se cierra", async ({ page }) => {
  await chatConAna(page);
  await panel(page).getByRole("button", { name: "Ver foto ciudad.jpg" }).tap();
  const v = page.locator(".n-visor");
  const puesta = v.locator(".n-vtira [aria-current]");
  await page.waitForTimeout(600);
  await arrastra(page, [320, 420], [60, 425]);
  await expect(puesta).toHaveAttribute("aria-label", "Ver tarde.jpg");
  await page.waitForTimeout(500);
  await page.touchscreen.tap(195, 400);
  await expect(v).toHaveClass(/solo/);
  await page.waitForTimeout(400);
  await page.touchscreen.tap(195, 400);
  await expect(v).not.toHaveClass(/solo/);
  await arrastra(page, [195, 380], [200, 640]);
  await expect(v).toHaveCount(0);
  await expect(panel(page).locator(".n-mos")).toBeVisible();
});

test("dejar presionado un mensaje enseña las reacciones y caben", async ({ page }) => {
  await chatConAna(page);
  const m = panel(page).locator(".n-g", { hasText: "¿Te mando la liga?" });
  // Que termine de entrar la página.
  await page.waitForTimeout(700);
  const c = (await m.boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x + 60, y: c.y + c.height - 14 }] });
  const caja = page.getByRole("group", { name: "Reaccionar" });
  await expect(caja).toBeVisible();
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  const b = (await caja.boundingBox())!;
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(390);
  await caja.getByRole("button", { name: "Me encanta" }).tap();
  await expect(m.locator(".n-rea")).toHaveAccessibleName("Tú: Me encanta");
});
