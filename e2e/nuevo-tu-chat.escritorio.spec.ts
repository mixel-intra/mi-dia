import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, aviso, ficha, titulos } from "./ayudas";

// Tu chat (docs/02, sección 53).

const pagina = (page: Page) => page.locator(".n-pg:not([inert])");
const nota = (page: Page, texto: string) => pagina(page).locator(".n-nota", { hasText: texto });
const elegir = (page: Page, texto: string) => nota(page, texto).locator(".n-g").click();
const enLaBarra = async (page: Page, que: string) => {
  await pagina(page).getByRole("button", { name: "Más de lo seleccionado" }).click();
  await page.getByRole("menuitem", { name: que, exact: true }).click();
};
const enPuntos = async (page: Page, texto: string, que: string) => {
  const g = nota(page, texto).locator(".n-g");
  await g.hover();
  await g.getByRole("button", { name: "Más del mensaje" }).click();
  await page.getByRole("menuitem", { name: que, exact: true }).click();
};
const lista = (page: Page) => page.locator(".n-tuyo");

async function abrirMio(page: Page) {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-tres").click();
  await lista(page).locator(".n-cv").click();
  await expect(nota(page, "Preguntar precio de la terraza")).toBeVisible();
  await lista(page).getByRole("button", { name: "Ver lo mío" }).click();
}

test("me escribo; varios renglones son una lista que se palomea", async ({ page }) => {
  await abrirMio(page);
  const campo = pagina(page).getByRole("textbox", { name: "Mándate algo" });
  await campo.fill("Llamar a la notaría");
  await campo.press("Enter");
  await expect(nota(page, "Llamar a la notaría")).toBeVisible();
  await expect(lista(page).locator(".n-cv")).toContainText("Llamar a la notaría");
  await campo.pressSequentially("Pan");
  await campo.press("Shift+Enter");
  await campo.pressSequentially("Leche");
  await campo.press("Enter");
  const pan = nota(page, "Leche").getByRole("checkbox", { name: "Pan" });
  await pan.click();
  await expect(pan).toBeChecked();
  // Palomear no elige el mensaje.
  await expect(pagina(page).getByRole("toolbar", { name: "Lo seleccionado" })).toHaveCount(0);
});

test("elijo varios, les pongo tema y se puede deshacer; Esc deja de elegir sin cerrar", async ({ page }) => {
  await abrirMio(page);
  const barra = pagina(page).getByRole("toolbar", { name: "Lo seleccionado" });
  await elegir(page, "Vista para la portada");
  await elegir(page, "Preguntar precio");
  await expect(barra).toContainText("2 mensajes");
  await enLaBarra(page, "Poner tema");
  const buscar = page.locator(".n-pop.temas").getByRole("textbox", { name: "Buscar o crear tema" });
  await expect(buscar).toBeFocused();
  // Esc cierra la lista y no pierde lo elegido.
  await page.keyboard.press("Escape");
  await expect(page.locator(".n-pop")).toHaveCount(0);
  await expect(barra).toContainText("2 mensajes");
  await enLaBarra(page, "Poner tema");
  await buscar.fill("Hotel");
  await expect(page.locator(".n-pop.temas")).toContainText("Crear tema «Hotel»");
  await buscar.press("Enter");
  await expect(aviso(page)).toContainText("2 en Hotel");
  await expect(lista(page).locator(".n-tm", { hasText: "Hotel" })).toContainText("2");
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(lista(page).locator(".n-tm", { hasText: "Hotel" }).locator("small")).toHaveText("");
  await elegir(page, "Vista para la portada");
  await expect(barra).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(barra).toHaveCount(0);
  await expect(nota(page, "Vista para la portada")).toBeVisible();
});

test("lo elegido se vuelve un solo pendiente con su foto, y se deshace", async ({ page }) => {
  await abrirMio(page);
  await elegir(page, "Vista para la portada");
  await nota(page, "Vista para la portada").locator("xpath=preceding-sibling::*[1]").locator(".n-elige").click();
  await elegir(page, "Preguntar precio");
  await enLaBarra(page, "Hacer un pendiente");
  await expect(aviso(page)).toContainText("Quedó en Por hacer");
  await expect(ficha(page, "Vista para la portada del hotel")).toHaveCount(1);
  await expect(pagina(page).locator(".n-ya")).toHaveCount(1);
  await aviso(page).getByRole("button", { name: "Abrir" }).click();
  await expect(pagina(page)).toContainText("ciudad.jpg");
  await pagina(page).getByRole("button", { name: /Más detalles/ }).click();
  await expect(pagina(page).getByRole("textbox", { name: /notas/i })).toHaveValue("Preguntar precio de la terraza");
});

