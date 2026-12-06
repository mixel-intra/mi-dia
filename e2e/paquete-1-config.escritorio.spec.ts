// Paquete 1, bloque 5 (4 dic 2026) en escritorio: Configuración, archivo, buscador y atajos.
// Casos de REQUERIMIENTOS-paquete-1.md, puntos 12 y 13 (docs/02, sección 20). En /prueba «hoy»
// es el martes 1 de diciembre de 2026: en Hecho hay una ficha cerrada hoy, una de ayer y una del
// viernes. Lo que hace la base (quién archiva qué, los días permitidos, los iconos) se prueba en
// supabase/pruebas/configuracion-y-archivo.test.ts.

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, aviso, columna, ficha, titulos } from "./ayudas";

const config = (page: Page) => page.locator("dialog.settings[open]");
const buscador = (page: Page) => page.locator("dialog.find[open]");
const panel = (page: Page) => page.locator("dialog.drawer").first();
const seccion = (page: Page, nombre: string) => config(page).locator(".set-nav").getByRole("button", { name: nombre, exact: true });

async function abrirConfig(page: Page, nombre?: string) {
  await page.getByRole("button", { name: "Mi perfil y configuración" }).click();
  await expect(config(page)).toBeVisible();
  if (nombre) await seccion(page, nombre).click();
}

test.beforeEach(async ({ page }) => {
  await abrirTablero(page);
});

test("12 · el botón de la esquina es mi inicial y abre Configuración directo: 900 × 640, barra de 248 px, cuatro secciones y «Listo»", async ({ page }) => {
  const boton = page.getByRole("button", { name: "Mi perfil y configuración" });
  await expect(boton.locator(".menu-face")).toBeVisible();
  await expect(boton.locator("svg")).toBeHidden();
  await boton.click();
  await expect(page.locator(".menu-perfil")).toHaveCount(0);

  // Medidas de diseño (offset*: sin la animación de entrada).
  expect(await config(page).evaluate((d: HTMLElement) => [d.offsetWidth, d.offsetHeight])).toEqual([900, 640]);
  expect(await config(page).locator(".set-side").evaluate((d: HTMLElement) => d.offsetWidth)).toBe(248);
  await expect(config(page).locator(".set-nav button")).toHaveText(["Perfil", "Etiquetas", "Mi día", "Archivo", "Atajos"]);
  await expect(seccion(page, "Perfil")).toHaveAttribute("aria-current", "page");
  await expect(config(page).locator("h2")).toHaveText("Perfil");

  await seccion(page, "Atajos").click();
  await expect(config(page).locator("h2")).toHaveText("Atajos");
  await expect(config(page).locator(".keys dd")).toHaveText(["Nuevo pendiente", "Buscar", "Cambiar de vista", "Mover la ficha", "Cerrar o salir"]);
  await expect(config(page).locator(".keys kbd")).toHaveText(["N", "F", "E", "Mayús + flechas", "Esc"]);

  await config(page).getByRole("button", { name: "Listo" }).click();
  await expect(config(page)).toHaveCount(0);
});

test("12 · Perfil: nombre, puesto y estado; el puesto y el estado se guardan al salir del campo y la barra los muestra", async ({ page }) => {
  await abrirConfig(page);
  await expect(config(page).locator(".pf-id h3")).toHaveText("Eyder");
  await expect(config(page).getByLabel("Puesto")).toHaveValue("Dirección General");
  await expect(config(page).getByLabel("Estado")).toHaveAttribute("placeholder", "¿En qué andas hoy?");
  await expect(config(page).locator(".pf-day")).toHaveText(/^Hoy (llevas \d+ de \d+|todavía no empiezas tu día) · (racha de \d+ días?|sin racha)\.$/);
  await expect(config(page).getByRole("button", { name: "Cambiar foto" })).toBeVisible();

  await config(page).getByLabel("Puesto").fill("Dirección");
  await config(page).getByLabel("Puesto").press("Enter");
  await expect(config(page).locator(".set-me small")).toHaveText("Dirección");
});

