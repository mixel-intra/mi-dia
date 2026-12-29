// El visor, el perfil y las reacciones (docs/02, secciones 47 y 48), contra /prueba?nuevo&fotos.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { pdf } from "./archivos-de-prueba";
import { abrirTablero } from "./ayudas";

const panel = (page: Page) => page.locator(".n-panel .n-pg:not([inert])");
const visor = (page: Page) => page.getByRole("dialog", { name: "Fotos y archivos" });

async function chatCon(page: Page, quien: RegExp) {
  await abrirTablero(page, "?nuevo&fotos");
  await page.locator(".n-tres").click();
  await page.locator(".n-chats").getByRole("button", { name: quien }).click();
  await expect(panel(page).locator('.n-pie input[type="text"]')).toBeVisible();
}

async function axe(page: Page, donde: string) {
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.waitForTimeout(800);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).exclude("nextjs-portal").analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")} ${v.nodes[0].failureSummary}`), donde).toEqual([]);
}

test("cinco fotos seguidas van juntas; se recorren con flechas, tira y teclado", async ({ page }) => {
  await chatCon(page, /Ana Ríos/);
  await expect(panel(page).locator(".n-mos .n-img")).toHaveCount(5);
  await panel(page).getByRole("button", { name: "Ver foto tarde.jpg" }).click();
  const v = visor(page);
  await expect(v.locator(".n-varr")).toContainText("Ana Ríos");
  const puesta = v.locator(".n-vtira [aria-current]");
  await expect(puesta).toHaveAccessibleName("Ver tarde.jpg");
  await page.keyboard.press("ArrowRight");
  await expect(puesta).toHaveAccessibleName("Ver silla.jpg");
  await v.hover();
  await v.getByRole("button", { name: "Anterior" }).click();
  await expect(puesta).toHaveAccessibleName("Ver tarde.jpg");
  await axe(page, "visor");
  // El Word es el último: no hay siguiente y se descarga.
  await v.getByRole("button", { name: "Ver Textos de la página.docx" }).click({ force: true });
  await expect(v.getByRole("link", { name: "Descargar", exact: true })).toHaveAttribute("download", "Textos de la página.docx");
  await expect(v.getByRole("button", { name: "Siguiente" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(v).toHaveCount(0);
  await expect(panel(page).locator(".n-mos")).toBeVisible();
});

test("un clic acerca la foto, otro la regresa; afuera se cierra", async ({ page }) => {
  await chatCon(page, /Ana Ríos/);
  await panel(page).getByRole("button", { name: "Ver foto nieve.jpg" }).click();
  const foto = visor(page).locator(".n-lam:not([inert]) .n-gf");
  await page.waitForTimeout(600);
  await foto.click();
  await expect(foto).toHaveClass(/cerca/);
  await page.waitForTimeout(450);
  await page.mouse.click(640, 360);
  await expect(foto).not.toHaveClass(/cerca/);
  await page.waitForTimeout(450);
  await page.mouse.click(100, 150);
  await expect(visor(page)).toHaveCount(0);
});

test("un PDF se lee sin salir", async ({ page }) => {
  await chatCon(page, /Ana Ríos/);
  await panel(page).getByLabel("Archivos para enviar").setInputFiles(pdf());
  await expect(panel(page).locator(".n-bandeja img")).toHaveCount(1);
  await panel(page).getByRole("button", { name: "Enviar", exact: true }).click();
  await panel(page).getByRole("button", { name: /Brief hotel.pdf/ }).click();
  const pagina = visor(page).getByRole("img", { name: "Página 1 de 1" });
  await expect.poll(() => pagina.evaluate((c: HTMLCanvasElement) => c.width)).toBeGreaterThan(500);
});

test("el nombre abre su perfil: estado, archivos, pendientes y el saludo", async ({ page }) => {
  await chatCon(page, /Ana Ríos/);
  await panel(page).getByRole("button", { name: /Ana Ríos/ }).click();
  const p = panel(page);
  await expect(p.getByRole("heading", { name: "Ana Ríos" })).toBeVisible();
  await expect(p.locator(".n-perfil > p.si")).toHaveText("En línea");
  await expect(p.locator(".n-globo")).toHaveText("En junta hasta las 2");
  await expect(p.getByRole("link", { name: "Correo" })).toHaveAttribute("href", /^mailto:/);
  await axe(page, "perfil");
  await p.getByRole("button", { name: /Saludar a Ana/ }).click();
  await expect(p.locator(".n-globo")).toHaveText(/^Hola, /);
  await expect(p.locator(".n-globo")).toHaveText("En junta hasta las 2");
  await p.getByRole("button", { name: /^Fotos y archivos/ }).click();
  await expect(panel(page).locator(".n-rej button")).toHaveCount(6);
  await panel(page).getByRole("button", { name: "Regresar" }).click();
  await panel(page).getByRole("button", { name: "Mensaje" }).click();
  // Regresa al mismo chat: cerrarlo cierra el panel.
  await expect(panel(page).locator(".n-mos")).toBeVisible();
  await panel(page).getByRole("button", { name: "Cerrar" }).click();
  await expect(page.locator(".n-panel")).toHaveCount(0);
});

test("de quien no está dice hace cuánto estuvo", async ({ page }) => {
  await chatCon(page, /Diego Lara/);
  await expect(panel(page).locator(".n-quien small")).toHaveText("Hace 12 min");
});

test("reacciono, la cambio y la quito; el pixelito de Claude es una de ellas", async ({ page }) => {
  await chatCon(page, /Ana Ríos/);
  const m = panel(page).locator(".n-g", { hasText: "¿Te mando la liga?" });
  const elegir = async (nombre: string) => {
    await m.hover();
    await m.getByRole("button", { name: "Reaccionar" }).click();
    const caja = page.getByRole("group", { name: "Reaccionar" });
    await expect(caja.getByRole("button")).toHaveCount(7);
    await caja.getByRole("button", { name: nombre, exact: true }).click();
    await expect(caja).toHaveCount(0);
  };
  await elegir("Gracias");
  await expect(m.locator(".n-rea")).toHaveAccessibleName("Tú: Gracias");
  await elegir("Claude");
  await expect(m.locator(".n-rea")).toHaveAccessibleName("Tú: Claude");
  await expect(m.locator(".n-rea svg")).toBeVisible();
  await axe(page, "chat con reacción");
  await m.locator(".n-rea").click();
  await expect(m.locator(".n-rea")).toHaveCount(0);
});

test("la reacción va debajo del mensaje y no se repite el pixelito en lo que mandó Claude", async ({ page }) => {
  await chatCon(page, /Ana Ríos/);
  const m = panel(page).locator(".n-g.yo", { hasText: "¿Mañana sí hay junta con el hotel?" }).first();
  const pie = panel(page).locator(".n-h", { hasText: "Mensaje de Claude" }).first();
  await expect(pie.locator("svg")).toHaveCount(1);
  await m.scrollIntoViewIfNeeded();
  await m.hover();
  await m.getByRole("button", { name: "Reaccionar" }).click();
  await page.getByRole("group", { name: "Reaccionar" }).getByRole("button", { name: "Claude", exact: true }).click();
  await expect(pie.locator("svg")).toHaveCount(0);
  await page.waitForTimeout(800);
  const b = (await m.boundingBox())!;
  const r = (await m.locator(".n-rea").boundingBox())!;
  const h = (await pie.boundingBox())!;
  expect(r.y).toBeGreaterThanOrEqual(b.y + b.height);
  expect(h.y).toBeGreaterThanOrEqual(r.y + r.height - 1);
});
