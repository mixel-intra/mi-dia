// El diseño nuevo (docs/02, sección 34) en escritorio, contra /prueba?nuevo.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, alFinalDe, arrastrarConRaton, aviso, columna, ficha, titulos } from "./ayudas";

const panel = (page: Page) => page.locator(".n-panel");
const elegir = (page: Page, texto: string) => page.locator(".n-pop [role^=menuitem]", { hasText: texto }).first().click();
const dato = (page: Page, nombre: string) => panel(page).locator(".n-dato", { hasText: nombre }).first();

async function axe(page: Page, donde: string) {
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.waitForTimeout(700);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).exclude("nextjs-portal").analyze();
  const r = violations.map((v) => ({ regla: v.id, nodos: v.nodes.slice(0, 5).map((n) => `${n.target.join(" ")} → ${n.failureSummary?.split("\n")[1]}`) }));
  expect(r, `${donde}: ${JSON.stringify(r, null, 2)}`).toEqual([]);
}

test("el inicio dice qué espera, lleva a su lugar y Esc va y viene", async ({ page }) => {
  await abrirTablero(page, "?nuevo&home&visto");
  const inicio = page.locator(".n-inicio");
  await expect(inicio.locator("h1")).toBeVisible();
  await expect(inicio.locator(".n-cuentas button")).toHaveText([/para hoy/, /por revisar/, /mensajes?/]);
  await page.keyboard.press("Escape");
  await expect(inicio).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(inicio).toBeVisible();
  await inicio.getByRole("button", { name: /por revisar/ }).click();
  await expect(page.locator("dialog.drawer[open]")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator(".n-logo").click();
  await inicio.getByRole("button", { name: /mensaje/ }).click();
  await expect(page.locator(".chats-panel")).toBeVisible();
});

test("«+» crea con título, fecha y etiqueta, y se deshace", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.keyboard.press("n");
  const d = page.locator("dialog.n-crear");
  await expect(d.getByRole("button", { name: "Agregar" })).toBeDisabled();
  await d.getByLabel("Título").fill("Pedir la factura del salón");
  await d.getByRole("button", { name: /^Para cuándo/ }).click();
  await elegir(page, "Mañana");
  await d.getByRole("button", { name: "Etiqueta" }).click();
  await elegir(page, "Finanzas");
  await d.getByLabel("Título").press("Enter");
  await expect(d).toHaveCount(0);
  const nueva = ficha(page, "Pedir la factura del salón");
  await expect(nueva).toContainText("Mañana");
  await expect(nueva).toContainText("Finanzas");
  expect((await titulos(page, "todo"))[0]).toBe("Pedir la factura del salón");
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(nueva).toHaveCount(0);
});

test("«+» para otra persona la envía", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-fab").click();
  const d = page.locator("dialog.n-crear");
  await d.getByLabel("Título").fill("Mandar el logo en vectores");
  await d.getByRole("button", { name: /^Para quién/ }).click();
  await elegir(page, "Sofía");
  await d.getByRole("button", { name: "Enviar a Sofía" }).click();
  await expect(aviso(page)).toContainText("Sofía");
  await expect(ficha(page, "Mandar el logo en vectores")).toHaveCount(0);
});