test("12 · Etiquetas: renombrar en línea, color e icono, y la tarjeta lo refleja", async ({ page }) => {
  await abrirConfig(page, "Etiquetas");
  await expect(config(page).locator(".pf-note")).toHaveText("Son tuyas. Quien recibe una ficha usa las suyas.");
  const ventas = config(page).locator(".pf-lab").first();
  await expect(ventas.getByLabel("Nombre de la etiqueta")).toHaveValue("Ventas");

  await ventas.getByLabel("Nombre de la etiqueta").fill("Comercial");
  await ventas.getByLabel("Nombre de la etiqueta").press("Enter");
  await config(page).getByRole("button", { name: "Color e icono de Comercial" }).click();
  await config(page).getByRole("radio", { name: "Icono estrella" }).click();
  await expect(config(page).getByRole("radio", { name: "Icono estrella" })).toHaveAttribute("aria-checked", "true");
  await expect(ventas.locator(".pf-mark .tag-ic svg")).toBeVisible();

  // Un nombre repetido no se acepta: regresa el que tenía.
  const marketing = config(page).locator(".pf-lab").nth(1);
  await marketing.getByLabel("Nombre de la etiqueta").fill("comercial");
  await marketing.getByLabel("Nombre de la etiqueta").press("Enter");
  await expect(marketing.getByLabel("Nombre de la etiqueta")).toHaveValue("Marketing");

  await page.keyboard.press("Escape");
  const tarjeta = ficha(page, "Armar caso de éxito para la propuesta");
  await expect(tarjeta.locator(".tag")).toHaveText("Comercial");
  await expect(tarjeta.locator(".tag .tag-ic svg")).toBeVisible();
});

test("12 · Etiquetas: «Nueva etiqueta» la crea con el cursor en el nombre; eliminar deja las fichas sin etiqueta y «Deshacer» la regresa", async ({ page }) => {
  await abrirConfig(page, "Etiquetas");
  await expect(config(page).locator(".pf-lab")).toHaveCount(5);
  await config(page).getByRole("button", { name: "Nueva etiqueta" }).click();
  await expect(config(page).locator(".pf-lab")).toHaveCount(6);
  const nueva = config(page).locator(".pf-lab").last().getByLabel("Nombre de la etiqueta");
  await expect(nueva).toHaveValue("Etiqueta 6");
  await expect(nueva).toBeFocused();

  await config(page).getByRole("button", { name: "Eliminar la etiqueta Ventas" }).click();
  await expect(config(page).locator(".pf-lab")).toHaveCount(5);
  await expect(config(page).locator(".toast.show")).toContainText("Etiqueta «Ventas» eliminada");
  await config(page).locator(".toast.show").getByRole("button", { name: "Deshacer" }).click();
  await expect(config(page).locator(".pf-lab")).toHaveCount(6);
  await expect(config(page).locator(".pf-lab").first().getByLabel("Nombre de la etiqueta")).toHaveValue("Ventas");

  // Sin deshacer: la ficha se queda sin etiqueta.
  await config(page).getByRole("button", { name: "Eliminar la etiqueta Ventas" }).click();
  await page.keyboard.press("Escape");
  await expect(ficha(page, "Armar caso de éxito para la propuesta").locator(".tag")).toHaveCount(0);
});

test("12 · Mi día: los días del archivo (7 por defecto), «Ver el archivo», «Se repiten» y la jornada", async ({ page }) => {
  await abrirConfig(page, "Mi día");
  await expect(config(page).getByRole("button", { name: "Todavía no se repite ninguna" })).toBeDisabled();
  await expect(config(page).locator(".pf-note").last()).toHaveText(
    "De 9:00 a 17:00. A las 12:00 y a las 15:00 te digo cómo vas, y el día se puede cerrar desde las 17:00.",
  );
  // El archivo tiene su propia sección (decisión 167): la lista, su buscador y cada cuánto se archiva.
  await config(page).locator(".set-nav button", { hasText: "Archivo" }).click();
  const dias = config(page).getByRole("radiogroup", { name: "Archivar lo hecho después de" });
  await expect(dias.getByRole("radio")).toHaveText(["3 días", "7 días", "14 días", "30 días", "Nunca"]);
  await expect(dias.getByRole("radio", { name: "7 días" })).toHaveAttribute("aria-checked", "true");
  await expect(config(page).locator(".pane .pf-note").first()).toHaveText("El archivo está vacío.");

  // Con 3 días, lo del viernes (4 días) se archiva en ese momento y aparece ahí mismo.
  await dias.getByRole("radio", { name: "3 días" }).click();
  await expect(dias.getByRole("radio", { name: "3 días" })).toHaveAttribute("aria-checked", "true");
  await expect(config(page).getByPlaceholder("Buscar en el archivo")).toBeVisible();
  await expect(config(page).locator(".arch-list li b")).toHaveText(["Conectar API de conversiones"]);
  // El buscador filtra la lista, y «Regresar al tablero» la devuelve a Hecho.
  await config(page).getByPlaceholder("Buscar en el archivo").fill("zzzz");
  await expect(config(page).locator(".arch-list li")).toHaveCount(0);
  await expect(config(page).locator(".pane .pf-note").first()).toHaveText("Nada con «zzzz».");
  await config(page).getByPlaceholder("Buscar en el archivo").fill("api");
  await config(page).getByRole("button", { name: "Regresar al tablero: Conectar API de conversiones" }).click();
  await expect(config(page).locator(".arch-list li")).toHaveCount(0);
  await config(page).getByRole("button", { name: "Listo" }).click();
  await expect(ficha(page, "Conectar API de conversiones")).toBeVisible();
});

