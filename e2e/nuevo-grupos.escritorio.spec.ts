import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, aviso } from "./ayudas";

// Grupos, chats fijos y no molestar (docs/02, sección 57).

const lista = (page: Page) => page.getByRole("region", { name: "Chats" });
const pagina = (page: Page) => page.locator(".n-pg:not([inert])");
const fila = (page: Page, n: string) => lista(page).locator(".n-fila", { hasText: n });

async function abrir(page: Page) {
  await abrirTablero(page, "?nuevo&grupos");
  await page.locator(".n-tres").click();
}

test("creo un grupo, escribo y su página enseña a su gente", async ({ page }) => {
  await abrir(page);
  await lista(page).getByRole("button", { name: "Nuevo grupo" }).click();
  const crear = page.getByRole("button", { name: "Crear grupo" });
  await page.getByRole("checkbox", { name: "Ana Ríos" }).click();
  await expect(crear).toBeDisabled();
  await page.getByRole("checkbox", { name: "Luis Peña" }).click();
  await page.getByLabel("Nombre del grupo").fill("Boda");
  await crear.click();
  await expect(pagina(page)).toContainText("Creaste el grupo");
  await pagina(page).getByLabel("Escríbele al grupo").fill("Hola");
  await page.keyboard.press("Enter");
  await expect(fila(page, "Boda")).toContainText("Tú: Hola");
  await pagina(page).locator(".n-quien button").click();
  await expect(pagina(page).locator(".n-monos > button")).toHaveCount(3);
  await pagina(page).getByLabel("Nombre del grupo").fill("Boda Mérida");
  await page.keyboard.press("Enter");
  await expect(fila(page, "Boda Mérida")).toBeVisible();
  await pagina(page).getByRole("button", { name: "Agregar personas" }).click();
  await expect(pagina(page)).toContainText("Verán los últimos 30 días");
  await page.getByRole("checkbox", { name: "Diego Lara" }).click();
  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await expect(pagina(page).locator(".n-monos > button")).toHaveCount(4);
  await pagina(page).getByRole("button", { name: "Salir del grupo" }).click();
  await expect(fila(page, "Boda Mérida")).toHaveCount(0);
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(fila(page, "Boda Mérida")).toBeVisible();
});

test("etiqueto con @ y el nombre queda resaltado", async ({ page }) => {
  await abrir(page);
  await expect(fila(page, "Hotel Casona").getByRole("img", { name: "Te etiquetaron" })).toBeVisible();
  await fila(page, "Hotel Casona").locator(".n-cv").click();
  await expect(pagina(page).locator(".n-arroba.mia")).toHaveText("@Eyder");
  const campo = pagina(page).getByLabel("Escríbele al grupo");
  await campo.pressSequentially("Va @di");
  await expect(page.getByRole("option")).toHaveText(["DLDiego Lara"]);
  await page.keyboard.press("Enter");
  await campo.pressSequentially("te los paso");
  await expect(campo).toHaveValue("Va @Diego te los paso");
  await page.keyboard.press("Enter");
  await expect(pagina(page).locator(".n-g.yo .n-arroba").last()).toHaveText("@Diego");
});

test("fijar y silenciar; lo silenciado no suma, salvo que me etiqueten", async ({ page }) => {
  await abrir(page);
  const numero = page.locator(".n-tres .n-num");
  const antes = Number(await numero.textContent());
  const poner = async (n: string, que: string) => {
    await fila(page, n).hover();
    await fila(page, n).getByRole("button", { name: `Fijar o silenciar a ${n}` }).click();
    await page.getByRole("menuitem", { name: que }).click();
  };
  await poner("Hotel Casona", "Silenciar");
  await expect(numero).toHaveText(String(antes));
  await poner("Ana Ríos", "Silenciar");
  await expect.poll(async () => Number(await numero.textContent())).toBeLessThan(antes);
  await poner("Sofía Méndez", "Fijar arriba");
  await expect(lista(page).locator(".n-fila").nth(1)).toContainText("Sofía Méndez");
});

