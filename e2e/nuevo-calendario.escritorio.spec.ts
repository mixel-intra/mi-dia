// El calendario y apartar tiempo (docs/02, sección 54), contra /prueba?nuevo.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero } from "./ayudas";

const abrir = (page: Page) => abrirTablero(page, "?nuevo", new Date("2026-12-30T11:20:00-06:00"));
const alCalendario = (page: Page) => page.getByRole("button", { name: "Calendario", exact: true }).click();
const ficha = (page: Page) => page.locator(".card").filter({ hasText: "Armar caso de éxito" });
const reparos = async (page: Page, donde: string) => {
  await page.waitForTimeout(500);
  const { violations } = await new AxeBuilder({ page }).include(donde).analyze();
  return violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")}`);
};

test("semana, día y mes; las juntas dicen que son de ejemplo y se ocultan por calendario", async ({ page }) => {
  // Dos revisiones de axe de la ventana completa: con la máquina ocupada no caben en 30 s.
  test.setTimeout(60_000);
  await abrir(page);
  await alCalendario(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Esta semana");
  await expect(page.locator(".n-calen")).toHaveText("Ejemplo");
  await expect(page.locator(".n-cal footer")).toContainText("Estas juntas son de ejemplo");
  await expect(page.locator(".n-sem section")).toHaveCount(7);
  expect(await reparos(page, ".n-win")).toEqual([]);
  const todas = await page.locator(".n-cosa").count();
  await page.getByRole("button", { name: "Personal", exact: true }).click();
  expect(await page.locator(".n-cosa").count()).toBeLessThan(todas);
  await page.getByRole("button", { name: "Semana siguiente" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("4 al 10 de enero");
  await page.getByRole("button", { name: "Hoy", exact: true }).click();
  await page.getByRole("button", { name: "31 Jue" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mañana");
  await page.getByRole("button", { name: "Mes", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Diciembre");
  expect(await reparos(page, ".n-win")).toEqual([]);
  await page.getByRole("button", { name: "Mi día", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mi día");
});

test("aparto tiempo: propone el primer hueco, sale en el calendario y junto al título, y lo quito", async ({ page }) => {
  await abrir(page);
  await ficha(page).click();
  const panel = page.locator(".n-panel");
  await panel.getByRole("button", { name: "Apartar tiempo" }).click();
  const rato = panel.getByRole("slider", { name: "Tiempo apartado" });
  await expect(rato).toHaveAttribute("aria-valuetext", "11:30 a 12:30");
  expect(await reparos(page, ".n-panel")).toEqual([]);
  // Arrastrar una hora hacia abajo y volver con el teclado.
  const caja = (await rato.boundingBox())!;
  await page.mouse.move(caja.x + 60, caja.y + 12);
  await page.mouse.down();
  await page.mouse.move(caja.x + 60, caja.y + 52, { steps: 6 });
  await page.mouse.up();
  await expect(rato).toHaveAttribute("aria-valuetext", "12:30 a 13:30");
  for (let i = 0; i < 3; i++) await rato.press("ArrowUp");
  await rato.press("Shift+ArrowDown");
  await expect(rato).toHaveAttribute("aria-valuetext", "11:45 a 13:00");
  await panel.getByRole("button", { name: "Apartar", exact: true }).click();
  await expect(panel.getByRole("button", { name: /^Tiempo: Hoy, 11:45 a 13:00/ })).toBeVisible();
  await panel.getByRole("button", { name: "Cerrar", exact: true }).click();
  const viene = page.locator(".n-viene");
  await expect(viene).toContainText("En 25 min");
  await viene.click();
  await page.locator(".n-cosa.foco").click();
  await panel.getByRole("button", { name: "Quitar el tiempo apartado" }).click();
  await expect(page.locator(".n-cosa.foco")).toHaveCount(0);
});

test("si choca con lo que ya aparté lo dice y ofrece otra hora; lo terminado deja libre su rato", async ({ page }) => {
  await abrir(page);
  const panel = page.locator(".n-panel");
  await ficha(page).click();
  await panel.getByRole("button", { name: "Apartar tiempo" }).click();
  await panel.getByRole("button", { name: "Apartar", exact: true }).click();
  await page.locator(".card").filter({ hasText: "Cotizar licencias" }).click();
  await panel.getByRole("button", { name: "Apartar tiempo" }).click();
  const rato = panel.getByRole("slider", { name: "Tiempo apartado" });
  await expect(rato).toHaveAttribute("aria-valuetext", "12:30 a 13:30");
  await rato.press("ArrowUp");
  await expect(panel.getByRole("status")).toHaveText(/^Choca con Armar caso de éxito/);
  await panel.getByRole("button", { name: /^Mejor a las/ }).click();
  await expect(panel.getByRole("status")).toHaveCount(0);
  await panel.getByRole("button", { name: "Cerrar", exact: true }).click();
  await expect(page.locator(".n-viene")).toBeVisible();
  await ficha(page).getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(page.locator(".n-viene")).toHaveCount(0);
});

for (const ancho of [1100, 1280, 1920]) {
  test(`al abrir Chats o una ficha no se mueven ni la campana ni lo que viene (${ancho} px)`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 800 });
    await abrir(page);
    await ficha(page).click();
    const panel = page.locator(".n-panel");
    await panel.getByRole("button", { name: "Apartar tiempo" }).click();
    await panel.getByRole("button", { name: "Apartar", exact: true }).click();
    await panel.getByRole("button", { name: "Cerrar", exact: true }).click();
    const viene = page.locator(".n-viene");
    const campana = page.locator(".n-campana");
    await expect(viene).toBeVisible();
    const lugares = async () => {
      await page.waitForTimeout(700);
      return [(await viene.boundingBox())!.x, (await campana.boundingBox())!.x].map(Math.round);
    };
    const antes = await lugares();
    await page.locator(".n-tres").click();
    expect(await lugares()).toEqual(antes);
    await expect(viene).toBeVisible();
    // Tampoco se encima con el título ni con el filtro.
    const filtro = (await page.locator(".n-esc > header > button").first().boundingBox())!;
    expect(antes[0]).toBeGreaterThanOrEqual(filtro.x + filtro.width);
    await page.locator(".n-tres").click();
    await ficha(page).click();
    expect(await lugares()).toEqual(antes);
  });
}