test("12 · Mi día: una tarea que se repite sale en la lista y se puede dejar de repetir, con «Deshacer»", async ({ page }) => {
  await ficha(page, "Agendar sesión de fotos").click();
  const hoja = page.locator("dialog.hoja[open]");
  await hoja.locator("summary", { hasText: "Más detalles" }).click();
  await hoja.locator("#fRec").selectOption("day");
  await page.keyboard.press("Escape"); // en escritorio ya no hay palomita (decisión 187)

  await abrirConfig(page, "Mi día");
  await config(page).getByRole("button", { name: "Ver las tareas que se repiten (1)" }).click();
  const lista = page.locator("dialog.find.gap[open]");
  await expect(lista.locator(".gap-head b")).toHaveText("Tareas que se repiten");
  await expect(lista.locator(".find-row .find-t")).toHaveText(["Agendar sesión de fotos del equipo"]);
  await lista.getByRole("button", { name: "Dejar de repetir Agendar sesión de fotos del equipo" }).click();
  await expect(lista.locator(".toast.show")).toContainText("«Agendar sesión de fotos del equipo» ya no se repite");
  await lista.locator(".toast.show").getByRole("button", { name: "Deshacer" }).click();
  await expect(lista.locator(".find-row .find-t")).toHaveText(["Agendar sesión de fotos del equipo"]);
});

test("13 · la caja de Hecho archiva todo menos lo cerrado hoy, con «Deshacer»; si solo queda lo de hoy, lo dice", async ({ page }) => {
  expect(await titulos(page, "done")).toEqual(["Conciliar pagos de noviembre", "Actualizar deck de ventas", "Conectar API de conversiones"]);
  await columna(page, "done").getByRole("button", { name: "Archivar lo hecho" }).click();
  expect(await titulos(page, "done")).toEqual(["Conciliar pagos de noviembre"]);
  await expect(aviso(page)).toContainText("Se archivaron 2. Búscalos con F.");

  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  expect(await titulos(page, "done")).toEqual(["Conciliar pagos de noviembre", "Actualizar deck de ventas", "Conectar API de conversiones"]);

  await columna(page, "done").getByRole("button", { name: "Archivar lo hecho" }).click();
  await columna(page, "done").getByRole("button", { name: "Archivar lo hecho" }).click();
  await expect(aviso(page)).toContainText("Nada que archivar: lo que cerraste hoy se queda hasta mañana.");
  expect(await titulos(page, "done")).toEqual(["Conciliar pagos de noviembre"]);
});

