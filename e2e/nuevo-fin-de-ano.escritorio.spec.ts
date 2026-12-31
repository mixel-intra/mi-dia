// Fin de año (docs/02, sección 56), contra /prueba?nuevo&sorpresa=fin
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

const INVITA = "Prende el último cohete";
const VISTO = "2027. Ver los cohetes otra vez";

test("lo prendo en el inicio, entro al tablero y el 2027 se queda arriba", async ({ page }) => {
  await abrirTablero(page, "?nuevo&home&sorpresa=fin");
  await page.locator(".n-inicio").getByRole("button", { name: INVITA }).click();
  const fin = page.getByRole("dialog", { name: "Fin de año" });
  await expect(fin.getByRole("heading")).toHaveText("Mira hasta dónde llegaste", { timeout: 8000 });
  await expect(fin.getByText("Y todo lo que lograste este año. Gracias por todo.")).toBeVisible();
  await page.waitForTimeout(1200);
  const { violations } = await new AxeBuilder({ page }).include(".n-ultimo").analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")}`)).toEqual([]);
  await fin.getByRole("button", { name: "Cerrar" }).click();
  await expect(fin).toHaveCount(0);
  await expect(page.locator(".n-inicio")).toHaveCount(0);
  const numero = page.getByRole("button", { name: VISTO });
  await expect(numero).toBeVisible();
  await expect(numero.locator(".n-fin-falta")).toBeVisible();
  await page.getByRole("button", { name: "Calendario", exact: true }).click();
  await expect(numero).toBeVisible();
  await page.reload();
  await expect(page.locator(".n-inicio").getByRole("button", { name: VISTO })).toBeVisible();
  await expect(page.getByRole("button", { name: INVITA })).toHaveCount(0);
});

test("si me salto el inicio me espera adentro; Esc cierra solo los cohetes", async ({ page }) => {
  await abrirTablero(page, "?nuevo&home&sorpresa=fin&tarde");
  await page.getByRole("button", { name: "Ver mi día" }).click();
  await page.locator(".n-esc > header").getByRole("button", { name: INVITA }).click();
  const fin = page.getByRole("dialog", { name: "Fin de año" });
  await expect(fin.getByText("Y todo lo que lograste en 2026. Gracias por todo.")).toBeVisible({ timeout: 8000 });
  await page.keyboard.press("Escape");
  await expect(fin).toHaveCount(0);
  await expect(page.locator(".n-inicio")).toHaveCount(0);
  await page.getByRole("button", { name: VISTO }).click();
  await expect(fin).toBeVisible();
});

test("pasado el 31 queda el año, sin contador", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mi-dia:n-fin-de-ano", "2027"));
  await abrirTablero(page, "?nuevo&sorpresa=fin&tarde");
  await expect(page.getByRole("button", { name: VISTO })).toBeVisible();
  await expect(page.locator(".n-fin-falta")).toHaveCount(0);
});

test("a las doce el contador se va y no vuelve a empezar", async ({ page }) => {
  await page.clock.install({ time: new Date("2027-01-01T05:58:30Z") });
  await page.addInitScript(() => localStorage.setItem("mi-dia:n-fin-de-ano", "2027"));
  await page.goto("/prueba?nuevo&sorpresa=fin&tablero");
  await page.clock.runFor(1500);
  await expect(page.locator(".n-fin-falta")).toHaveCount(1);
  await page.clock.runFor(95_000);
  await expect(page.locator(".n-fin-falta")).toHaveCount(0);
});

test("Esc en los cohetes abiertos desde el inicio también cierra", async ({ page }) => {
  await abrirTablero(page, "?nuevo&home&sorpresa=fin");
  await page.locator(".n-inicio").getByRole("button", { name: INVITA }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Fin de año" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: VISTO })).toBeVisible();
});

test("no tapa el título ni los botones, tampoco en una ventana angosta", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mi-dia:n-fin-de-ano", "2027"));
  for (const ancho of [1280, 1000, 910, 760]) {
    await page.setViewportSize({ width: ancho, height: 800 });
    await abrirTablero(page, "?nuevo&juntas&sorpresa=fin");
    for (const vista of ["Mi día", "Calendario"]) {
      await page.getByRole("button", { name: vista, exact: true }).click();
      await page.waitForTimeout(800);
      const cajas = await page.locator(".n-esc > header").evaluate((h) => [...h.children].map((x) => x.getBoundingClientRect()).filter((r) => r.width).map((r) => [Math.round(r.left), Math.round(r.right)]));
      for (let i = 1; i < cajas.length; i++) expect(cajas[i][0], `${vista} a ${ancho}`).toBeGreaterThanOrEqual(cajas[i - 1][1]);
      expect(cajas.at(-1)![1]).toBeLessThanOrEqual(ancho);
    }
  }
});

test("el resto del año no hay nada, y con movimiento reducido sale el mensaje sin esperar", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await expect(page.locator(".n-fin")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrirTablero(page, "?nuevo&sorpresa=fin&nina");
  await page.getByRole("button", { name: INVITA }).click();
  await expect(page.locator(".n-ultimo h1")).toHaveText("Mira hasta dónde llegaste", { timeout: 1500 });
});
