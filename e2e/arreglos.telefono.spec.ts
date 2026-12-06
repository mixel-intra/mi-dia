// Arreglos del 6 de diciembre en teléfono (docs/02, sección 26; decisiones 179 a 181).

import { expect, test } from "@playwright/test";
import { abrirTablero, ficha } from "./ayudas";

test("en la ficha, «Entrega deseada» cabe en su mitad y no se encima con «Mi etiqueta»", async ({ page }) => {
  await abrirTablero(page);
  await ficha(page, "Revisar la propuesta").click();
  const hoja = page.locator("dialog.hoja.ficha[open]");
  await hoja.locator("details.more summary").click();
  const fecha = hoja.locator("#fDue");
  await fecha.scrollIntoViewIfNeeded();
  const cajas = await hoja.locator(".grid2").evaluate((g) => {
    const [a, b] = Array.from(g.children).map((c) => c.getBoundingClientRect());
    const f = g.querySelector("#fDue")!.getBoundingClientRect();
    return { finFecha: f.right, finMitad: a.right, inicioEtiqueta: b.left, minimo: getComputedStyle(g.querySelector("#fDue")!).minWidth };
  });
  expect(cajas.finFecha).toBeLessThanOrEqual(cajas.finMitad + 0.5);
  expect(cajas.finFecha).toBeLessThan(cajas.inicioEtiqueta);
  expect(cajas.minimo).toBe("0px");
});

test("«Enviar a» ofrece «Nadie», sin más explicación", async ({ page }) => {
  await abrirTablero(page);
  await page.locator(".col-switch").click();
  await page.locator(".col-menu button", { hasText: "Por hacer" }).click();
  await page.locator("#col-todo .card").first().click();
  const hoja = page.locator("dialog.hoja.ficha[open]");
  await expect(hoja.locator("#fTo option").first()).toHaveText("Nadie");
});
