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

test("al pasar encima de un archivo se descarga sin abrir y, a un lado, lleva los mismos iconos que un texto", async ({ page }) => {
  await chatCon(page, /Ana Ríos/);
  await panel(page).getByLabel("Archivos para enviar").setInputFiles(pdf());
  await panel(page).getByRole("button", { name: "Enviar", exact: true }).click();
  const m = panel(page).locator(".n-g", { hasText: "Brief hotel.pdf" });
  const bajar = m.getByRole("link", { name: "Descargar Brief hotel.pdf" });
  await page.mouse.move(5, 5);
  await expect(bajar).toHaveCSS("opacity", "0");
  await m.locator(".n-pieza").hover();
  await expect(bajar).toHaveCSS("opacity", "1");
  // A un lado, lo mismo que en un mensaje de texto.
  await expect(m.locator(".n-acs button")).toHaveCount(3);
  for (const b of await m.locator(".n-acs button").all()) await expect(b).toHaveCSS("opacity", "1");
  await axe(page, "con descargar a la vista");
  const [baja] = await Promise.all([page.waitForEvent("download"), bajar.click()]);
  expect(baja.suggestedFilename()).toBe("Brief hotel.pdf");
  await expect(visor(page)).toHaveCount(0);

  const word = panel(page).locator(".n-g", { hasText: "Textos de la página.docx" });
  const [otra] = await Promise.all([page.waitForEvent("download"), word.locator(".n-doc").click()]);
  expect(otra.suggestedFilename()).toBe("Textos de la página.docx");
  await expect(visor(page)).toHaveCount(0);
  // Lo demás sigue ahí: reaccionar, responder y destacar.
  await word.locator(".n-pieza").hover();
  await expect(word.getByRole("button", { name: "Responder" })).toBeVisible();
  await word.getByRole("button", { name: "Reaccionar" }).click();
  await expect(page.getByRole("group", { name: "Reaccionar" })).toBeVisible();
  await page.keyboard.press("Escape");
  await word.locator(".n-pieza").hover();
  await word.getByRole("button", { name: "Más del mensaje" }).click();
  await page.getByRole("menuitem", { name: "Destacar" }).click();
  await expect(word.getByRole("button", { name: "Quitar de destacados" })).toBeVisible();
});

for (const ancho of [900, 1280, 1920])
  test(`los iconos de una foto mía caben a un lado, a ${ancho} px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 800 });
    await chatCon(page, /Ana Ríos/);
    await panel(page).getByLabel("Archivos para enviar").setInputFiles("public/fondos/suave/nube-manana.jpg");
    await panel(page).getByRole("button", { name: "Enviar", exact: true }).click();
    const m = panel(page).locator(".n-g.yo", { has: page.locator(".n-img") }).last();
    await m.locator(".n-pieza").hover();
    const caja = (await panel(page).boundingBox())!;
    const foto = (await m.locator(".n-pieza").boundingBox())!;
    await expect(m.locator(".n-acs button")).toHaveCount(3);
    for (const b of await m.locator(".n-acs button").all()) {
      await expect(b).toHaveCSS("opacity", "1");
      const r = (await b.boundingBox())!;
      expect(r.x).toBeGreaterThanOrEqual(caja.x);
      expect(r.x + r.width).toBeLessThanOrEqual(foto.x + 1);
    }
  });

test("abierto en grande se reacciona, se destaca y se responde", async ({ page }) => {
  await chatCon(page, /Ana Ríos/);
  await panel(page).getByRole("button", { name: "Ver foto nieve.jpg" }).click();
  const v = visor(page);
  await page.waitForTimeout(600);
  await v.getByRole("button", { name: "Reaccionar" }).click();
  await v.getByRole("group", { name: "Reaccionar" }).getByRole("button", { name: "Me encanta" }).click();
  await expect(v.getByRole("button", { name: "Reaccionar" })).toContainText("❤️");
  // Esc cierra primero las reacciones.
  await v.getByRole("button", { name: "Reaccionar" }).click();
  await page.keyboard.press("Escape");
  await expect(v.getByRole("group", { name: "Reaccionar" })).toHaveCount(0);
  await expect(v).toBeVisible();
  await v.getByRole("button", { name: "Destacar" }).click();
  await expect(v.getByRole("button", { name: "Quitar de destacados" })).toHaveAttribute("aria-pressed", "true");
  await axe(page, "visor con acciones");
  // Cada foto lleva lo suyo.
  await page.keyboard.press("ArrowRight");
  await expect(v.getByRole("button", { name: "Destacar" })).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("ArrowLeft");
  await v.getByRole("button", { name: "Responder" }).click();
  await expect(v).toHaveCount(0);
  await expect(panel(page).locator(".n-cita")).toContainText("Respondes a Ana");
  await expect(panel(page).getByLabel("Tu respuesta")).toBeFocused();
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
  await expect(p.locator(".n-globo")).toHaveText("Comiendo, regreso a las 3");
  await expect(p.getByRole("link", { name: "Correo" })).toHaveAttribute("href", /^mailto:/);
  await axe(page, "perfil");
  await p.getByRole("button", { name: /Saludar a Ana/ }).click();
  await expect(p.locator(".n-globo")).toHaveText(/^Hola, /);
  await expect(p.locator(".n-globo")).toHaveText("Comiendo, regreso a las 3");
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
