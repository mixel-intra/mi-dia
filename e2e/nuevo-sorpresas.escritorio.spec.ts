// Cumpleaños y aniversario (docs/02, sección 55), contra /prueba?nuevo&sorpresa=…
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("el aniversario: llega, pongo el piso, queda el recuerdo y se puede quitar", async ({ page }) => {
  await abrirTablero(page, "?nuevo&sorpresa=aniversario");
  await page.getByRole("button", { name: "1 año en intra. Abrir la sorpresa" }).click();
  const fiesta = page.getByRole("dialog", { name: "Tu sorpresa" });
  await expect(fiesta.getByRole("heading")).toHaveText("Falta un piso");
  await page.waitForTimeout(600);
  const { violations } = await new AxeBuilder({ page }).include(".n-fiesta").analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")}`)).toEqual([]);
  await fiesta.getByRole("button", { name: "Poner el piso" }).click();
  await expect(fiesta.getByRole("heading")).toHaveText("1 año en intra");
  await fiesta.getByRole("button", { name: "Verlo otra vez" }).click();
  await expect(fiesta.getByRole("heading")).toHaveText("Falta un piso");
  await page.keyboard.press("Escape");
  await expect(fiesta).toHaveCount(0);
  // Esc cerró la sorpresa y nada más.
  await expect(page.locator(".n-inicio")).toHaveCount(0);
  await expect(page.locator(".n-visita")).toHaveCount(0);
  await page.reload();
  const recuerdo = page.locator(".n-recuerdo button");
  await recuerdo.click();
  await page.getByRole("menuitem", { name: "Quitar" }).click();
  await expect(recuerdo).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".n-win")).toBeVisible();
  await expect(page.locator(".n-recuerdo, .n-visita")).toHaveCount(0);
});

test("sin fecha que toque no hay nada, y con movimiento reducido no hay confeti", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await expect(page.locator(".n-visita, .n-recuerdo")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrirTablero(page, "?nuevo&sorpresa=cumple&nina");
  await page.locator(".n-llegan").click();
  await page.getByRole("button", { name: "Apagar la vela" }).click();
  await expect(page.locator(".n-fiesta h1")).toHaveText("Feliz cumpleaños, Eyder");
  await expect(page.locator(".n-papel, .n-notita")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Verlo otra vez" })).toBeVisible();
});
