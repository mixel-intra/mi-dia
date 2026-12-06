// El tablero en escritorio (1280 px): casos de docs/02, secciones 1 y 2, en el navegador.

import { expect, test } from "@playwright/test";
import { abrirTablero, alFinalDe, arrastrarConRaton, aviso, columna, ficha, tableroCompleto, titulos } from "./ayudas";

test.beforeEach(async ({ page }) => {
  await abrirTablero(page);
});

test("cinco columnas fijas con su conteo", async ({ page }) => {
  await expect(page.locator(".column:not(.is-hidden) .col-head h2")).toHaveText(["Recibidos", "Por hacer", "Hoy", "En revisión", "Hecho"]);
  await expect(columna(page, "todo").locator(".count")).toHaveText("4");
  await expect(columna(page, "done").locator(".count")).toHaveText("3");
  await expect(columna(page, "inbox").locator(".col-add")).toHaveCount(0); // Recibidos no tiene «+»
  await expect(page.locator(".eyebrow .fecha-larga")).toHaveText("martes, 1 de diciembre");
  await expect(ficha(page, "Onboarding de cliente nuevo").locator(".due")).toHaveText("Venció ayer");
});

test("Recibidos vacío se oculta", async ({ page }) => {
  await abrirTablero(page, "?vacio");
  await expect(columna(page, "inbox")).toBeHidden();
  await expect(columna(page, "todo").locator(".empty")).toHaveText("Sin pendientes.");
  await expect(columna(page, "done").locator(".empty")).toHaveText("Lo que termines aparece aquí.");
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

test("teclado: Mayús + flechas mueve; Mayús + ← en Por hacer no hace nada; Enter abre", async ({ page }) => {
  const antes = await tableroCompleto(page);
  const f = ficha(page, "Definir oferta de enero");
  await f.focus();
  await page.keyboard.press("Shift+ArrowLeft");
  expect(await tableroCompleto(page)).toEqual(antes);

  await page.keyboard.press("Shift+ArrowRight");
  expect(await titulos(page, "doing")).toContain("Definir oferta de enero: garantía y bonos");
  await expect(ficha(page, "Definir oferta de enero")).toBeFocused();
  await expect(page.locator(".sr-only[aria-live=assertive]")).toContainText("Definir oferta de enero: garantía y bonos: Hoy, posición 2 de 5");

  await page.keyboard.press("Shift+ArrowUp");
  expect((await titulos(page, "doing"))[0]).toBe("Definir oferta de enero: garantía y bonos");

  await page.keyboard.press("Enter");
  await expect(page.locator("dialog.hoja")).toBeVisible();
  await expect(page.locator("dialog.hoja .kicker")).toHaveText("Hoy");
});

test("«+» en Hoy: Enter guarda arriba, vacío no crea, Esc cancela, salir del campo guarda", async ({ page }) => {
  await columna(page, "doing").getByRole("button", { name: "Nuevo pendiente en Hoy" }).click();
  const campo = columna(page, "doing").locator(".composer textarea");
  await expect(campo).toBeFocused();
  await campo.fill("Llamar   al banco");
  await campo.press("Enter");
  expect((await titulos(page, "doing"))[0]).toBe("Llamar al banco");
  await expect(columna(page, "doing").locator(".count")).toHaveText("5");

  await campo.press("Enter"); // vacío: nada
  await expect(columna(page, "doing").locator(".count")).toHaveText("5");

  await campo.fill("Se cancela");
  await campo.press("Escape");
  await expect(columna(page, "doing").locator(".composer")).toHaveCount(0);
  expect(await titulos(page, "doing")).not.toContain("Se cancela");

  await columna(page, "review").getByRole("button", { name: "Nuevo pendiente en En revisión" }).click();
  await columna(page, "review").locator(".composer textarea").fill("Guardar al salir");
  await page.locator(".top h1").click();
  await expect(columna(page, "review").locator(".composer")).toHaveCount(0);
  expect((await titulos(page, "review"))[0]).toBe("Guardar al salir");
});

test("«Nuevo» crea con detalle; Deshacer lo quita", async ({ page }) => {
  await page.getByRole("button", { name: "Nuevo pendiente", exact: true }).click();
  const hoja = page.locator("dialog.hoja");
  await expect(hoja.getByRole("button", { name: "Agregar" })).toBeVisible();
  await expect(hoja.getByRole("button", { name: "Cancelar" })).toBeVisible();
  // Paquete 1, punto 3: título, «Para» y «Más detalles» cerrado; por defecto va a Por hacer.
  await expect(hoja.locator(".kicker")).toHaveText("Nuevo en Por hacer");
  await expect(hoja.getByLabel("Para")).toHaveValue("");
  await expect(hoja.getByLabel("Notas")).toBeHidden();

  await hoja.getByLabel("Título").fill("Preparar la junta del lunes");
  await hoja.locator(".kicker").click();
  await hoja.locator(".col-pick label", { hasText: "Hoy" }).click();
  await expect(hoja.locator(".kicker")).toHaveText("Nuevo en Hoy");
  await hoja.locator("summary", { hasText: "Más detalles" }).click();
  await hoja.getByLabel("Notas").fill("Llevar números de noviembre");
  await hoja.locator("#fTagIn").fill("ventas");
  await hoja.locator("#fTagIn").press("Enter");
  await expect(hoja.locator("#fTagIn")).toHaveValue("Ventas");
  await hoja.getByRole("button", { name: "Agregar" }).click();

  await expect(hoja).toHaveCount(0);
  expect((await titulos(page, "doing"))[0]).toBe("Preparar la junta del lunes");
  const nueva = ficha(page, "Preparar la junta del lunes");
  await expect(nueva.locator(".tag")).toHaveText("Ventas");
  await expect(aviso(page)).toContainText("Agregado a Hoy");
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(ficha(page, "Preparar la junta del lunes")).toHaveCount(0);
});

test("«Nuevo»: sin título no se crea; Esc pregunta antes de perder lo escrito (decisión 112); N abre la hoja", async ({ page }) => {
  await page.keyboard.press("n");
  const hoja = page.locator("dialog.hoja");
  await expect(hoja).toBeVisible();
  await hoja.getByRole("button", { name: "Agregar" }).click();
  await expect(hoja).toHaveCount(0);
  await expect(columna(page, "todo").locator(".count")).toHaveText("4");

  // Vacía: Esc solo la cierra.
  await page.keyboard.press("n");
  await expect(hoja).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(hoja).toHaveCount(0);

  // Con algo escrito: Esc o clic fuera preguntan; «Seguir editando» regresa con lo escrito.
  await page.keyboard.press("n");
  await hoja.getByLabel("Título").fill("No va");
  await page.keyboard.press("Escape");
  const pregunta = hoja.getByRole("alertdialog", { name: "¿Agregar este pendiente?" });
  await expect(pregunta).toBeVisible();
  await expect(pregunta.getByRole("button", { name: "Agregar" })).toBeFocused();
  await pregunta.getByRole("button", { name: "Seguir editando" }).click();
  await expect(hoja.getByLabel("Título")).toHaveValue("No va");
  await page.mouse.click(10, 790); // fuera de la hoja
  await expect(pregunta).toBeVisible();
  await page.mouse.click(10, 790); // con la pregunta a la vista, clic fuera no hace nada
  await expect(pregunta).toBeVisible();
  await pregunta.getByRole("button", { name: "Descartar" }).click();
  await expect(hoja).toHaveCount(0);
  await expect(ficha(page, "No va")).toHaveCount(0);

  // Con alguien en «Para», la pregunta dice a quién y «Enviar» la envía.
  await page.keyboard.press("n");
  await hoja.getByLabel("Título").fill("Cotizar el salón");
  await hoja.getByLabel("Para").selectOption({ label: "Ana Ríos" });
  await page.mouse.click(10, 790);
  await hoja.getByRole("alertdialog", { name: "¿Enviar a Ana Ríos?" }).getByRole("button", { name: "Enviar" }).click();
  await expect(hoja).toHaveCount(0);
  await expect(aviso(page)).toContainText("Enviado a Ana Ríos");
  await expect(ficha(page, "Cotizar el salón")).toHaveCount(0);
});

test("hoja de la ficha: vista limpia, Más detalles, cambiar título y columna desde su nombre", async ({ page }) => {
  await ficha(page, "Cotizar licencias de CRM").click();
  const hoja = page.locator("dialog.hoja");
  await expect(hoja.locator(".kicker")).toHaveText("Por hacer");
  await expect(hoja.locator(".kicker")).toBeFocused(); // sin palomita en escritorio, el foco va al nombre de la columna
  await expect(hoja.getByLabel("Notas")).toBeHidden(); // «Más detalles» cerrado
  await hoja.locator("summary", { hasText: "Más detalles" }).click();
  await expect(hoja.getByLabel("Notas")).toBeVisible();
  await expect(hoja.getByRole("button", { name: "Eliminar pendiente" })).toBeVisible();

  await hoja.getByLabel("Título").fill("Cotizar licencias de CRM y de correo");
  await hoja.locator(".kicker").click();
  await hoja.locator(".col-pick label", { hasText: "Revisión" }).click();
  await expect(hoja.locator(".kicker")).toHaveText("En revisión");
  await page.keyboard.press("Escape"); // en escritorio ya no hay palomita (decisión 187)
  await expect(hoja).toHaveCount(0);
  expect((await titulos(page, "review"))[0]).toBe("Cotizar licencias de CRM y de correo");
  await expect(aviso(page)).toContainText("Movido a En revisión");

  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  expect(await titulos(page, "todo")).toContain("Cotizar licencias de CRM para 2027");
});

test("eliminar y Deshacer", async ({ page }) => {
  const antes = await tableroCompleto(page);
  await ficha(page, "Agendar sesión de fotos").click();
  const hoja = page.locator("dialog.hoja");
  await hoja.locator("summary").click();
  await hoja.getByRole("button", { name: "Eliminar pendiente" }).click();
  await expect(ficha(page, "Agendar sesión de fotos")).toHaveCount(0);
  await expect(aviso(page)).toContainText("Pendiente eliminado");
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect.poll(() => tableroCompleto(page)).toEqual(antes);
});

test("el aviso se va solo a los 5 segundos", async ({ page }) => {
  await ficha(page, "Contrato de iguala").getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(aviso(page)).toBeVisible();
  await expect(aviso(page)).toHaveCount(0, { timeout: 7000 });
});