test("13 · F abre el buscador: busca en mi tablero, en lo enviado y en el archivo; Esc limpia el texto y después cierra", async ({ page }) => {
  await columna(page, "done").getByRole("button", { name: "Archivar lo hecho" }).click();
  await page.keyboard.press("f");
  const campo = buscador(page).getByPlaceholder("Buscar un pendiente");
  await expect(campo).toBeFocused();
  // Sin texto: lo de mi día.
  await expect(buscador(page).locator(".find-h")).toHaveText(["En tu día"]);

  await campo.fill("de");
  const rotulos = await buscador(page).locator(".find-h").allTextContents();
  expect(rotulos).toEqual(["Mi tablero", "Enviados", "Archivo · toca para regresarlo a Hecho"]);

  await campo.fill("zzzz");
  await expect(buscador(page).locator(".find-empty")).toHaveText("Nada con «zzzz».");

  await page.keyboard.press("Escape");
  await expect(campo).toHaveValue("");
  await expect(buscador(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(buscador(page)).toHaveCount(0);
});

test("13 · ⌘K también abre el buscador; Enter abre la ficha elegida con las flechas", async ({ page }) => {
  await page.keyboard.press("ControlOrMeta+k");
  await buscador(page).getByPlaceholder("Buscar un pendiente").fill("sesión de fotos");
  await expect(buscador(page).locator(".find-row")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(buscador(page)).toHaveCount(0);
  await expect(page.locator("dialog.hoja[open] #fTitle")).toHaveValue("Agendar sesión de fotos del equipo");
});

test("13 · tocar un resultado del archivo lo regresa a Hecho; uno de Enviados abre su fila", async ({ page }) => {
  await columna(page, "done").getByRole("button", { name: "Archivar lo hecho" }).click();
  await page.keyboard.press("f");
  await buscador(page).getByPlaceholder("Buscar un pendiente").fill("deck");
  await expect(buscador(page).locator(".find-h")).toHaveText(["Archivo · toca para regresarlo a Hecho"]);
  await buscador(page).locator(".find-row", { hasText: "Actualizar deck de ventas" }).click();
  await expect(buscador(page)).toHaveCount(0);
  await expect(aviso(page)).toContainText("Regresó a Hecho");
  expect(await titulos(page, "done")).toContain("Actualizar deck de ventas");

  await page.keyboard.press("f");
  await buscador(page).getByPlaceholder("Buscar un pendiente").fill("reporte de leads");
  await buscador(page).locator(".find-row", { hasText: "Reporte de leads de la semana" }).click();
  await expect(panel(page).locator(".sent-row", { hasText: "Reporte de leads de la semana" })).toBeVisible();
});

test("13 · Enviados tiene su buscador: por título, estatus, persona y mi etiqueta; los totales de cada persona no cambian", async ({ page }) => {
  await page.getByRole("button", { name: "Enviados", exact: true }).click();
  const campo = panel(page).getByLabel("Buscar en lo que enviaste");
  await expect(campo).toHaveAttribute("placeholder", "Buscar en enviados");
  const filas = panel(page).locator(".sent-row");
  const todas = await filas.count();
  expect(todas).toBeGreaterThan(2);
  // Nombre y «X de Y» de cada persona (paquete 2: ya no hay «hechos» en el encabezado).
  const cabeza = (els: Element[]) => els.map((el) => `${el.querySelector("b")?.textContent} ${el.querySelector(".sx-of")?.textContent}`);
  const cabezas = await panel(page).locator(".sx-person").evaluateAll(cabeza);

  await campo.fill("diego");
  const deDiego = await filas.count();
  expect(deDiego).toBeGreaterThan(0);
  expect(deDiego).toBeLessThan(todas);
  await expect(panel(page).locator(".sx-person")).toHaveCount(1);
  expect(cabezas).toContain((await panel(page).locator(".sx-person").evaluateAll(cabeza))[0]);

  await campo.fill("zzzz");
  await expect(filas).toHaveCount(0);
  await campo.fill("");
  await expect(filas).toHaveCount(todas);
});

test("13 · atajos: E alterna entre Expandida y Compacta, igual que el botón de vista; Q ya no hace nada y la línea de ayuda lo dice", async ({ page }) => {
  await expect(page.locator(".hint .mouse")).toContainText("Teclado: N nuevo · F buscar · E cambia de vista · Mayús + flechas mueve.");
  await expect(page.locator("#board")).not.toHaveClass(/compact/);
  await page.keyboard.press("e");
  await expect(page.locator("#board")).toHaveClass(/compact/);
  await page.keyboard.press("q");
  await expect(page.locator("#board")).toHaveClass(/compact/);
  await page.keyboard.press("e");
  await expect(page.locator("#board")).not.toHaveClass(/compact/);
  await page.locator(".btn-vista").click();
  await expect(page.locator("#board")).toHaveClass(/compact/);

  await page.keyboard.press("n");
  await expect(page.locator("dialog.hoja[open] #fTitle")).toBeFocused();
});