test("no molestar está en el menú de mi foto, y se quita ahí o en Chats", async ({ page }) => {
  await abrir(page);
  const foto = page.locator(".n-yo");
  const poner = async () => {
    await foto.click();
    await page.getByRole("menuitem", { name: "No molestar" }).click();
    await page.getByRole("menuitem", { name: "Hasta mañana" }).click();
  };
  await poner();
  await foto.click();
  await page.getByRole("menuitemradio", { name: /No molestar.*Hasta mañana/ }).click();
  const quitar = lista(page).getByRole("button", { name: "No molestar, hasta mañana. Quitar" });
  await expect(quitar).toHaveCount(0);
  await poner();
  await quitar.click();
  await expect(quitar).toHaveCount(0);
});

test("un mensaje se hace pendiente, y quien está en junta lo dice", async ({ page }) => {
  await abrir(page);
  await expect(fila(page, "Luis Peña").getByRole("img", { name: /^En junta hasta/ })).toBeVisible();
  await fila(page, "Hotel Casona").locator(".n-cv").click();
  const m = pagina(page).locator(".n-g", { hasText: "Son 12" });
  await m.hover();
  await m.getByRole("button", { name: "Más del mensaje" }).click();
  await page.getByRole("menuitem", { name: "Hacer pendiente" }).click();
  await expect(page.locator(".n-crear").getByLabel("Título")).toHaveValue("Son 12, escojan 4");
});

test("si me etiquetan con una pregunta, el círculo se queda hasta que conteste", async ({ page }) => {
  await abrir(page);
  await fila(page, "Hotel Casona").locator(".n-cv").click();
  await expect(fila(page, "Hotel Casona").getByRole("img", { name: "Te etiquetaron" })).toHaveCount(0);
  const falta = fila(page, "Hotel Casona").getByRole("img", { name: "Te preguntó algo" });
  await expect(falta).toBeVisible();
  await pagina(page).getByLabel("Escríbele al grupo").fill("Va, te los paso");
  await page.keyboard.press("Enter");
  await expect(falta).toHaveCount(0);
});

test("el grupo lleva foto si se le pone, y dice por qué cada quien está así", async ({ page }) => {
  await abrir(page);
  await fila(page, "Hotel Casona").locator(".n-cv").click();
  await pagina(page).locator(".n-quien button").click();
  await expect(pagina(page).locator(".n-integra .n-cv", { hasText: "Luis Peña" })).toContainText(/En junta hasta las? /);
  await expect(pagina(page).locator(".n-monos .mesa")).toHaveCount(1);
  await pagina(page).getByLabel("Foto del grupo").setInputFiles("public/fondos/nuevo/mini-montana.jpg");
  await expect(fila(page, "Hotel Casona").locator(".n-caras")).toHaveCount(0);
  await pagina(page).getByRole("button", { name: "Cambiar o quitar la foto del grupo" }).click();
  await page.getByRole("menuitem", { name: "Quitar foto" }).click();
  await expect(fila(page, "Hotel Casona").locator(".n-caras")).toBeVisible();
});

test("el estado se lee solo con el cursor en los puntitos de la foto", async ({ page }) => {
  await abrir(page);
  const dice = page.locator(".n-dice");
  await fila(page, "Ana Ríos").locator(".n-cv").hover();
  await expect(dice).toHaveCount(0);
  await fila(page, "Ana Ríos").locator(".n-senal").hover();
  await expect(dice).toHaveText("Comiendo, regreso a las 3");
  await page.mouse.move(700, 700);
  await expect(dice).toHaveCount(0);
});