test("deshacer el pendiente lo quita del tablero y del mensaje", async ({ page }) => {
  await abrirMio(page);
  await enPuntos(page, "Preguntar precio", "Hacer pendiente");
  await expect(pagina(page).locator(".n-ya")).toHaveText("En Por hacer");
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(pagina(page).locator(".n-ya")).toHaveCount(0);
  expect(await titulos(page, "todo")).not.toContain("Preguntar precio de la terraza");
});

test("eliminar varios se puede deshacer", async ({ page }) => {
  await abrirMio(page);
  await elegir(page, "Vista para la portada");
  await elegir(page, "Preguntar precio");
  await enLaBarra(page, "Eliminar");
  await expect(nota(page, "Preguntar precio")).toHaveCount(0);
  await expect(aviso(page)).toContainText("2 mensajes eliminados");
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(nota(page, "Preguntar precio")).toBeVisible();
});

test("busco un tema en la lista, lo abro, le cambio el nombre y lo elimino sin perder mensajes", async ({ page }) => {
  await abrirMio(page);
  const buscar = lista(page).getByRole("textbox", { name: "Buscar o crear tema" });
  await buscar.fill("cas");
  await expect(lista(page).locator(".n-tms .n-tm")).toHaveText([/Casa/, /Crear tema «cas»/]);
  await buscar.press("Enter");
  await expect(nota(page, "El plomero viene el viernes")).toBeVisible();
  await expect(nota(page, "Preguntar precio")).toHaveCount(0);
  const campo = pagina(page).getByRole("textbox", { name: "Mándate algo de Casa" });
  await campo.fill("Cambiar la chapa");
  await campo.press("Enter");
  await expect(lista(page).locator(".n-tm", { hasText: "Casa" })).toContainText("4");
  await pagina(page).getByRole("button", { name: "Más del tema" }).click();
  await page.getByRole("menuitem", { name: "Cambiar nombre" }).click();
  const nombre = pagina(page).getByRole("textbox", { name: "Nombre del tema" });
  await nombre.fill("Mi casa");
  await nombre.press("Enter");
  await expect(lista(page).locator(".n-tm", { hasText: "Mi casa" })).toBeVisible();
  await pagina(page).getByRole("button", { name: "Más del tema" }).click();
  await page.getByRole("menuitem", { name: "Eliminar tema" }).click();
  await expect(lista(page).locator(".n-tm", { hasText: "Mi casa" })).toHaveCount(0);
  await expect(nota(page, "Cambiar la chapa")).toBeVisible();
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(lista(page).locator(".n-tm", { hasText: "Mi casa" })).toContainText("4");
});

test("arrastro un mensaje a un tema", async ({ page }) => {
  await abrirMio(page);
  // Aunque estén recogidos: se abren al llegar con el mensaje.
  await lista(page).getByRole("button", { name: "Cerrar lo mío" }).click();
  const ventas = lista(page).locator(".n-tm", { hasText: "Ventas" });
  await nota(page, "Preguntar precio").locator(".n-g").hover();
  await page.mouse.down();
  await lista(page).locator(".n-cv").hover();
  await lista(page).locator(".n-cv").hover({ position: { x: 60, y: 20 } });
  await expect(ventas).toBeVisible();
  await page.waitForTimeout(500);
  await ventas.hover();
  await ventas.hover({ position: { x: 40, y: 10 } });
  await page.mouse.up();
  await expect(aviso(page)).toContainText("En Ventas");
  await expect(ventas).toContainText("1");
});

test("lo que busco en Chats también sale de lo mío y me lleva ahí", async ({ page }) => {
  await abrirMio(page);
  await page.locator(".n-chats").getByRole("textbox", { name: /^Buscar/ }).first().fill("plomero");
  const r = page.locator(".n-chats").getByRole("button", { name: /plomero/ });
  await expect(r).toContainText("Tú");
  await r.click();
  await expect(nota(page, "El plomero viene")).toBeInViewport();
});

test("los tres puntos de una foto, en el chat y en grande", async ({ page }) => {
  await abrirMio(page);
  const foto = pagina(page).locator(".n-g", { has: page.getByRole("button", { name: "Ver foto tarde.jpg" }) });
  await foto.hover();
  await foto.getByRole("button", { name: "Más del mensaje" }).click();
  await page.getByRole("menuitem", { name: "Cambiar tema" }).click();
  await page.locator(".n-pop.temas").getByText("Compras", { exact: true }).click();
  await expect(aviso(page)).toContainText("En Compras");
  await foto.getByRole("button", { name: "Ver foto tarde.jpg" }).click();
  const v = page.getByRole("dialog", { name: "Fotos y archivos" });
  await v.getByRole("button", { name: "Más opciones" }).click();
  await page.getByRole("menuitem", { name: "Eliminar" }).click();
  await expect(v).toHaveCount(0);
  await expect(foto).toHaveCount(0);
});

