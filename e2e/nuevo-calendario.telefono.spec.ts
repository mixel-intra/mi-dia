// El calendario en teléfono (docs/02, sección 54).
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("se llega por el menú de abajo, nada se sale y el día se abre con un toque", async ({ page }) => {
  await abrirTablero(page, "?nuevo&juntas", new Date("2026-12-30T11:20:00-06:00"));
  await page.locator(".n-abremenu").tap();
  await page.getByRole("button", { name: "Calendario", exact: true }).tap();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Esta semana");
  // Abre en hoy, no en el lunes.
  const [hoy, caja] = [(await page.locator(".n-sem > .hoy").boundingBox())!, (await page.locator(".n-cal").boundingBox())!];
  expect(Math.abs(hoy.y - caja.y)).toBeLessThan(3);
  const ancho = page.viewportSize()!.width;
  for (const z of ["Semana", "Mes", "Día"]) {
    await page.getByRole("button", { name: z, exact: true }).tap();
    await page.waitForTimeout(500);
    const fuera = await page.evaluate((w) => [...document.querySelectorAll(".n-esc *")].filter((e) => e.getBoundingClientRect().right > w + 1).length, ancho);
    expect(fuera, z).toBe(0);
    const { violations } = await new AxeBuilder({ page }).include(".n-win").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")}`), z).toEqual([]);
  }
  await page.getByRole("button", { name: "Día siguiente" }).tap();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mañana");
});

test("el detalle de una junta ocupa la pantalla y nada se sale", async ({ page }) => {
  await abrirTablero(page, "?nuevo&juntas", new Date("2026-12-30T11:20:00-06:00"));
  await page.locator(".n-abremenu").tap();
  await page.getByRole("button", { name: "Calendario", exact: true }).tap();
  await page.getByRole("button", { name: "12:00 Junta con cliente" }).tap();
  const panel = page.locator(".n-panel");
  await expect(panel.getByRole("heading", { name: "Junta con cliente" })).toBeVisible();
  await page.waitForTimeout(600);
  const ancho = page.viewportSize()!.width;
  expect(await panel.evaluate((p, w) => [...p.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().right > w + 1).length, ancho)).toBe(0);
  const { violations } = await new AxeBuilder({ page }).include(".n-panel").analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")}`)).toEqual([]);
  await panel.getByRole("button", { name: "Regresar" }).tap();
  await expect(panel).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Esta semana");
});

test("con «Entrar» a un lado, el encabezado sigue en un renglón", async ({ page }) => {
  await abrirTablero(page, "?nuevo&juntas", new Date("2026-12-30T11:56:00-06:00"));
  await expect(page.getByRole("link", { name: "Entrar a Junta con cliente" })).toBeVisible();
  // Las dos en el mismo cuadro: la pantalla todavía puede ir entrando.
  const m = await page.evaluate(() => {
    const [entrar, lupa] = [".n-viene > a", ".n-esc > header .n-lupa"].map((q) => document.querySelector(q)!.getBoundingClientRect());
    return { entre: lupa.left - entrar.right, alto: Math.abs(entrar.top + entrar.height / 2 - lupa.top - lupa.height / 2), sobra: innerWidth - lupa.right };
  });
  expect(m.entre).toBeGreaterThanOrEqual(-1);
  expect(m.alto).toBeLessThan(2);
  expect(m.sobra).toBeGreaterThanOrEqual(0);
});

test("aparto arrastrando con el dedo", async ({ page }) => {
  await abrirTablero(page, "?nuevo", new Date("2026-12-30T11:20:00-06:00"));
  await page.locator(".card").filter({ hasText: "Armar caso de éxito" }).tap();
  await page.getByRole("button", { name: "Apartar tiempo" }).tap();
  const rato = page.getByRole("slider", { name: "Tiempo apartado" });
  await expect(rato).toHaveAttribute("aria-valuetext", "11:30 a 12:30");
  // Al abrir, el botón queda a la vista sin bajar.
  await expect(page.getByRole("button", { name: "Apartar", exact: true })).toBeInViewport({ ratio: 1 });
  await page.waitForTimeout(500);
  const c = (await rato.boundingBox())!;
  const dedo = await page.context().newCDPSession(page);
  const [x, y] = [c.x + 80, c.y + 12];
  await dedo.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  for (let i = 1; i <= 5; i++) await dedo.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y + i * 8 }] });
  await dedo.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(rato).toHaveAttribute("aria-valuetext", "12:30 a 13:30");
  await page.getByRole("button", { name: "Apartar", exact: true }).tap();
  await expect(page.getByRole("button", { name: /^Tiempo: Hoy, 12:30 a 13:30/ })).toBeVisible();
});
