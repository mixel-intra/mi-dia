// Fase 3 en escritorio (1280 px): último estatus con historial, avance, búsqueda y filtros con
// pastillas, y vista compacta. Casos de docs/02-reglas-de-negocio.md, secciones 6, 7, 14 y 15.

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, aviso, columna, ficha, titulos } from "./ayudas";

test.beforeEach(async ({ page }) => {
  await abrirTablero(page);
});

const hoja = (page: Page) => page.locator("dialog.hoja[open]");

async function abrir(page: Page, titulo: string) {
  await ficha(page, titulo).click();
  await expect(hoja(page)).toBeVisible();
}

async function listo(page: Page) {
  await page.keyboard.press("Escape"); // en escritorio ya no hay palomita (decisión 187)
  await expect(hoja(page)).toHaveCount(0);
}

test("estatus «A» → «B»: la ficha muestra «B»; historial B, A; vacío no cambia nada", async ({ page }) => {
  const titulo = "Agendar sesión de fotos del equipo";
  await abrir(page, titulo);
  await expect(hoja(page).locator(".cur")).toHaveCount(0);
  await hoja(page).getByLabel("Estatus", { exact: true }).fill("A");
  await page.keyboard.press("Enter"); // Enter guarda y cierra
  await expect(hoja(page)).toHaveCount(0);
  await expect(ficha(page, titulo).locator(".last")).toHaveText("A");

  await abrir(page, titulo);
  await expect(hoja(page).locator(".cur .f-label")).toHaveText("Estatus");
  await expect(hoja(page).locator(".cur p")).toHaveText("A");
  await expect(hoja(page).locator(".cur small")).toHaveText("hoy 10:00 a.m.");
  await hoja(page).getByLabel("Actualizar estatus").fill("B");
  await page.keyboard.press("Enter");
  await expect(ficha(page, titulo).locator(".last")).toHaveText("B");

  // Guardar con el campo vacío no cambia nada.
  await abrir(page, titulo);
  await listo(page);
  await expect(ficha(page, titulo).locator(".last")).toHaveText("B");

  await abrir(page, titulo);
  await hoja(page).locator(".more > summary").click();
  await hoja(page).getByText("Historial (2)").click();
  await expect(hoja(page).locator(".hist-row span:first-child")).toHaveText(["B", "A"]);
  await expect(hoja(page).locator(".hist-row span:last-child").first()).toHaveText("Por hacer · hoy 10:00 a.m.");
});

test("el historial que ya traía la ficha, con su columna y su hora", async ({ page }) => {
  await abrir(page, "Contrato de iguala: revisión legal");
  await expect(hoja(page).locator(".cur p")).toHaveText("En espera del abogado del cliente");
  await hoja(page).locator(".more > summary").click();
  await hoja(page).getByText("Historial (2)").click();
  await expect(hoja(page).locator(".hist-row")).toHaveText([
    "En espera del abogado del clienteRevisión · 29 nov",
    "Enviado a revisión legalRevisión · 27 nov",
  ]);
});

test("avance: agregar, soltar en 37 → 35, en 38 → 40; la ficha muestra la barra", async ({ page }) => {
  const titulo = "Agendar sesión de fotos del equipo";
  await abrir(page, titulo);
  await expect(hoja(page).locator(".prog")).toHaveCount(0);
  await hoja(page).locator(".more > summary").click();
  await hoja(page).getByRole("button", { name: "Agregar avance (%)" }).click();
  const barra = hoja(page).getByRole("slider", { name: "Avance" });
  await expect(barra).toBeFocused();
  await expect(hoja(page).locator(".prog output")).toHaveText("0%");

  await barra.fill("37");
  await expect(hoja(page).locator(".prog output")).toHaveText("35%");
  await listo(page);
  await expect(ficha(page, titulo).locator(".pbar")).toHaveAttribute("aria-label", "Avance 35%");
  await expect(aviso(page)).toContainText("Avance: 35%");

  await abrir(page, titulo);
  await hoja(page).getByRole("slider", { name: "Avance" }).fill("38");
  await expect(hoja(page).locator(".prog output")).toHaveText("40%");
  // Con teclado, de 5 en 5.
  await hoja(page).getByRole("slider", { name: "Avance" }).press("ArrowRight");
  await expect(hoja(page).locator(".prog output")).toHaveText("45%");
  await listo(page);
  await expect(ficha(page, titulo).locator(".pbar span")).toHaveText("45%");

  await abrir(page, titulo);
  await hoja(page).locator(".more > summary").click();
  await hoja(page).getByText("Historial (2)").click();
  await expect(hoja(page).locator(".hist-row span:first-child")).toHaveText(["Avance 45%", "Avance 35%"]);

  // «Quitar» elimina el avance.
  await hoja(page).getByRole("button", { name: "Quitar", exact: true }).click();
  await expect(hoja(page).getByRole("button", { name: "Agregar avance (%)" })).toBeFocused();
  await listo(page);
  await expect(ficha(page, titulo).locator(".pbar")).toHaveCount(0);
});

