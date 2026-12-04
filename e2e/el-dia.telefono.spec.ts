// Fase 6: el día en el teléfono (390 px). Los anillos van en una tira arriba; Enviados ya no
// está en el encabezado (decisión 95); las ventanas del día salen desde abajo.

import { expect, test, type Page } from "@playwright/test";
import { aviso, columna } from "./ayudas";

const a = (hora: string) => new Date(`2026-12-01T${hora}:00-06:00`);

async function abrir(page: Page, hora: string, consulta = "") {
  await page.clock.setFixedTime(a(hora));
  await page.goto(`/prueba${consulta}`);
  await expect(page.locator(".app")).toBeVisible();
}

test("la tira de anillos va arriba de los filtros; Enviados se abre desde su anillo", async ({ page }) => {
  await abrir(page, "10:00");
  const tira = page.locator(".dock");
  await expect(tira).toBeVisible();
  const caja = (await tira.boundingBox())!;
  const selector = (await page.locator(".segments").boundingBox())!;
  expect(caja.y + caja.height).toBeLessThanOrEqual(selector.y);
  expect(caja.x).toBeGreaterThanOrEqual(0);
  expect(caja.x + caja.width).toBeLessThanOrEqual(390);
  await expect(page.locator(".btn-enviados")).toBeHidden();
  await expect(page.locator("#stStreak .week")).toBeHidden();
  await page.locator("#stSent").click();
  await expect(page.locator("dialog.drawer[open]")).toBeVisible();
});

test("«Empezar mi día» sale desde abajo con los botones a la vista y arma el plan", async ({ page }) => {
  await abrir(page, "10:00", "?dia=nuevo");
  const ventana = page.locator("dialog.ritual-dlg[open]");
  await expect(ventana).toBeVisible();
  const boton = ventana.getByRole("button", { name: "Empezar mi día con 4" });
  await expect(boton).toBeInViewport();
  await expect(ventana.getByRole("button", { name: "Ahora no" })).toBeInViewport();
  // Espera a que termine de subir (entra desde abajo) antes de medir.
  await expect.poll(async () => {
    const caja = (await ventana.boundingBox())!;
    return [Math.round(caja.width), Math.round(caja.y + caja.height)];
  }).toEqual([390, 844]);
  await boton.click();
  await expect(aviso(page)).toContainText("Plan listo: 4 para hoy");
  await expect(page.locator("#stDay b")).toHaveText("0/4");
});

test("concentración en el teléfono: solo Hoy, sin selector de columnas", async ({ page }) => {
  await abrir(page, "10:00");
  await page.locator("#stDay").click();
  await expect(columna(page, "doing")).toBeVisible();
  await expect(columna(page, "todo")).toBeHidden();
  await expect(page.locator(".segments")).toBeHidden();
  await expect(page.getByRole("button", { name: "Salir de concentración" })).toBeVisible();
  const col = (await columna(page, "doing").boundingBox())!;
  expect(col.x).toBeGreaterThanOrEqual(0);
  expect(col.x + col.width).toBeLessThanOrEqual(390);
});

// Apagado por ahora (decisión 145).
test.fixme("paquete 1, punto 14: «Vas atrás» cabe en la tira y «Plan cumplido · adelantar algo» cabe en el pie", async ({ page }) => {
  await abrir(page, "13:30", "?dia=empezado");
  const etiqueta = page.locator("#stDay .lbl");
  await expect(etiqueta).toHaveText("Vas atrás");
  const tira = (await page.locator(".dock").boundingBox())!;
  const caja = (await etiqueta.boundingBox())!;
  expect(caja.x).toBeGreaterThanOrEqual(tira.x);
  expect(caja.x + caja.width).toBeLessThanOrEqual(tira.x + tira.width);
  expect(await etiqueta.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);

  // Con el plan cumplido (las 4 de Hoy y la de En revisión) sale el botón del pie, sin salirse.
  for (const col of ["Hoy", "Revisión"]) {
    await page.locator("nav.segments button", { hasText: col }).click();
    const id = col === "Hoy" ? "doing" : "review";
    const pendientes = columna(page, id).locator(".card", { hasNotText: "Contrato de iguala" }).getByRole("button", { name: "Marcar como hecho" });
    for (let i = 0; i < 6 && (await pendientes.count()); i++) {
      await pendientes.first().click();
      await page.waitForTimeout(500);
    }
  }
  const boton = page.locator(".foot .day-btn");
  await expect(boton).toHaveText("Plan cumplido · adelantar algo");
  const b = (await boton.boundingBox())!;
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(390);
  await boton.click();
  await expect(page.locator("dialog.ritual-dlg[open] .ritual-title")).toHaveText("Plan cumplido");
  await expect(aviso(page)).toHaveCount(0);
});
