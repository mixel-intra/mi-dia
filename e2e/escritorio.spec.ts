// Mover, palomear, deshacer y archivar en escritorio (1280 px): docs/02, secciones 1 y 2.

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, alFinalDe, arrastrarConRaton, aviso, columna, ficha, tableroCompleto, titulos } from "./ayudas";

test.beforeEach(async ({ page }) => {
  await abrirTablero(page, "?nuevo");
});

test("cinco columnas con su conteo; vacías, Recibidos no sale", async ({ page }) => {
  const nombres = page.locator(".column h2");
  await expect(nombres).toHaveText(["Recibidos", "Por hacer", "Hoy", "En revisión", "Hecho"]);
  await expect(columna(page, "todo").locator(".count")).toHaveText("4");
  await expect(columna(page, "done").locator(".count")).toHaveText("3");
  await expect(ficha(page, "Onboarding de cliente nuevo")).toContainText("Era para ayer");

  await abrirTablero(page, "?nuevo&vacio");
  await expect(nombres).toHaveText(["Por hacer", "Hoy", "En revisión", "Hecho"]);
  await expect(page.locator(".card")).toHaveCount(0);
});

test("palomita en Hoy → Hecho arriba; otra vez → regresa a Hoy; Deshacer deja todo igual", async ({ page }) => {
  const antes = await tableroCompleto(page);
  const titulo = "Recibir el pago de la factura de noviembre";
  await ficha(page, titulo).getByRole("button", { name: "Marcar como hecho" }).click();
  expect((await titulos(page, "done"))[0]).toBe(titulo);
  await expect(ficha(page, titulo)).toHaveClass(/is-done/);
  await expect(aviso(page)).toContainText("Marcado como hecho");

  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect.poll(() => tableroCompleto(page)).toEqual(antes);

  await ficha(page, titulo).getByRole("button", { name: "Marcar como hecho" }).click();
  await ficha(page, titulo).getByRole("button", { name: "Regresar a pendiente" }).click();
  expect((await titulos(page, "doing"))[0]).toBe(titulo);
  await expect(aviso(page)).toContainText("Regresó a Hoy");
});

test("ficha de Recibidos marcada y desmarcada regresa a Por hacer", async ({ page }) => {
  const titulo = "Aprobar el presupuesto de pauta de diciembre";
  await ficha(page, titulo).getByRole("button", { name: "Marcar como hecho" }).click();
  await ficha(page, titulo).getByRole("button", { name: "Regresar a pendiente" }).click();
  expect((await titulos(page, "todo"))[0]).toBe(titulo);
  expect(await titulos(page, "inbox")).not.toContain(titulo);
});

test("arrastrar con ratón a otra columna, con aviso y Deshacer", async ({ page }) => {
  const antes = await tableroCompleto(page);
  const destino = await alFinalDe(page, "review");
  await arrastrarConRaton(page, ficha(page, "Definir oferta de enero"), destino.x, destino.y);
  expect(await titulos(page, "review")).toEqual([...antes.review, "Definir oferta de enero: garantía y bonos"]);
  await expect(aviso(page)).toContainText("Movido a En revisión");
  await expect(columna(page, "review").locator(".count")).toHaveText("3");
  await expect(ficha(page, "Definir oferta de enero")).toBeFocused();

  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect.poll(() => tableroCompleto(page)).toEqual(antes);
});

test("arrastrar dentro de la misma columna la reacomoda", async ({ page }) => {
  const primera = (await ficha(page, "Armar caso de éxito").boundingBox())!;
  await arrastrarConRaton(page, ficha(page, "Agendar sesión de fotos"), primera.x + primera.width / 2, primera.y + 10);
  expect((await titulos(page, "todo"))[0]).toBe("Agendar sesión de fotos del equipo");
  await expect(aviso(page)).toHaveCount(0); // reacomodar no cambia de estado: sin aviso
});

test("Recibidos no recibe fichas arrastradas", async ({ page }) => {
  const antes = await tableroCompleto(page);
  const recibidos = (await columna(page, "inbox").boundingBox())!;
  await arrastrarConRaton(page, ficha(page, "Cotizar licencias de CRM"), recibidos.x + recibidos.width / 2, recibidos.y + 200);
  expect(await titulos(page, "inbox")).toEqual(antes.inbox);
});

test("Esc cancela el arrastre", async ({ page }) => {
  const antes = await tableroCompleto(page);
  const origen = ficha(page, "Contrato de iguala");
  const caja = (await origen.boundingBox())!;
  await page.mouse.move(caja.x + caja.width / 2, caja.y + 20);
  await page.mouse.down();
  await page.mouse.move(caja.x + caja.width / 2 + 10, caja.y + 30, { steps: 3 });
  const destino = await alFinalDe(page, "todo");
  await page.mouse.move(destino.x, destino.y, { steps: 10 });
  await expect(columna(page, "todo")).toHaveClass(/is-target/);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(page.locator(".ghost")).toHaveCount(0);
  expect(await tableroCompleto(page)).toEqual(antes);
});