test("la ficha guarda cada cambio sin botón de guardar", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await ficha(page, "Definir oferta de enero").click();
  const p = panel(page);
  await p.getByLabel("Título").fill("Definir la oferta de enero");
  await p.getByLabel("Título").press("Enter");
  await expect(ficha(page, "Definir la oferta de enero")).toBeVisible();

  await p.getByLabel("En qué va").fill("Faltan los bonos");
  await p.getByLabel("En qué va").press("Enter");
  await expect(p.locator(".n-ultimo")).toContainText("Faltan los bonos");
  await expect(p.locator(".n-ultimo time")).toHaveText("Ahora");
  await expect(p.getByLabel("Actualizar estatus")).toHaveValue("");
  await expect(ficha(page, "Definir la oferta").locator(".n-estatus")).toHaveText("Faltan los bonos");
  await p.getByRole("button", { name: /^Movimientos/ }).click();
  await expect(p.locator(".n-mov li").first()).toContainText("Cambio de estatus: Faltan los bonos");

  await dato(page, "Para").getByRole("button").click();
  await elegir(page, "Hoy");
  await expect(ficha(page, "Definir la oferta").locator(".n-meta")).toContainText("Hoy");
  await dato(page, "Estado").getByRole("button").click();
  await elegir(page, "En revisión");
  await expect(columna(page, "review")).toContainText("Definir la oferta de enero");

  // A medio escribir, abrir otra ficha guarda lo escrito en la primera.
  await p.getByLabel("Notas").fill("Ver con Ana");
  await ficha(page, "Armar caso de éxito").click();
  await expect(p.getByLabel("Título")).toHaveValue(/Armar caso de éxito/);
  await expect(p.getByLabel("Notas")).not.toHaveValue("Ver con Ana");
  await ficha(page, "Definir la oferta").click();
  await expect(p.getByLabel("Notas")).toHaveValue("Ver con Ana");

  // Esc cierra el panel, no el tablero, también a medio escribir.
  await p.getByLabel("Notas").fill("Ver con Ana y Diego");
  await page.keyboard.press("Escape");
  await expect(p).toHaveCount(0);
  await expect(page.locator(".n-inicio")).toHaveCount(0);
  await expect(ficha(page, "Definir la oferta")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(p.getByLabel("Notas")).toHaveValue("Ver con Ana y Diego");
});

test("avance, repetir y etiqueta viven en «Más detalles»; eliminar se deshace", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await ficha(page, "Armar caso de éxito").click();
  const p = panel(page);
  await expect(dato(page, "Avance")).toHaveCount(0);
  await p.getByRole("button", { name: "Más detalles" }).click();
  await p.getByLabel("Avance").focus();
  await page.keyboard.press("PageUp");
  await expect(ficha(page, "Armar caso de éxito").locator(".n-barra")).toBeVisible();
  await dato(page, "Repetir").getByRole("button").click();
  await elegir(page, "Cada semana");
  await expect(dato(page, "Repetir")).not.toContainText("No se repite");
  await dato(page, "Etiqueta").getByRole("button").click();
  await page.getByPlaceholder("Nueva etiqueta").fill("Clientes");
  await page.keyboard.press("Enter");
  await expect(ficha(page, "Armar caso de éxito")).toContainText("Clientes");
  await p.getByRole("button", { name: "Más opciones" }).click();
  await elegir(page, "Eliminar");
  await expect(ficha(page, "Armar caso de éxito")).toHaveCount(0);
  await expect(p).toHaveCount(0);
  await aviso(page).getByRole("button", { name: "Deshacer" }).click();
  await expect(ficha(page, "Armar caso de éxito")).toBeVisible();
});

test("arrastrar sigue igual", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  const fin = await alFinalDe(page, "doing");
  await arrastrarConRaton(page, ficha(page, "Cotizar licencias"), fin.x, fin.y);
  expect((await titulos(page, "doing")).at(-1)).toContain("Cotizar licencias");
  await expect(panel(page)).toHaveCount(0);
});

test("palomear y archivar", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await ficha(page, "Cotizar licencias").getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(columna(page, "done")).toContainText("Cotizar licencias");
  // Ya hecha, no se ofrece pedir visto bueno: eso lo decide quien manda la tarea.
  await ficha(page, "Cotizar licencias").click();
  await expect(panel(page).getByLabel("Notas")).toBeVisible();
  await expect(panel(page)).not.toContainText(/visto bueno|lo revise/i);
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await columna(page, "done").getByRole("button", { name: "Archivar lo hecho" }).click();
  await expect(columna(page, "done").locator(".card", { hasText: "Conectar API" })).toHaveCount(0);
  await expect(ficha(page, "Cotizar licencias")).toBeVisible(); // lo de hoy se queda hasta mañana
  await columna(page, "done").getByRole("button", { name: /^Archivo/ }).click();
  await expect(page.locator("dialog.find[open]")).toContainText("Conectar API");
});

test("avisos a la derecha: cada uno lleva a su lugar", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-campana").click();
  const p = panel(page);
  await expect(p.getByRole("heading", { name: "Avisos" })).toBeVisible();
  await p.locator(".n-aviso", { hasText: "Diego te avisó que urge" }).click();
  await expect(p.getByLabel("Título")).toHaveValue(/Aprobar el presupuesto/);
  await expect(p.locator(".msg-sys")).toContainText("Diego avisó que urge");
  await p.getByRole("button", { name: "Cerrar" }).click();
  await page.locator(".n-campana").click();
  await p.getByRole("button", { name: "Marcar todo visto" }).click();
  await expect(p.getByRole("button", { name: "Marcar todo visto" })).toHaveCount(0);
  await expect(page.locator(".n-campana .n-punto")).toHaveCount(0);
});

