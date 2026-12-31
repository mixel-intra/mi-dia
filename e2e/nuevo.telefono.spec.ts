// El diseño nuevo (docs/02, sección 34) en teléfono, contra /prueba?nuevo.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { abrirTablero, aviso, ficha } from "./ayudas";

test("se entra deslizando, se crea con el «+» de abajo y la ficha es la pantalla", async ({ page }) => {
  await abrirTablero(page, "?nuevo&home");
  const inicio = page.locator(".n-inicio");
  await expect(inicio).toContainText("Desliza hacia arriba");
  const cdp = await page.context().newCDPSession(page);
  const toque = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: y === undefined ? [] : [{ x: 190, y }] });
  await toque("touchStart", 700);
  for (let y = 660; y >= 380; y -= 40) await toque("touchMove", y);
  await toque("touchEnd");
  await expect(inicio).toHaveCount(0);

  await page.locator(".n-fab").tap();
  const d = page.locator("dialog.n-crear");
  await d.getByLabel("Título").fill("Llamar al hotel");
  await d.getByRole("button", { name: "Agregar" }).tap();
  // En el teléfono se empieza por Hoy, y lo nuevo cae en la columna a la vista.
  await expect(aviso(page)).toContainText("Agregado a Hoy");
  await expect(ficha(page, "Llamar al hotel")).toBeInViewport();
  await ficha(page, "Llamar al hotel").tap();
  const panel = page.locator(".n-panel");
  await expect.poll(async () => (await panel.boundingBox())?.x).toBe(0);
  expect((await panel.boundingBox())!.width).toBe(390);
  await panel.getByRole("button", { name: "Regresar" }).tap();
  await expect(panel).toHaveCount(0);
});

test("nada se sale de la pantalla ni la desplaza", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  const ancho = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(await ancho()).toBeLessThanOrEqual(0);
  await page.locator(".n-abremenu").tap();
  await page.locator(".n-yo").tap();
  const caja = (await page.locator(".n-pop").boundingBox())!;
  expect(caja.x).toBeGreaterThanOrEqual(0);
  expect(caja.x + caja.width).toBeLessThanOrEqual(390);
  expect(caja.y).toBeGreaterThanOrEqual(0);
  await page.getByRole("menuitem", { name: "Modo claro" }).tap();
  await expect(page.locator("html")).toHaveAttribute("data-nuevo", "claro");
  expect(await ancho()).toBeLessThanOrEqual(0);
});

test("en el chat, deslizar responde y dejar presionado destaca", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-abremenu").tap();
  await page.locator(".n-tres").tap();
  await page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ }).tap();
  const p = page.locator(".n-panel");
  const m = p.locator(".n-g", { hasText: "¿Te mando la liga?" });
  await expect.poll(async () => (await p.boundingBox())?.x).toBe(0);
  await page.waitForTimeout(500);
  const c = (await m.boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  const dedo = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y: c.y + c.height - 12 }] });
  await dedo("touchStart", c.x + 20);
  for (let d = 15; d <= 105; d += 15) await dedo("touchMove", c.x + 20 + d);
  await dedo("touchEnd");
  await expect(p.locator(".n-cita")).toContainText("Respondes a Ana");
  await p.getByRole("button", { name: "Cancelar respuesta" }).tap();

  await page.waitForTimeout(400);
  const c2 = (await m.boundingBox())!;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c2.x + 20, y: c2.y + c2.height - 12 }] });
  await page.waitForTimeout(600);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.locator(".n-pop").getByRole("menuitem", { name: "Destacar" }).tap();
  await expect(m.getByRole("button", { name: "Quitar de destacados" })).toBeAttached();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("el menú de abajo está recogido: se abre al tocarlo o al subir y se recoge al bajar", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  const menu = page.locator(".n-abremenu");
  const barra = page.locator(".n-riel button");
  await expect(menu).toBeVisible();
  await expect(barra.first()).toBeHidden();
  await menu.tap();
  await expect(page.locator(".n-riel button:visible")).toHaveCount(6);
  await page.locator(".n-esc h1").tap();
  await expect(menu).toBeVisible();

  await page.addStyleTag({ content: ".list.n-lista{flex:none!important;height:220px!important}" });
  const lista = page.locator("#col-doing .n-lista");
  const a = (y: number) => lista.evaluate((el, y) => el.scrollTo(0, y), y);
  await a(20);
  await page.waitForTimeout(100);
  await a(120);
  await page.waitForTimeout(100);
  await expect(menu).toBeVisible();
  await a(60);
  await expect(page.locator(".n-cuatro")).toBeVisible();
  await a(140);
  await expect(menu).toBeVisible();

  await menu.tap();
  await page.locator(".n-cuatro").tap();
  await expect(page.locator(".n-panel").getByRole("heading", { name: "Avisos" })).toBeVisible();
});

