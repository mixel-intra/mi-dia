// «Ya lo estoy haciendo» (docs/02, sección 40), contra /prueba?nuevo.
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("play la enciende, pausa la apaga, y la palomita azul la termina", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  const t = page.locator(".n-card", { hasText: "Creativos de la campaña" });
  const play = t.locator(".n-play");
  await expect(play).toHaveCSS("opacity", "0");
  await t.hover();
  await expect(play).toHaveCSS("opacity", "1");
  await play.click();
  await expect(t).toHaveClass(/haciendo/);
  await expect(page.locator(".n-panel .n-titulo")).toHaveCount(0); // no abrió la ficha
  await play.click();
  await expect(t).not.toHaveClass(/haciendo/);
  await play.click();
  await t.locator(".n-check").hover();
  await expect(t.locator(".n-check svg")).toHaveCSS("stroke-dashoffset", "0px");
  await expect(t.locator(".n-check svg")).toHaveCSS("opacity", "1");
  await expect(play.locator("svg")).not.toHaveCSS("stroke", "none");
  await t.locator(".n-check").click();
  await expect(t).toHaveClass(/is-done/);
  await expect(t).not.toHaveClass(/haciendo/);
});

test("solo en Hoy, y también desde la ficha abierta", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await expect(page.locator(".n-card", { hasText: "Cotizar licencias" }).locator(".n-play")).toHaveCount(0);
  const t = page.locator(".n-card", { hasText: "Creativos de la campaña" });
  await t.click();
  await page.locator(".n-panel").getByRole("button", { name: "Empezar" }).click();
  await expect(t).toHaveClass(/haciendo/);
  await page.locator(".n-panel").getByRole("button", { name: "Dejar de hacerla" }).click();
  await expect(t).not.toHaveClass(/haciendo/);
});