test("nunca dice «toque»: se avisa que urge", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-dos").click();
  const d = page.locator("dialog.drawer[open]");
  await d.locator(".s-row, .srow, [class*=row]").filter({ hasText: "Probar el flujo" }).first().click();
  await d.getByRole("button", { name: "Avisar que urge" }).first().click();
  await expect(d.getByRole("alertdialog")).toContainText("que urge?");
  await d.getByRole("alertdialog").getByRole("button", { name: "Avisar", exact: true }).click();
  await expect(d.locator(".nudged")).toContainText("Urge");
  expect(await page.locator("body").innerText()).not.toMatch(/toque/i);
});

test("filtrar por etiqueta y quitar el filtro", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  const antes = await page.locator(".card").count();
  await page.locator(".n-chip").click();
  await elegir(page, "Ventas");
  await expect(page.locator(".n-chip")).toContainText("Ventas");
  await expect.poll(() => page.locator(".card").count()).toBeLessThan(antes);
  await page.locator(".n-chip").click();
  await elegir(page, "Todas");
  await expect(page.locator(".card")).toHaveCount(antes);
});

test("fondo, tema y animaciones se recuerdan; las animaciones vienen prendidas", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  const abrirMenu = () => page.locator(".n-yo").click();
  await abrirMenu();
  await page.locator(".n-fondos").getByRole("button", { name: "Planeta" }).click();
  await expect(page.locator(".n-estrella").first()).toBeAttached();
  await expect(page.locator(".n-nave")).toHaveCount(2);
  const sw = page.getByRole("switch", { name: "Animaciones de fondo" });
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await sw.click();
  await expect(page.locator(".n-detalles")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Modo claro" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-nuevo", "claro");
  await expect(page.locator("html")).toHaveAttribute("data-foto", "planeta");
  await expect(page.locator(".n-detalles")).toHaveCount(0);
  await abrirMenu();
  await page.locator(".n-fondos").getByRole("button", { name: "Montaña" }).click();
  await page.getByRole("switch", { name: "Animaciones de fondo" }).click();
  // Montaña y las ciudades no llevan nada encima.
  await expect(page.locator(".n-detalles")).toHaveCount(0);
  await page.locator(".n-fondos").getByRole("button", { name: "Nieve" }).click();
  await expect(page.locator(".n-copo").first()).toBeAttached();
});

test("Configuración no habla de lo que ya no está", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-yo").click();
  await elegir(page, "Configuración");
  const d = page.locator("dialog.settings[open]");
  await expect(d).not.toContainText(/racha|empiezas tu día/i);
  await d.getByRole("button", { name: "Se repiten" }).click();
  await expect(d).not.toContainText(/Jornada|columna/);
  await d.getByRole("button", { name: "Atajos" }).click();
  await expect(d).not.toContainText("Cambiar de vista");
});

test("con movimiento reducido no hay animaciones de fondo", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("mi-dia:n-fondo", "nieve"));
  await abrirTablero(page, "?nuevo");
  await expect(page.locator(".n-detalles")).toBeHidden();
});

for (const tema of ["oscuro", "claro"]) {
  test(`accesibilidad en ${tema}`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.addInitScript((t) => localStorage.setItem("mi-dia:n-tema", t), tema);
    await abrirTablero(page, "?nuevo&home&espera");
    await axe(page, "inicio");
    await page.keyboard.press("Enter");
    await expect(page.locator(".n-inicio")).toHaveCount(0);
    await axe(page, "tablero");
    await ficha(page, "Aprobar el presupuesto").click();
    await axe(page, "ficha");
    await page.keyboard.press("Escape");
    await page.locator(".n-campana").click();
    await axe(page, "avisos");
    await page.keyboard.press("Escape");
    await page.locator(".n-yo").click();
    await axe(page, "menú");
    await page.keyboard.press("Escape");
    await page.keyboard.press("n");
    await axe(page, "crear");
  });
}