test("los puntitos llevan a cada columna y Recibidos vacío no sale", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  const puntos = page.getByRole("group", { name: "Columnas" });
  await expect(puntos.getByRole("button")).toHaveCount(5);
  await puntos.getByRole("button", { name: "Ir a Hecho" }).tap();
  await expect(page.locator("#col-done")).toBeInViewport({ ratio: 0.9 });
  await expect(puntos.getByRole("button", { name: "Ir a Hecho" })).toHaveAttribute("aria-current", "true");
  await page.goto("/prueba?nuevo&vacio");
  await expect(page.locator("#col-todo")).toBeVisible();
  await expect(page.locator("#col-inbox")).toHaveCount(0);
  await expect(puntos.getByRole("button")).toHaveCount(4);
});

for (const tema of ["oscuro", "claro"]) {
  test(`un solo filtro, con pastillas que se quitan; accesible en ${tema}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("mi-dia:n-tema", t), tema);
    await abrirTablero(page, "?nuevo&visto&muchos");
    await page.locator(".n-abremenu").tap();
    await page.locator(".n-dos").tap();
    const filtrar = page.getByRole("button", { name: "Filtrar" });
    const elegir = async (texto: string) => {
      await filtrar.tap();
      await page.locator(".n-pop [role^=menuitem]", { hasText: texto }).tap();
    };
    const antes = await page.locator(".n-carta").count();
    await elegir("Por revisar");
    await elegir("Marketing");
    await expect(page.locator(".n-carta")).toHaveCount(1);
    await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
    await page.locator(".n-abremenu").tap();
    await page.waitForTimeout(700);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).exclude("nextjs-portal").analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    await page.getByRole("button", { name: "Quitar filtro Por revisar" }).tap();
    await page.getByRole("button", { name: "Quitar filtro Marketing" }).tap();
    await expect(page.locator(".n-pastillas")).toHaveCount(0);
    await expect(page.locator(".n-carta")).toHaveCount(antes);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test("en el chat la flecha va junto al nombre y los mensajes pasan por debajo", async ({ page }) => {
  await abrirTablero(page, "?nuevo&visto");
  await page.locator(".n-abremenu").tap();
  await page.locator(".n-tres").tap();
  await page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ }).tap();
  const p = page.locator(".n-panel .n-pg:not([inert])");
  const flecha = p.getByRole("button", { name: "Regresar" });
  await page.waitForTimeout(600);
  const a = (await flecha.boundingBox())!;
  const b = (await p.locator(".n-quien").boundingBox())!;
  expect(b.x - (a.x + a.width)).toBeLessThan(12);
  expect((await p.locator(".n-ch").boundingBox())!.y).toBeLessThan(a.y);
  // Hasta arriba, lo primero no queda tapado.
  await p.locator(".n-ch").evaluate((el) => el.scrollTo(0, 0));
  expect((await p.locator(".n-tl > *").first().boundingBox())!.y).toBeGreaterThan(a.y + a.height);
  await flecha.tap();
  await expect(page.locator(".n-panel")).toHaveCount(0);
  await expect(page.locator(".n-chats")).toBeVisible();
});

test("en la ficha, la plática va abierta al final; dejar presionado lo mío da Editar y Eliminar", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-abremenu").tap();
  await page.getByRole("button", { name: /Avisos/ }).first().tap();
  const p = page.locator(".n-panel");
  await p.locator(".n-aviso", { hasText: "Diego te avisó que urge" }).tap();
  await expect(p.getByRole("button", { name: /^Detalles/ })).toHaveAttribute("aria-expanded", "false");
  const campo = p.locator(".n-pie textarea");
  await expect(campo).toBeInViewport();
  await campo.fill("Falta una firma");
  await p.getByRole("button", { name: "Enviar", exact: true }).tap();
  const mia = p.locator(".n-g", { hasText: "Falta una firma" });
  await expect(mia.locator(".n-acs")).toHaveCount(1);
  await expect(mia).toBeInViewport();
  await page.waitForTimeout(700);
  await page.screenshot({ path: test.info().outputPath("ficha.png") });
  const c = (await mia.boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x + 20, y: c.y + 12 }] });
  await page.waitForTimeout(600);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.getByRole("menuitem", { name: "Eliminar" })).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: test.info().outputPath("menu.png") });
  await page.getByRole("menuitem", { name: "Editar" }).tap();
  await page.getByLabel("Editar mensaje").fill("Faltan dos firmas");
  await page.getByRole("button", { name: "Guardar" }).tap();
  await expect(p.locator(".n-g", { hasText: "Faltan dos firmas" })).toHaveCount(1);
  await p.getByRole("button", { name: /^Detalles/ }).tap();
  await expect(p.getByText("Lo pidió", { exact: true })).toBeInViewport();
  await page.waitForTimeout(500);
  await page.screenshot({ path: test.info().outputPath("detalles.png") });
});