test("a lo mío le respondo, le pongo una reacción, lo destaco y lo edito aunque sea de hace días", async ({ page }) => {
  await abrirMio(page);
  // La primera: la respuesta también la cita.
  const g = nota(page, "Vista para la portada").first().locator(".n-g");
  await g.hover();
  await g.getByRole("button", { name: "Responder" }).click();
  await page.keyboard.type("Ya la mandé");
  await page.keyboard.press("Enter");
  await expect(nota(page, "Ya la mandé").locator(".n-ci")).toContainText("Vista para la portada");
  await g.hover();
  await g.getByRole("button", { name: "Reaccionar" }).click();
  await page.locator(".n-pop button").first().click();
  await expect(g.locator(".n-rea")).toBeVisible();
  await enPuntos(page, "Preguntar precio", "Destacar");
  await expect(lista(page).locator(".n-tm", { hasText: "Destacados" })).toContainText("1");
  // La lista conserva sus renglones, y lo palomeado que no cambió.
  await enPuntos(page, "Cinta gris", "Editar");
  const campo = pagina(page).getByRole("textbox", { name: "Editar mensaje" });
  await expect(campo).toHaveValue("Focos cálidos\nCinta gris\nPilas");
  await campo.fill("Focos cálidos\nCinta negra");
  await campo.press("Enter");
  await expect(nota(page, "Cinta negra").getByRole("checkbox")).toHaveCount(2);
  await expect(nota(page, "Cinta negra").getByRole("checkbox", { name: "Focos cálidos" })).toBeChecked();
  await enPuntos(page, "Preguntar precio", "Seleccionar");
  await expect(pagina(page).getByRole("toolbar", { name: "Lo seleccionado" })).toContainText("1 mensaje");
});

test("el tema va junto a la hora y no se encima al elegir", async ({ page }) => {
  await abrirMio(page);
  await expect(nota(page, "Cinta gris").locator(".n-h")).toContainText(/^Compras · /);
  await enPuntos(page, "Cinta gris", "Seleccionar");
  const circulo = (await nota(page, "Cinta gris").locator(".n-elige").boundingBox())!;
  const tema = (await nota(page, "Cinta gris").locator(".n-h").boundingBox())!;
  expect(tema.y).toBeGreaterThanOrEqual(circulo.y + circulo.height);
});

test("mis temas siempre entran recogidos, aunque los haya dejado abiertos", async ({ page }) => {
  await abrirMio(page);
  await expect(lista(page).getByPlaceholder("Buscar tema")).toBeVisible();
  await page.reload();
  await page.locator(".n-tres").click();
  await expect(lista(page).getByRole("button", { name: "Ver lo mío" })).toHaveAttribute("aria-expanded", "false");
  await expect(lista(page).getByPlaceholder("Buscar tema")).toBeHidden();
});

test("con Chats cerrado, mis temas no se asoman", async ({ page }) => {
  await abrirMio(page);
  await expect(page.locator(".n-tms small").first()).toBeVisible();
  await page.locator(".n-tres").click();
  await expect(page.locator(".n-tms small").first()).toBeHidden();
});

for (const tema of ["oscuro", "claro"]) {
  test(`accesibilidad de mi chat, lo elegido, los temas y el mural (${tema})`, async ({ page }) => {
    test.setTimeout(90_000);
    await abrirMio(page);
    if (tema === "claro") await page.getByRole("button", { name: "Modo claro" }).click();
    const revisar = async (donde: string) => {
      await page.waitForTimeout(700);
      const { violations } = await new AxeBuilder({ page }).include(donde).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    };
    await elegir(page, "Vista para la portada");
    await revisar(".n-panel");
    await revisar(".n-chats");
    await enLaBarra(page, "Poner tema");
    await revisar(".n-pop");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await lista(page).locator(".n-tm", { hasText: "Compras" }).click();
    await revisar(".n-panel");
  });
}

test("la flecha de Chats va en la orilla derecha; la de mis temas, arriba o abajo; mi chat dice la hora", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-tres").click();
  const columna = page.locator(".n-chats");
  const cerrar = columna.getByRole("button", { name: "Cerrar la lista de chats" });
  const giro = () => lista(page).locator(".n-dobla svg").evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).d);
  await expect(async () => {
    const c = (await columna.boundingBox())!;
    const b = (await cerrar.boundingBox())!;
    expect(c.x + c.width - b.x - b.width).toBeLessThan(12);
    expect(c.x + c.width - b.x - b.width).toBeGreaterThanOrEqual(0);
  }).toPass();
  await expect.poll(giro).toBe(-1);
  await lista(page).getByRole("button", { name: "Ver lo mío" }).click();
  await expect.poll(giro).toBe(1);
  await lista(page).locator(".n-cv").click();
  await expect(nota(page, "Preguntar precio de la terraza").locator(".n-h")).toHaveText(/^\d{1,2}:\d{2}$/);
  await cerrar.click();
  await expect(columna).toBeHidden();
});