test("el aviso se va solo a los 5 segundos", async ({ page }) => {
  await ficha(page, "Contrato de iguala").getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(aviso(page)).toBeVisible();
  await expect(aviso(page)).toHaveCount(0, { timeout: 7000 });
});

test("con el teclado: Mayús + flechas mueve y lo anuncia; Mayús + ← en Por hacer no hace nada", async ({ page }) => {
  const antes = await tableroCompleto(page);
  const f = ficha(page, "Definir oferta de enero");
  await f.focus();
  await page.keyboard.press("Shift+ArrowLeft");
  expect(await tableroCompleto(page)).toEqual(antes);

  await page.keyboard.press("Shift+ArrowRight");
  expect(await titulos(page, "doing")).toContain("Definir oferta de enero: garantía y bonos");
  await expect(f).toBeFocused();
  await expect(page.locator(".sr-only[aria-live=assertive]")).toContainText("Definir oferta de enero: garantía y bonos: Hoy, posición 2 de 5");
  await page.keyboard.press("Shift+ArrowUp");
  expect((await titulos(page, "doing"))[0]).toBe("Definir oferta de enero: garantía y bonos");
});

test("con el avance en 100 pasa a Hecho; Deshacer la regresa a Hoy", async ({ page }) => {
  const f = ficha(page, "Flujo de WhatsApp");
  await f.click();
  await page.locator(".n-panel").getByRole("button", { name: /^Más detalles/ }).click();
  await page.locator(".n-panel").getByLabel("Avance", { exact: true }).focus();
  await page.keyboard.press("End");
  await expect(columna(page, "done")).toContainText("Flujo de WhatsApp");
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(columna(page, "doing")).toContainText("Flujo de WhatsApp");
});

test("la caja de Hecho archiva todo menos lo de hoy, con Deshacer; si no hay nada, lo dice", async ({ page }) => {
  const antes = await titulos(page, "done");
  expect(antes).toHaveLength(3);
  const caja = columna(page, "done").getByRole("button", { name: "Archivar lo hecho" });
  await caja.click();
  await expect.poll(() => titulos(page, "done")).toEqual(["Conciliar pagos de noviembre"]);
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect.poll(() => titulos(page, "done")).toEqual(antes);
  await caja.click();
  await expect.poll(() => titulos(page, "done")).toHaveLength(1);
  await caja.click();
  await expect(aviso(page)).toContainText("Nada que archivar");
});

test("lo que cierro y pide visto bueno queda en espera y no se archiva", async ({ page }) => {
  await abrirTablero(page, "?nuevo&espera");
  const f = ficha(page, "Aprobar el presupuesto de pauta");
  await f.getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(columna(page, "done")).toContainText("Aprobar el presupuesto de pauta");
  await expect(f).toContainText("lo está revisando");
  await columna(page, "done").getByRole("button", { name: "Archivar lo hecho" }).click();
  await expect(aviso(page)).toContainText("Se archivaron 2");
  await expect(f).toBeVisible();
});

test("una recibida que urge deja de urgir al moverla", async ({ page }) => {
  const f = ficha(page, "Aprobar el presupuesto de pauta");
  await expect(f.locator(".n-meta")).toContainText("De Diego");
  await expect(f.locator(".n-meta")).toContainText("Urge");
  await f.focus();
  await page.keyboard.press("Shift+ArrowRight");
  await expect(columna(page, "todo")).toContainText("Aprobar el presupuesto de pauta");
  await expect(f.locator(".n-meta")).not.toContainText("Urge");
  await expect(f.locator(".n-meta")).toContainText("De Diego");
});

test("con un filtro puesto, lo que creo lleva esa etiqueta y queda a la vista", async ({ page }) => {
  await page.locator(".n-filtrar").click();
  await page.locator(".n-pop [role^=menuitem]", { hasText: "Finanzas" }).click();
  await page.keyboard.press("n");
  await page.keyboard.type("Pagar la luz");
  await page.keyboard.press("Enter");
  await expect(ficha(page, "Pagar la luz")).toContainText("Finanzas");
});

/** ¿El lienzo del confeti tiene algo pintado? */
const hayConfeti = (page: Page) =>
  page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>("canvas.confeti");
    return Boolean(c?.getContext("2d")!.getImageData(0, 0, c.width, c.height).data.some((v) => v > 0));
  });

test("la palomita suelta confeti; con movimiento reducido, no", async ({ page }) => {
  await ficha(page, "Contrato de iguala").getByRole("button", { name: "Marcar como hecho" }).click();
  await expect.poll(() => hayConfeti(page)).toBe(true);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await abrirTablero(page, "?nuevo");
  await ficha(page, "Contrato de iguala").getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(aviso(page)).toContainText("Marcado como hecho");
  await page.waitForTimeout(300);
  expect(await hayConfeti(page)).toBe(false);
});
