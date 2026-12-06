// Fase 6: el día en el teléfono (390 px). Desde el paquete 2 la tira de anillos y el pie ya no
// salen: el resumen y el botón del día viven en el menú «···», Enviados en el título de la
// columna, y «Empezar mi día» se abre desde la bienvenida. Las ventanas del día salen desde abajo.

import { expect, test, type Page } from "@playwright/test";
import { aviso, columna } from "./ayudas";

const a = (hora: string) => new Date(`2026-12-01T${hora}:00-06:00`);

async function abrir(page: Page, hora: string, consulta = "") {
  await page.clock.setFixedTime(a(hora));
  // «Empezar mi día» está apagada (decisión 183): estas pruebas la prenden con ?empezar.
  await page.goto(`/prueba${consulta}${consulta ? "&" : "?"}empezar`);
  await expect(page.locator(".app")).toBeVisible();
}

test("sin tira de anillos ni pie: el resumen y el día van en el menú «···»; Enviados, en el título", async ({ page }) => {
  await abrir(page, "10:00");
  await expect(page.locator(".dock")).toBeHidden();
  await expect(page.locator(".foot .day-btn")).toBeHidden();
  await expect(page.locator(".btn-enviados")).toBeVisible();
  await page.getByRole("button", { name: "Mi perfil y configuración" }).click();
  const menu = page.locator(".menu-perfil");
  await expect(menu.locator(".como-vas")).toHaveText("Cómo vas1 hecho hoyRacha de 3 días");
  await expect(menu.getByRole("button", { name: "Empezar mi día" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator(".col-switch").click();
  await page.locator(".col-menu button", { hasText: "Enviados" }).click();
  await expect(page.locator("dialog.drawer[open]")).toBeVisible();
});

test("«Empezar mi día» se abre desde el menú después de la bienvenida, sale desde abajo con los botones a la vista y arma el plan", async ({ page }) => {
  await abrir(page, "10:00", "?home&dia=nuevo");
  await page.locator(".daystart .dawn-go").click();
  await page.getByRole("button", { name: "Mi perfil y configuración" }).click();
  await page.locator(".menu-perfil").getByRole("button", { name: "Empezar mi día" }).click();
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
  await page.getByRole("button", { name: "Mi perfil y configuración" }).click();
  await expect(page.locator(".menu-perfil .como-vas b")).toHaveText("0 de 4 hoy");
});

test("sin la bienvenida, «Empezar mi día» ya no se abre solo: se abre desde el menú «···»", async ({ page }) => {
  await abrir(page, "10:00", "?dia=nuevo");
  await page.waitForTimeout(900);
  await expect(page.locator("dialog.ritual-dlg[open]")).toHaveCount(0);
  await page.getByRole("button", { name: "Mi perfil y configuración" }).click();
  await page.locator(".menu-perfil").getByRole("button", { name: "Empezar mi día" }).click();
  await expect(page.locator("dialog.ritual-dlg[open]")).toBeVisible();
});

test("la concentración no tiene entrada en el teléfono (paquete 2): no hay anillo de Hoy que tocar", async ({ page }) => {
  await abrir(page, "10:00");
  await expect(page.locator("#stDay")).toBeHidden();
  await expect(page.getByRole("button", { name: "Salir de concentración" })).toHaveCount(0);
  await expect(columna(page, "inbox")).toBeVisible();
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
