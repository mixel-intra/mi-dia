// Pulido después del paquete 2 en teléfono (docs/02, sección 23; decisiones 168 a 170).
// Contra /prueba; «hoy» es el martes 1 de diciembre de 2026.

import { expect, test } from "@playwright/test";
import { abrirTablero, aviso, ficha } from "./ayudas";

test("la columna no tiene marco, queda alineada con el título y asoma la siguiente", async ({ page }) => {
  await abrirTablero(page);
  const ancho = page.viewportSize()!.width;
  expect(await page.locator("#col-inbox").evaluate((c) => getComputedStyle(c, "::before").display)).toBe("none");
  const titulo = (await page.locator(".col-switch").boundingBox())!;
  const primera = (await page.locator("#col-inbox .card").first().boundingBox())!;
  expect(Math.abs(primera.x - titulo.x)).toBeLessThanOrEqual(1);
  const siguiente = (await page.locator("#col-todo .card").first().boundingBox())!;
  expect(siguiente.x).toBeGreaterThan(primera.x + primera.width);
  expect(siguiente.x).toBeLessThan(ancho - 16); // se asoma al menos 16 px

  // Al cambiar de columna desde el título, la nueva también queda bajo el título.
  await page.locator(".col-switch").click();
  await page.locator(".col-menu button", { hasText: "Hoy" }).click();
  await expect(page.locator(".col-switch")).toContainText("Hoy");
  await expect.poll(async () => Math.round((await page.locator("#col-doing .card").first().boundingBox())!.x)).toBe(Math.round(titulo.x));
});

test("Enviados tiene su icono arriba, con un punto azul cuando algo me toca", async ({ page }) => {
  await abrirTablero(page, "?visto");
  const boton = page.locator(".btn-enviados");
  await expect(boton).toBeVisible();
  await expect(boton.locator(".lbl")).toBeHidden();
  await expect(boton.locator(".badge")).toBeVisible();
  await boton.click();
  await expect(page.locator("dialog.drawer[open] #sentTitle")).toHaveText("Enviados");
});

test("mi foto lleva el anillo del avance de hoy y el menú abre con «Cómo vas»", async ({ page }) => {
  await abrirTablero(page, "?dia=empezado");
  const boton = page.locator(".btn-perfil");
  await expect(boton.locator(".menu-face")).toBeVisible();
  const avance = await boton.evaluate((b) => b.style.getPropertyValue("--avance"));
  expect(avance).toMatch(/^\d+%$/);
  expect(await boton.evaluate((b) => getComputedStyle(b, "::before").backgroundImage)).toContain("conic-gradient");
  await boton.click();
  const como = page.locator(".menu-perfil .como-vas");
  await expect(como.locator(".cv-h")).toHaveText("Cómo vas");
  await expect(como.locator("b")).toHaveText(/^\d+ de \d+ hoy$/);
  await expect(como.locator("small")).toHaveText(/^Racha de \d+ días?$/);
});

test("crear desde el «+»: una tarjeta arriba que dice qué es, con Cancelar y Agregar; «Más detalles» la abre completa ahí mismo", async ({ page }) => {
  await abrirTablero(page);
  await page.locator("button.fab").click();
  const hoja = page.locator("dialog.hoja.ficha[open]");
  await expect(hoja).toHaveClass(/corta/);
  await expect(hoja.getByPlaceholder("¿Qué hay que hacer?")).toBeFocused();
  for (const fuera of [".to-wrap", "details.more"]) await expect(hoja.locator(fuera), fuera).toBeHidden();
  await expect(hoja.locator(".kicker")).toHaveText("Nuevo en Por hacer");
  await expect(hoja.getByRole("button", { name: "Cancelar" })).toBeVisible();
  // Arriba de la pantalla, lejos del teclado: nunca pasa de la mitad.
  await expect.poll(async () => {
    const c = (await hoja.boundingBox())!;
    return c.y < 40 && c.y + c.height < page.viewportSize()!.height / 2;
  }).toBe(true);
  // Viendo Recibidos nace en Por hacer; un toque la manda a Hoy.
  const donde = hoja.getByRole("group", { name: "Dónde va" });
  await expect(donde.getByRole("button", { name: "Por hacer" })).toHaveAttribute("aria-pressed", "true");
  await donde.getByRole("button", { name: "Hoy" }).click();
  await hoja.getByPlaceholder("¿Qué hay que hacer?").fill("Llamar al contador");
  await hoja.getByRole("button", { name: "Agregar" }).click();
  await expect(aviso(page)).toContainText("Agregado a Hoy");
  await expect(page.locator("#col-doing").locator(".card", { hasText: "Llamar al contador" })).toHaveCount(1);

  // «Más detalles» conserva lo escrito y abre el formulario de siempre ahí mismo, arriba (decisión 179).
  await page.locator("button.fab").click();
  await hoja.getByPlaceholder("¿Qué hay que hacer?").fill("Con detalles");
  // Ya quieta (entra con una animación corta).
  await expect.poll(async () => Math.round((await hoja.boundingBox())!.y)).toBe(10);
  const antes = (await hoja.boundingBox())!;
  await hoja.getByRole("button", { name: "Más detalles" }).click();
  await expect(hoja).not.toHaveClass(/corta/);
  await expect(hoja).toHaveClass(/arriba/);
  const despues = (await hoja.boundingBox())!;
  expect(Math.round(despues.y)).toBe(Math.round(antes.y)); // no brinca abajo
  expect(despues.height).toBeGreaterThan(antes.height);
  expect(despues.y + despues.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  await expect(hoja.getByLabel("Título")).toHaveValue("Con detalles");
  await expect(hoja.locator("#fTo")).toBeVisible();
  await hoja.getByRole("button", { name: "Agregar" }).click();
  await expect(ficha(page, "Con detalles")).toHaveCount(1);
});

test("la lupa de abajo abre el buscador a pantalla completa; «Cancelar» lo cierra y un resultado lleva a la ficha", async ({ page }) => {
  await abrirTablero(page);
  // El indicador de desarrollo de Next vive en esa misma esquina y taparía la lupa; en producción no existe.
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  const lupa = page.getByRole("button", { name: "Buscar", exact: true });
  const vista = page.viewportSize()!;
  const cajaLupa = (await lupa.boundingBox())!;
  const mas = (await page.locator("button.fab").boundingBox())!;
  expect(cajaLupa.x).toBeLessThan(vista.width / 2); // a la izquierda, frente al «+»
  expect(Math.round(cajaLupa.y)).toBe(Math.round(mas.y));
  await lupa.click();
  const buscador = page.locator("dialog.find[open]");
  await expect(buscador.getByPlaceholder("Buscar un pendiente")).toBeFocused();
  await expect.poll(async () => {
    const c = (await buscador.boundingBox())!;
    return [Math.round(c.x), Math.round(c.y), Math.round(c.width), Math.round(c.height)];
  }).toEqual([0, 0, vista.width, vista.height]);
  await expect(buscador.locator("kbd")).toBeHidden();
  await buscador.getByRole("button", { name: "Cancelar" }).click();
  await expect(buscador).toHaveCount(0);

  await lupa.click();
  await buscador.getByPlaceholder("Buscar un pendiente").fill("whatsapp");
  await buscador.locator(".find-row", { hasText: "Flujo de WhatsApp" }).first().click();
  await expect(page.locator("dialog.hoja.ficha[open] .f-title")).toHaveValue(/Flujo de WhatsApp/);
});