test("configuro mi avatar y mi estado dice hasta cuándo", async ({ page }) => {
  await abrir(page);
  await page.getByRole("button", { name: "Fondo y configuración" }).click();
  await page.getByRole("menuitem", { name: "Configuración" }).click();
  await page.getByRole("textbox", { name: "Estado" }).fill("Cerrando el año");
  await page.keyboard.press("Enter");
  await expect(page.locator(".n-aj-hasta")).toHaveText("Se quita hoy a medianoche");
  await page.getByRole("radio", { name: "Una semana" }).click();
  await expect(page.locator(".n-aj-hasta")).toHaveText(/^Se quita el \S+ \d+ de \S+$/);
  // Lentes y gorra a la vez: antes compartían lugar.
  const lentes = page.getByRole("radio", { name: "Lentes", exact: true });
  await lentes.click();
  await expect(lentes).toBeChecked();
  await page.getByRole("tab", { name: "Accesorios" }).click();
  await page.getByRole("radio", { name: "Gorra", exact: true }).click();
  await page.getByRole("tab", { name: "Cara" }).click();
  await expect(lentes).toBeChecked();
  const antes = await page.locator(".n-aj-yo > svg").innerHTML();
  await page.getByRole("button", { name: "Uno al azar" }).click();
  await expect.poll(() => page.locator(".n-aj-yo > svg").innerHTML()).not.toBe(antes);
  const { violations } = await new AxeBuilder({ page }).include(".n-aj-mono").analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});

test("sin fallas de accesibilidad en el grupo y su página", async ({ page }) => {
  await abrir(page);
  await fila(page, "Hotel Casona").locator(".n-cv").click();
  await page.waitForTimeout(600);
  const revisar = async () => expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
  await revisar();
  await pagina(page).locator(".n-quien button").click();
  await page.waitForTimeout(600);
  await revisar();
});

test("cada monito dice cómo está al pasar el cursor", async ({ page }) => {
  await abrir(page);
  await fila(page, "Hotel Casona").locator(".n-cv").click();
  await pagina(page).locator(".n-quien button").click();
  const mono = (n: string) => pagina(page).locator(".n-monos").getByRole("button", { name: n });
  await expect(mono("Luis Peña: En junta")).toBeVisible();
  await expect(mono("Diego Lara: No está")).toBeVisible();
  const dice = mono("Ana Ríos: Disponible").locator("b");
  await expect(dice).toBeHidden();
  await mono("Ana Ríos").hover();
  await expect(dice).toContainText("Ana");
  await expect(dice).toBeVisible();
  // Aunque le dé clic, al irme se quita.
  await mono("Ana Ríos").click();
  await page.mouse.move(5, 5);
  await expect(dice).toBeHidden();
});

test("de mensajes de tres personas salen tres fichas, cada una con su responsable", async ({ page }) => {
  await abrir(page);
  await fila(page, "Hotel Casona").locator(".n-cv").click();
  await pagina(page).getByLabel("Escríbele al grupo").fill("Yo hablo con el hotel");
  await page.keyboard.press("Enter");
  const mio = pagina(page).locator(".n-g.yo", { hasText: "Yo hablo con el hotel" });
  await mio.hover();
  await mio.getByRole("button", { name: "Más del mensaje" }).click();
  await page.getByRole("menuitem", { name: "Seleccionar" }).click();
  // Uno de cada quien.
  const circulos = pagina(page).locator(".n-elige[aria-pressed=false]");
  const barra = pagina(page).getByRole("toolbar", { name: "Lo seleccionado" });
  for (let i = 0, n = await circulos.count(); i < n; i++) await circulos.first().click();
  const hacer = barra.getByRole("button", { name: /^Hacer \d pendientes$/ });
  const cuantas = Number((await hacer.innerText()).match(/\d/)![0]);
  expect(cuantas).toBeGreaterThanOrEqual(3);
  await hacer.click();
  const crear = page.getByRole("dialog", { name: "Nuevo pendiente" });
  const quienes = new Set<string>();
  for (let i = 1; i <= cuantas; i++) {
    await expect(crear.locator(".n-cuantas")).toHaveText(`${i} de ${cuantas}`);
    await expect(crear.locator(".n-atras")).toHaveCount(Math.min(2, cuantas - i));
    quienes.add(await crear.getByRole("button", { name: "Para quién" }).innerText());
    await crear.locator("button[type=submit]").click();
  }
  await expect(crear).toHaveCount(0);
  expect(quienes.size).toBe(cuantas);
});

