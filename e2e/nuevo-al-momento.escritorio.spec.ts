// Mensajes al momento (docs/02, sección 44), contra /prueba?nuevo: la prueba escribe como la otra
// persona y cada lectura tarda 400 ms, en fila, como en la app real.
import { expect, test, type Page } from "@playwright/test";

const escribe = (page: Page, texto: string, enVivo: boolean) =>
  page.evaluate(
    ([t, vivo]) => {
      window.dispatchEvent(new CustomEvent("prueba:escribe", { detail: { otro: "ana", texto: t } }));
      if (vivo) window.dispatchEvent(new Event("prueba:cambio"));
    },
    [texto, enVivo] as const,
  );

async function conAna(page: Page) {
  await page.goto("/prueba?nuevo&tablero");
  await page.locator(".n-tres").click();
  await page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ }).click();
  await expect(page.locator(".n-panel")).toBeVisible();
  await page.waitForTimeout(800);
  await page.evaluate(() => void ((window as { tardanza?: number }).tardanza = 400));
}

test("lo que me escriben se ve en una sola vuelta al servidor", async ({ page }) => {
  await conAna(page);
  const antes = Date.now();
  await escribe(page, "Llegó volando", true);
  await expect(page.locator(".n-panel").getByText("Llegó volando")).toBeVisible();
  const tardo = Date.now() - antes;
  console.log(`tardó ${tardo} ms`);
  expect(tardo).toBeLessThan(1000);
});

test("varios seguidos llegan todos", async ({ page }) => {
  await conAna(page);
  for (const t of ["Uno de tres", "Dos de tres", "Tres de tres"]) {
    await escribe(page, t, true);
    await page.waitForTimeout(150);
  }
  for (const t of ["Uno de tres", "Dos de tres", "Tres de tres"]) await expect(page.locator(".n-panel").getByText(t)).toHaveCount(1);
});

test("lo que llegó sin conexión sale al volver el internet", async ({ page, context }) => {
  await page.clock.install();
  await page.goto("/prueba?nuevo&tablero");
  await page.locator(".n-tres").click();
  await page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ }).click();
  await page.clock.runFor(20_000);
  await context.setOffline(true);
  await escribe(page, "Mientras dormías", false);
  await page.clock.runFor(2000);
  await expect(page.locator(".n-panel").getByText("Mientras dormías")).toHaveCount(0);
  await context.setOffline(false);
  await page.clock.runFor(2000);
  await expect(page.locator(".n-panel").getByText("Mientras dormías")).toBeVisible();
});