test("100% → la ficha pasa a Hecho; Deshacer la regresa a Hoy con su avance", async ({ page }) => {
  const titulo = "Creativos de la campaña de diciembre";
  await abrir(page, titulo);
  await hoja(page).getByRole("slider", { name: "Avance" }).fill("100");
  await listo(page);
  await expect(columna(page, "done").locator(".card").first()).toContainText(titulo);
  await expect(ficha(page, titulo).locator(".pbar")).toHaveCount(0); // en Hecho no se muestra
  await expect(aviso(page)).toContainText("Marcado como hecho");

  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect.poll(() => titulos(page, "doing")).toContain(titulo);
  await expect(ficha(page, titulo).locator(".pbar span")).toHaveText("100%");
});

test("filtros: Ventas + Marketing → cualquiera; Ventas + Vencidos → ambas; sin grupo Prioridad; pastillas, conteo y Limpiar", async ({ page }) => {
  await page.locator(".filters").getByRole("button", { name: "Filtros" }).click();
  const hojaFiltros = page.locator("dialog.hoja-filtros[open]");
  await hojaFiltros.locator("label.chip", { hasText: "Ventas" }).click();
  await hojaFiltros.locator("label.chip", { hasText: "Marketing" }).click();
  await expect(hojaFiltros.getByRole("button", { name: "Ver 8 de 15" })).toBeVisible();
  await hojaFiltros.getByRole("button", { name: "Ver 8 de 15" }).click();

  await expect(page.locator(".filters .pill")).toHaveText(["Ventas", "Marketing"]);
  await expect(page.locator(".filters .f-count")).toHaveText("8 de 15");
  await expect(page.locator(".filters .f-btn .n")).toHaveText("2");
  await expect(columna(page, "doing").locator(".count")).toHaveText("1/4");
  await expect.poll(() => titulos(page, "doing")).toEqual(["Creativos de la campaña de diciembre"]);

  // Quitar Marketing con su pastilla y agregar «Próximos 7 días»: solo las que cumplen ambas.
  // Ya no hay grupo Prioridad (paquete 1, punto 15): los grupos son Enviado por, Fecha y Etiqueta.
  await page.getByRole("button", { name: "Quitar filtro: Marketing" }).click();
  await page.locator(".filters").getByRole("button", { name: "Filtros" }).click();
  await expect(hojaFiltros.locator(".fs-groups legend")).toHaveText(["Enviado por", "Fecha", "Etiqueta"]);
  await expect(hojaFiltros.locator("label.chip", { hasText: /^(Alta|Media|Baja)$/ })).toHaveCount(0);
  await hojaFiltros.locator("label.chip", { hasText: "Próximos 7 días" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".filters .pill")).toHaveText(["Próximos 7 días", "Ventas"]);
  await expect.poll(() => titulos(page, "inbox")).toEqual(["Revisar la propuesta del hotel boutique antes de mandarla"]);
  await expect.poll(() => titulos(page, "todo")).toEqual(["Armar caso de éxito para la propuesta"]);
  await expect(columna(page, "doing").locator(".empty")).toHaveText("Nada con este filtro.");

  await page.locator(".filters").getByRole("button", { name: "Limpiar" }).click();
  await expect(page.locator(".filters .pill")).toHaveCount(0);
  await expect(page.locator(".filters .f-count")).toHaveCount(0);
  await expect(page.locator(".card")).toHaveCount(15);
});