test("de varias fichas puedo dejar solo una", async ({ page }) => {
  await abrir(page);
  await fila(page, "Hotel Casona").locator(".n-cv").click();
  const uno = pagina(page).locator(".n-g:not(.yo)").last();
  await uno.hover();
  await uno.getByRole("button", { name: "Más del mensaje" }).click();
  await page.getByRole("menuitem", { name: "Seleccionar" }).click();
  const circulos = pagina(page).locator(".n-elige[aria-pressed=false]");
  for (let i = 0, n = await circulos.count(); i < n; i++) await circulos.first().click();
  await pagina(page).getByRole("button", { name: /^Hacer \d pendientes$/ }).click();
  const crear = page.getByRole("dialog", { name: "Nuevo pendiente" });
  await page.keyboard.press("Escape");
  await crear.getByRole("button", { name: "Solo esta" }).click();
  await expect(crear.locator(".n-cuantas")).toContainText("2 de");
  await page.keyboard.press("Escape");
  await crear.getByRole("button", { name: "Todas" }).click();
  await expect(crear).toHaveCount(0);
});

// Los fuegos por 🎆 (docs/02, sección 58). Sin reloj fijo: la ráfaga se anima de verdad.
const rafaga = (page: Page) => page.locator(".n-fuegos.rafaga");

test("🎆 lanza fuegos en el grupo una vez y se quitan solos; mientras, se puede escribir", async ({ page }) => {
  await page.goto("/prueba?nuevo&grupos&tablero");
  await page.locator(".n-tres").click();
  await fila(page, "Hotel Casona").locator(".n-cv").click();
  const campo = pagina(page).getByLabel("Escríbele al grupo");
  await campo.fill("Va 🎉");
  await campo.press("Enter");
  await expect(pagina(page).locator(".n-g.yo").last()).toContainText("Va");
  await expect(rafaga(page)).toHaveCount(0);
  await campo.fill("Feliz año 🎆");
  await campo.press("Enter");
  await expect(rafaga(page)).toHaveCount(1);
  await campo.click();
  await campo.fill("Qué bonito");
  await campo.press("Enter");
  await expect(rafaga(page)).toHaveCount(1);
  await expect(rafaga(page)).toHaveCount(0, { timeout: 12_000 });
});

test("si llegó con el chat cerrado, los fuegos salen al abrirlo y no se repiten", async ({ page }) => {
  await page.goto("/prueba?nuevo&grupos&tablero");
  await page.locator(".n-tres").click();
  await fila(page, "Hotel Casona").waitFor();
  const llega = () => page.evaluate(() => window.dispatchEvent(new CustomEvent("prueba:escribe", { detail: { otro: "ana", texto: "🎆" } })));
  await llega();
  await llega();
  await expect(rafaga(page)).toHaveCount(0);
  await fila(page, "Ana Ríos").locator(".n-cv").click();
  await expect(rafaga(page)).toHaveCount(1);
  await fila(page, "Hotel Casona").locator(".n-cv").click();
  await expect(rafaga(page)).toHaveCount(0);
  await fila(page, "Ana Ríos").locator(".n-cv").click();
  await page.waitForTimeout(500);
  await expect(rafaga(page)).toHaveCount(0);
});

test("con movimiento reducido no hay fuegos en el chat", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/prueba?nuevo&grupos&tablero");
  await page.locator(".n-tres").click();
  await fila(page, "Hotel Casona").locator(".n-cv").click();
  const campo = pagina(page).getByLabel("Escríbele al grupo");
  await campo.fill("🎆");
  await campo.press("Enter");
  await page.waitForTimeout(500);
  await expect(rafaga(page)).toHaveCount(0);
});
