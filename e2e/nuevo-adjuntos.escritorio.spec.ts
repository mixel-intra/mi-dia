// Adjuntos y ligas (docs/02, sección 38) en escritorio, contra /prueba?nuevo. En memoria: nada se sube.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { foto, hoja, lanzar, pdf } from "./archivos-de-prueba";
import { abrirTablero, aviso, ficha } from "./ayudas";

const panel = (page: Page) => page.locator(".n-panel .n-pg:not([inert])");
const campo = (page: Page) => panel(page).locator('.n-pie input[type="text"]');
const elegir = (page: Page, ...a: Parameters<ReturnType<Page["locator"]>["setInputFiles"]>) => panel(page).getByLabel("Archivos para enviar").setInputFiles(...a);
const ultimo = (page: Page) => panel(page).locator(".n-g.yo").last();

async function axe(page: Page, donde: string) {
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.waitForTimeout(700);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).exclude("nextjs-portal").analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")} ${v.nodes[0].failureSummary}`), donde).toEqual([]);
}

async function chatConAna(page: Page) {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-tres").click();
  await page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ }).click();
  await expect(campo(page)).toBeVisible();
}

test("una foto se achica, sube con su anillo y se abre en grande", async ({ page }) => {
  await chatConAna(page);
  const f = await foto(page);
  await elegir(page, f);
  await expect(panel(page).locator(".n-bandeja img")).toBeVisible();
  await campo(page).fill("Así quedó la lona");
  await campo(page).press("Enter");
  await expect(panel(page).locator(".n-bandeja")).toHaveCount(0);
  await expect(ultimo(page).getByRole("progressbar")).toBeVisible();
  await expect(ultimo(page)).toContainText("Así quedó la lona");
  await expect(ultimo(page).getByRole("progressbar")).toHaveCount(0);
  await ultimo(page).getByRole("button", { name: /Ver foto/ }).click();
  const grande = page.locator(".n-visor .n-gf img").last();
  await expect.poll(() => grande.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(2000);
  // Lo que se guarda pesa mucho menos que lo que se eligió.
  const pesa = await grande.evaluate(async (i: HTMLImageElement) => (await (await fetch(i.src)).blob()).size);
  expect(pesa).toBeLessThan(f.buffer.length / 3);
  // El menú y el tablero siguen en su lugar detrás.
  expect((await page.locator(".n-riel").boundingBox())!.width).toBeLessThan(80);
  await page.keyboard.press("Escape");
  await expect(page.locator(".n-visor")).toHaveCount(0);
  await expect(campo(page)).toBeVisible();
});

test("varios a la vez: el PDF con su primera página y la hoja con su tipo, en orden", async ({ page }) => {
  await chatConAna(page);
  await elegir(page, [pdf(), hoja()]);
  await expect(panel(page).locator(".n-bandeja li:not(.carga)")).toHaveCount(2);
  await expect(panel(page).locator(".n-bandeja img")).toHaveCount(1);
  await panel(page).getByRole("button", { name: "Enviar", exact: true }).click();
  const docs = panel(page).locator(".n-pieza > .n-doc");
  await expect(docs).toHaveCount(2);
  await expect(docs.first()).toContainText("Brief hotel.pdf");
  await expect(docs.first().locator("img.n-pag")).toBeVisible();
  await expect(docs.last()).toContainText("XLSX · 47 KB");
  await axe(page, "chat con archivos");
});

test("si pesa más de 10 MB dice por dónde mandarlo", async ({ page }) => {
  await chatConAna(page);
  await elegir(page, hoja("video final.mov", 11 * 1024 * 1024));
  await expect(aviso(page)).toContainText("pesa 11 MB y el tope es 10 MB");
  await expect(panel(page).locator(".n-bandeja")).toHaveCount(0);
});

test("se puede pegar, soltar y quitar antes de enviar", async ({ page }) => {
  await chatConAna(page);
  await lanzar(page, '.n-pie input[type="text"]', "paste", await foto(page, "captura.jpg", 900, 600));
  await expect(panel(page).locator(".n-bandeja li")).toHaveCount(1);
  await lanzar(page, ".n-pg:not([inert])", "dragenter", hoja());
  await expect(panel(page).locator(".n-suelta-aqui")).toBeVisible();
  await lanzar(page, ".n-pg:not([inert])", "drop", hoja());
  await expect(panel(page).locator(".n-suelta-aqui")).toHaveCount(0);
  await expect(panel(page).locator(".n-bandeja li")).toHaveCount(2);
  await panel(page).getByRole("button", { name: /Quitar Presupuesto/ }).click();
  await expect(panel(page).locator(".n-bandeja li")).toHaveCount(1);
});

test("una liga enseña su vista previa antes y después de enviar", async ({ page }) => {
  await chatConAna(page);
  await campo(page).fill("Mira https://ejemplo.com/fotos");
  const previa = panel(page).locator(".n-por-liga");
  await expect(previa).toContainText("Fotos del evento en Mérida");
  await axe(page, "vista previa de una liga");
  await campo(page).press("Enter");
  await expect(previa).toHaveCount(0);
  const tarjeta = ultimo(page).locator("a.n-liga");
  await expect(tarjeta).toContainText("Selección final");
  await expect(tarjeta).toHaveAttribute("href", "https://ejemplo.com/fotos");
  await expect(ultimo(page).locator("a.n-href")).toHaveText("ejemplo.com/fotos");
  // Al llegar la tarjeta el chat sigue hasta abajo.
  await expect.poll(() => panel(page).locator(".n-ch").evaluate((e) => Math.round(e.scrollHeight - e.scrollTop - e.clientHeight))).toBeLessThanOrEqual(2);
  // Enter sin esperar a que cargue: también llega con tarjeta.
  await campo(page).fill("we.ejemplo.com/otra");
  await campo(page).press("Enter");
  await expect(ultimo(page).locator("a.n-liga")).toContainText("we.ejemplo.com");
  // Quitarla antes de enviar deja solo la liga.
  await campo(page).fill("https://ejemplo.com/tercera");
  await previa.getByRole("button", { name: "Quitar vista previa" }).click();
  await campo(page).press("Enter");
  await expect(ultimo(page)).toContainText("ejemplo.com/tercera");
  await expect(ultimo(page).locator("a.n-liga")).toHaveCount(0);
});

test("en una ficha mía: adjuntar en «Más detalles», queda a la vista y se quita", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await ficha(page, "Armar caso de éxito").click();
  await expect(panel(page).locator(".n-archivos ul")).toHaveCount(0);
  await panel(page).getByRole("button", { name: /Más detalles/ }).click();
  await expect(panel(page).getByRole("button", { name: "Adjuntar archivo" })).toBeVisible();
  await panel(page).getByLabel("Archivos para la ficha").setInputFiles(pdf());
  await expect(panel(page).locator("button.n-fila")).toContainText("Brief hotel.pdf");
  await axe(page, "ficha con archivos");
  await panel(page).getByRole("button", { name: "Menos detalles" }).click();
  await expect(panel(page).locator("button.n-fila")).toBeVisible();
  await panel(page).getByRole("button", { name: "Quitar Brief hotel.pdf" }).click();
  await expect(panel(page).locator("button.n-fila")).toHaveCount(0);
});


