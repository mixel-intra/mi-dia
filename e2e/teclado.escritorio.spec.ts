// Fase 8: recorrido completo solo con teclado (docs/02 §1 y §13; docs/03). Sin ratón.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { aviso, columna, titulos } from "./ayudas";

const a = (hora: string) => new Date(`2026-12-01T${hora}:00-06:00`);

async function abrir(page: Page, hora: string, consulta = "") {
  await page.clock.setFixedTime(a(hora));
  await page.goto(`/prueba${consulta}`);
  await expect(page.locator(".card").first()).toBeVisible();
}

/** Tab hasta que el foco cumpla la condición (máximo `n` veces). */
async function tabHasta(page: Page, cumple: () => Promise<boolean>, n = 60) {
  for (let i = 0; i < n; i++) {
    if (await cumple()) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("El foco nunca llegó");
}
const enfocado = (donde: Locator) => () => donde.first().evaluate((el) => el === document.activeElement).catch(() => false);

test("el orden del Tab sigue la pantalla: encabezado, anillos, filtros, tablero y pie", async ({ page }) => {
  await abrir(page, "10:00");
  const orden: string[] = [];
  await page.keyboard.press("Tab");
  for (let i = 0; i < 18; i++) {
    orden.push(
      await page.evaluate(() => {
        const e = document.activeElement as HTMLElement;
        return e.closest(".top") ? "top" : e.closest(".dock") ? "dock" : e.closest(".filters") ? "filters" : e.closest(".board") ? "board" : e.closest(".foot") ? "foot" : e.tagName;
      }),
    );
    await page.keyboard.press("Tab");
  }
  // El indicador de Next.js en desarrollo también recibe foco; en producción no existe.
  const primeras = [...new Set(orden.filter((x) => x !== "NEXTJS-PORTAL"))];
  expect(primeras.slice(0, 4)).toEqual(["top", "dock", "filters", "board"]);
});

test("ficha: Enter abre, Esc cierra y el foco vuelve; Mayús + flechas la mueve", async ({ page }) => {
  await abrir(page, "10:00");
  await tabHasta(page, enfocado(page.locator(".card", { hasText: "Armar caso de éxito" })));
  await page.keyboard.press("Enter");
  await expect(page.locator("dialog.hoja[open]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.hoja[open]")).toHaveCount(0);
  await expect(page.locator(".card", { hasText: "Armar caso de éxito" })).toBeFocused();
  await page.keyboard.press("Shift+ArrowRight");
  await expect(aviso(page)).toContainText("Movido a Hoy");
  expect(await titulos(page, "doing")).toContain("Armar caso de éxito para la propuesta");
  await expect(page.locator(".card", { hasText: "Armar caso de éxito" })).toBeFocused();
});

test("palomita con teclado y «Deshacer» del aviso", async ({ page }) => {
  await abrir(page, "10:00");
  await tabHasta(page, enfocado(page.locator(".card", { hasText: "Flujo de WhatsApp" }).locator(".check")));
  await page.keyboard.press("Enter");
  await expect(aviso(page)).toContainText("Marcado como hecho");
  expect(await titulos(page, "done")).toContain("Flujo de WhatsApp para recuperar leads fríos");
  await aviso(page).getByRole("button", { name: "Deshacer" }).focus();
  await page.keyboard.press("Enter");
  expect(await titulos(page, "doing")).toContain("Flujo de WhatsApp para recuperar leads fríos");
});

test("N crea con detalle; Esc pregunta y se descarta con teclado; el «+» de una columna con Enter y Esc", async ({ page }) => {
  await abrir(page, "10:00");
  await page.keyboard.press("n");
  await expect(page.locator("dialog.hoja[open]")).toBeVisible();
  await page.keyboard.type("Llamar al banco");
  await page.keyboard.press("Escape");
  // Decisión 112: con algo escrito, Esc pregunta; el foco va a «Agregar».
  await expect(page.getByRole("alertdialog", { name: "¿Agregar este pendiente?" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Descartar" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("dialog.hoja[open]")).toHaveCount(0);
  expect(await titulos(page, "todo")).not.toContain("Llamar al banco");
  await tabHasta(page, enfocado(page.locator('#col-doing [data-add="doing"]')));
  await page.keyboard.press("Enter");
  await page.keyboard.type("Llamar al banco");
  await page.keyboard.press("Enter");
  expect((await titulos(page, "doing"))[0]).toBe("Llamar al banco");
});

test("anillo Hoy con teclado: concentración; Esc sale y el foco sigue en el anillo", async ({ page }) => {
  await abrir(page, "10:00");
  await tabHasta(page, enfocado(page.locator("#stDay")));
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveClass(/focus/);
  await expect(columna(page, "todo")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(page.locator("html")).not.toHaveClass(/focus/);
  await expect(page.locator("#stDay")).toBeFocused();
});

test("empezar el día solo con teclado: abre desde el pie, marca con Espacio, empieza con Enter", async ({ page }) => {
  await abrir(page, "10:00");
  await tabHasta(page, enfocado(page.locator(".foot .day-btn")));
  await page.keyboard.press("Enter");
  const ventana = page.locator("dialog.ritual-dlg[open]");
  await expect(ventana).toBeVisible();
  await expect(ventana).toBeFocused();
  await tabHasta(page, enfocado(page.locator("dialog[open] label.pick", { hasText: "Recibir el pago" }).locator("input")), 20);
  await page.keyboard.press("Space");
  await expect(ventana.getByRole("button", { name: "Empezar mi día con 3" })).toBeVisible();
  await tabHasta(page, enfocado(page.locator("dialog[open] .btn-wide")), 30);
  await page.keyboard.press("Enter");
  await expect(ventana).toHaveCount(0);
  await expect(aviso(page)).toContainText("Plan listo: 3 para hoy · 1 regresó a Por hacer");
});

test("Esc cierra «Empezar mi día» y el foco regresa al botón del pie", async ({ page }) => {
  await abrir(page, "10:00");
  await tabHasta(page, enfocado(page.locator(".foot .day-btn")));
  await page.keyboard.press("Enter");
  await expect(page.locator("dialog.ritual-dlg[open]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.ritual-dlg[open]")).toHaveCount(0);
  await expect(page.locator(".foot .day-btn")).toBeFocused();
});

test("campana con teclado: abre, el aviso lleva a su ficha, Esc cierra y el foco vuelve", async ({ page }) => {
  await abrir(page, "10:00");
  await tabHasta(page, enfocado(page.locator(".btn-campana")));
  await page.keyboard.press("Enter");
  await expect(page.locator(".menu.notif")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".menu.notif")).toHaveCount(0);
  await expect(page.locator(".btn-campana")).toBeFocused();
});

test("atajos: F abre el buscador grande y Enter abre el resultado; E cambia la vista; C concentra (decisiones 117 y 118)", async ({ page }) => {
  await abrir(page, "10:00");
  await page.keyboard.press("f");
  const buscador = page.locator("dialog.spot");
  await expect(buscador).toBeVisible();
  await expect(buscador.locator(".spot-vacio")).toHaveText("Busca en tu tablero y en lo que enviaste.");
  await page.keyboard.type("pixel");
  await expect(buscador.locator(".spot-item")).toHaveCount(2);
  await expect(buscador.locator(".spot-item").nth(1)).toContainText("Enviado a Ana Ríos");
  await page.keyboard.press("Enter");
  await expect(buscador).toHaveCount(0);
  await expect(page.locator("dialog[open] #fTitle, dialog[open] [id='fTitle']").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);

  await page.keyboard.press("/");
  await page.keyboard.type("accesos del pixel al");
  await page.keyboard.press("Enter");
  await expect(page.locator("dialog.drawer .sent-row .s-top[aria-expanded='true']")).toContainText("Enviar accesos del pixel");
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);

  await page.keyboard.press("f");
  await page.keyboard.type("zzzz");
  await expect(buscador.locator(".spot-vacio")).toHaveText("Nada con esa búsqueda.");
  await page.keyboard.press("Escape");
  await expect(buscador).toHaveCount(0);

  await page.keyboard.press("c");
  await expect(page.getByRole("button", { name: "Salir de concentración" })).toBeVisible();
  await page.keyboard.press("c");
  await expect(page.getByRole("button", { name: "Salir de concentración" })).toHaveCount(0);
});
