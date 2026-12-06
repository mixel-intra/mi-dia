// Pulido después del paquete 2 en escritorio (docs/02, sección 23; decisiones 163 a 167).
// Contra /prueba; «hoy» es el martes 1 de diciembre de 2026.

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, ficha } from "./ayudas";

const hoja = (page: Page) => page.locator("dialog.hoja.ficha[open]");
const panel = (page: Page) => page.locator("dialog.drawer[open]");

test("columnas y fichas ya no desenfocan lo de atrás, y la lista se corta con la curva de la columna", async ({ page }) => {
  await abrirTablero(page);
  const estilos = await page.evaluate(() => {
    const col = document.querySelector("#col-doing")!;
    const lista = col.querySelector(".list")!;
    return {
      columna: getComputedStyle(col, "::before").backdropFilter,
      ficha: getComputedStyle(col.querySelector(".card")!).backdropFilter,
      esquina: getComputedStyle(lista).borderBottomLeftRadius,
      mascara: getComputedStyle(lista).maskImage,
    };
  });
  expect(estilos.columna).toBe("none");
  expect(estilos.ficha).toBe("none");
  expect(estilos.esquina).toBe("28px");
  expect(estilos.mascara).toContain("linear-gradient");
});

test("crear va al centro y su pregunta es un cuadro chico; la ficha que ya existe sigue al costado", async ({ page }) => {
  await abrirTablero(page);
  await page.keyboard.press("n");
  await hoja(page).getByLabel("Título").fill("Algo nuevo");
  const ancho = page.viewportSize()!.width;
  const alto = page.viewportSize()!.height;
  await expect.poll(async () => {
    const c = (await hoja(page).boundingBox())!;
    return Math.round(c.x + c.width / 2 - ancho / 2);
  }).toBe(0);
  await page.keyboard.press("Escape");
  await expect(hoja(page).locator(".pregunta-titulo")).toHaveText("¿Agregar este pendiente?");
  await expect.poll(async () => {
    const c = (await hoja(page).boundingBox())!;
    return Math.abs(c.y + c.height / 2 - alto / 2) < 2 && c.height < alto / 2;
  }).toBe(true);
  await hoja(page).getByRole("button", { name: "Descartar" }).click();

  await ficha(page, "Flujo de WhatsApp").click();
  await expect.poll(async () => {
    const c = (await hoja(page).boundingBox())!;
    return Math.round(c.x + c.width);
  }).toBe(ancho);
});

test("con una ficha abierta, tocar otra tarjeta guarda la primera y abre la segunda", async ({ page }) => {
  await abrirTablero(page);
  await ficha(page, "Flujo de WhatsApp").click();
  await expect(hoja(page).locator(".f-title")).toHaveValue(/Flujo de WhatsApp/);
  await hoja(page).locator(".f-title").fill("Flujo de WhatsApp, versión 2");
  const otra = (await ficha(page, "Armar caso de éxito").boundingBox())!;
  await page.mouse.click(otra.x + 24, otra.y + 12);
  await expect(hoja(page).locator(".f-title")).toHaveValue(/Armar caso de éxito/);
  await page.keyboard.press("Escape");
  await expect(ficha(page, "Flujo de WhatsApp, versión 2")).toBeVisible();
});

test("Enviados: «sin acomodar» va sin rojo y cada fila dice en qué va y cuándo se envió", async ({ page }) => {
  await abrirTablero(page, "?visto");
  await page.locator(".btn-enviados").click();
  const fila = panel(page).locator(".sx-grp .sent-row", { hasText: "Agendar llamada" });
  await expect(fila.locator(".s-meta")).toHaveText("Sin acomodar · enviado hace 3 días");
  const gris = await panel(page).locator(".sx-grp .sent-row", { hasText: "Probar el flujo" }).locator(".s-meta").evaluate((e) => getComputedStyle(e).color);
  expect(await fila.locator(".s-meta").evaluate((e) => getComputedStyle(e).color)).toBe(gris);
  const persona = panel(page).locator(".sx-person", { hasText: "Ana Ríos" }).locator("small");
  await expect(persona).toHaveText("1 sin acomodar");
  expect(await persona.evaluate((e) => getComputedStyle(e).color)).toBe(gris);
  await expect(panel(page).locator(".sx-grp .sent-row", { hasText: "Probar el flujo" }).locator(".s-meta")).toHaveText(/^Por hacer · enviado /);
});

test("Enviados: la fila abierta tiene las acciones arriba a la derecha y el chat en una sola caja", async ({ page }) => {
  await abrirTablero(page, "?visto");
  await page.locator(".btn-enviados").click();
  const fila = panel(page).locator(".sx-grp .sent-row", { hasText: "Agendar llamada" });
  await fila.locator(".s-main").click();
  const acciones = fila.locator(":scope > .s-acts");
  await expect(acciones.getByRole("button")).toHaveCount(4); // escribirle, toque, retirar, eliminar
  const cajaFila = (await fila.boundingBox())!;
  const cajaAcciones = (await acciones.boundingBox())!;
  const titulo = (await fila.locator(".s-title").boundingBox())!;
  expect(cajaAcciones.y - cajaFila.y).toBeLessThan(12);
  expect(titulo.x + titulo.width).toBeLessThanOrEqual(cajaAcciones.x);
  // Sin mensajes, el icono abre el campo para escribir: un solo borde alrededor del chat.
  await acciones.getByRole("button", { name: "Escribirle a Ana" }).click();
  const chat = fila.locator(".s-chat");
  await expect(chat.locator(".chatbox")).toBeVisible();
  expect(await chat.evaluate((e) => getComputedStyle(e).boxShadow)).toBe("none");
  expect(await chat.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
  // La pregunta de una acción quita los iconos mientras se contesta.
  await acciones.getByRole("button", { name: "Eliminar este pendiente" }).click();
  await expect(fila.locator(".s-ask")).toBeVisible();
  await expect(acciones).toHaveCount(0);
  await fila.getByRole("button", { name: "Cancelar" }).click();
  await expect(acciones).toBeVisible();
});