test("buscar «facturacion» encuentra «Facturación»; también por notas y por remitente", async ({ page }) => {
  await columna(page, "todo").getByRole("button", { name: "Nuevo pendiente en Por hacer" }).click();
  await page.keyboard.type("Facturación de diciembre");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");

  const buscar = page.locator(".filters").getByRole("searchbox", { name: "Buscar pendientes" });
  await buscar.fill("facturacion");
  await expect(page.locator(".card .title")).toHaveText(["Facturación de diciembre"]);
  await expect(page.locator(".filters .f-count")).toHaveText("1 de 16");
  await expect(page.locator(".filters .pill-q")).toHaveCount(1);

  await buscar.fill("ultima llamada"); // en las notas
  await expect(page.locator(".card .title")).toHaveText(["Flujo de WhatsApp para recuperar leads fríos"]);
  await buscar.fill("diego"); // el remitente
  await expect(page.locator(".card .title")).toHaveText(["Aprobar el presupuesto de pauta de diciembre"]);
  await buscar.press("Escape");
  await expect(page.locator(".card")).toHaveCount(16);
});

test("lo nuevo hereda el filtro; si aun así se oculta, el aviso ofrece «Ver todo»", async ({ page }) => {
  await page.locator(".filters").getByRole("button", { name: "Filtros" }).click();
  await page.locator("dialog.hoja-filtros label.chip", { hasText: "Ventas" }).click();
  await page.keyboard.press("Escape");

  await columna(page, "doing").getByRole("button", { name: "Nuevo pendiente en Hoy" }).click();
  await page.keyboard.type("Llamar al banco");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(ficha(page, "Llamar al banco").locator(".tag")).toHaveText("Ventas");

  const buscar = page.locator(".filters").getByRole("searchbox", { name: "Buscar pendientes" });
  await buscar.fill("contrato");
  await columna(page, "doing").getByRole("button", { name: "Nuevo pendiente en Hoy" }).click();
  await page.keyboard.type("Pagar la renta");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(aviso(page)).toContainText("Agregado, pero el filtro lo oculta");
  await aviso(page).getByRole("button", { name: "Ver todo" }).click();
  await expect(page.locator(".filters .pill")).toHaveCount(0);
  await expect(ficha(page, "Pagar la renta")).toBeVisible();
});

test("Mayús + flechas se mueve entre lo que se ve con el filtro", async ({ page }) => {
  await page.locator(".filters").getByRole("searchbox", { name: "Buscar pendientes" }).fill("propuesta");
  await expect.poll(() => titulos(page, "todo")).toEqual(["Armar caso de éxito para la propuesta"]);
  await ficha(page, "Armar caso de éxito para la propuesta").focus();
  await page.keyboard.press("Shift+ArrowRight");
  await expect.poll(() => titulos(page, "doing")).toEqual(["Armar caso de éxito para la propuesta"]);
  await page.locator(".filters").getByRole("button", { name: "Limpiar" }).click();
  await expect.poll(() => titulos(page, "doing")).toContain("Armar caso de éxito para la propuesta");
});

test("vista compacta: el título y solo lo que pide actuar; se alterna con el icono", async ({ page }) => {
  const boton = page.locator(".btn-vista");
  await expect(boton).toHaveAttribute("title", "Vista expandida · cambiar a vista compacta");
  await expect(ficha(page, "Recibir el pago de la factura de noviembre").locator(".last")).toBeVisible();

  await boton.click();
  await expect(page.locator("#board")).toHaveClass(/compact/);
  await expect(boton).toHaveAttribute("title", "Vista compacta · cambiar a vista expandida");
  // El estatus y la etiqueta se ocultan; lo vencido, la barra de avance y «De Ana» se quedan.
  await expect(ficha(page, "Recibir el pago de la factura de noviembre").locator(".last")).toBeHidden();
  await expect(ficha(page, "Recibir el pago de la factura de noviembre").locator(".meta")).toBeHidden();
  await expect(ficha(page, "Onboarding de cliente nuevo: accesos y pixel").locator(".due")).toHaveText("Venció ayer");
  await expect(ficha(page, "Creativos de la campaña de diciembre").locator(".pbar")).toBeVisible();
  await expect(ficha(page, "Revisar la propuesta del hotel boutique antes de mandarla").locator(".from-txt")).toHaveText("De Ana");

  await boton.click();
  await expect(page.locator("#board")).not.toHaveClass(/compact/);
  await expect(ficha(page, "Recibir el pago de la factura de noviembre").locator(".last")).toBeVisible();
});