// ── Al crear (docs/02, sección 45) ──

async function abrirCrear(page: Page) {
  await abrirTablero(page, "?nuevo");
  await page.keyboard.press("n");
  const crear = page.locator("dialog.n-crear");
  await expect(crear).toBeVisible();
  return crear;
}

test("al crear se adjunta: se quita, se guarda y al abrirla ahí está", async ({ page }) => {
  const crear = await abrirCrear(page);
  await crear.getByLabel("Título").fill("Revisar el brief del hotel");
  await crear.getByLabel("Archivos para el pendiente").setInputFiles([pdf(), hoja()]);
  await expect(crear.locator(".n-bandeja li:not(.carga)")).toHaveCount(2);
  await axe(page, "crear con archivos");
  await crear.locator(".n-bandeja button").last().click();
  await expect(crear.locator(".n-bandeja li")).toHaveCount(1);
  await crear.getByRole("button", { name: "Agregar", exact: true }).click();
  await expect(crear).toHaveCount(0);
  await ficha(page, "Revisar el brief del hotel").click();
  await expect(panel(page).getByRole("list", { name: "Archivos" }).getByRole("listitem")).toHaveCount(1);
  await expect(panel(page).getByRole("list", { name: "Archivos" })).toContainText("Brief hotel.pdf");
});

test("al pedírselo a alguien, el archivo viaja con la tarea", async ({ page }) => {
  const crear = await abrirCrear(page);
  await crear.getByLabel("Título").fill("Diseñar el botón de Reservar");
  await crear.getByRole("button", { name: /Para quién/ }).click();
  await page.locator(".n-pop").getByText("Ana Ríos").click();
  await crear.getByLabel("Archivos para el pendiente").setInputFiles(pdf());
  await expect(crear.locator(".n-bandeja li:not(.carga)")).toHaveCount(1);
  await crear.getByRole("button", { name: "Pedírselo a Ana" }).click();
  await expect(crear).toHaveCount(0);
  await page.keyboard.press("f");
  await page.locator("dialog.n-buscar input").fill("Diseñar el botón de Reservar");
  await page.locator("dialog.n-buscar").getByText("Diseñar el botón de Reservar").first().click();
  // Recogido ya dice que trae un archivo; al abrirlo, cuál.
  const detalles = panel(page).getByRole("button", { name: /^Detalles/ });
  await expect(detalles).toContainText("1 archivo");
  await detalles.click();
  await expect(panel(page).getByRole("list", { name: "Archivos" })).toContainText("Brief hotel.pdf");
});

test("si pesa de más lo dice en la misma ventana, y no se pierde lo escrito", async ({ page }) => {
  const crear = await abrirCrear(page);
  await crear.getByLabel("Título").fill("Subir el video");
  await crear.getByLabel("Archivos para el pendiente").setInputFiles({ name: "video.mp4", mimeType: "video/mp4", buffer: Buffer.alloc(11 * 1024 * 1024) });
  await expect(crear.getByRole("alert")).toContainText("pesa 11 MB y el tope es 10 MB");
  await expect(crear.locator(".n-bandeja")).toHaveCount(0);
  await lanzar(page, "dialog.n-crear form", "drop", pdf());
  await expect(crear.locator(".n-bandeja li:not(.carga)")).toHaveCount(1);
  await expect(crear.getByRole("alert")).toHaveCount(0);
  await expect(crear.getByLabel("Título")).toHaveValue("Subir el video");
});
