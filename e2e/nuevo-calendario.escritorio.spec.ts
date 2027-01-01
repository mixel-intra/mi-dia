// El calendario y apartar tiempo (docs/02, sección 54), contra /prueba?nuevo.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero } from "./ayudas";

const abrir = (page: Page, con = "", hora = "11:20") => abrirTablero(page, `?nuevo${con}`, new Date(`2026-12-30T${hora}:00-06:00`));
const alCalendario = (page: Page) => page.getByRole("button", { name: "Calendario", exact: true }).click();
const ficha = (page: Page) => page.locator(".card").filter({ hasText: "Armar caso de éxito" });
const reparos = async (page: Page, donde: string) => {
  await page.waitForTimeout(500);
  const { violations } = await new AxeBuilder({ page }).include(donde).analyze();
  return violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")}`);
};

test("semana, día y mes; cada calendario se oculta con un toque y se queda así", async ({ page }) => {
  // Dos revisiones de axe de la ventana completa: con la máquina ocupada no caben en 30 s.
  test.setTimeout(60_000);
  await abrir(page, "&juntas");
  await alCalendario(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Esta semana");
  await expect(page.locator(".n-sem section")).toHaveCount(7);
  expect(await reparos(page, ".n-win")).toEqual([]);
  const todas = await page.locator(".n-cosa").count();
  await page.getByRole("button", { name: "Personal", exact: true }).click();
  expect(await page.locator(".n-cosa").count()).toBeLessThan(todas);
  await expect(page.getByRole("button", { name: "Personal", exact: true })).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Semana siguiente" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("4 al 10 de enero");
  await expect(page.locator(".n-cosa").first()).toBeVisible();
  await page.getByRole("button", { name: "Hoy", exact: true }).click();
  await page.getByRole("button", { name: "31 Jue" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mañana");
  await page.getByRole("button", { name: "Mes", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Diciembre");
  expect(await reparos(page, ".n-win")).toEqual([]);
  await page.getByRole("button", { name: "Mi día", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mi día");
});

test("picar una junta abre su detalle en Mi día, desde la semana y desde el día", async ({ page }) => {
  await abrir(page, "&juntas");
  await alCalendario(page);
  await page.getByRole("button", { name: "12:00 Junta con cliente" }).click();
  const panel = page.locator(".n-panel");
  await expect(panel.getByRole("heading", { name: "Junta con cliente" })).toBeVisible();
  await expect(panel).toContainText("Hoy, 12:00 a 13:00");
  await expect(panel).toContainText("1 h · Se repite");
  await expect(panel.getByRole("link", { name: "Entrar a Junta con cliente" })).toHaveAttribute("href", /^https:\/\/meet\.google\.com\//);
  await expect(panel.getByRole("link", { name: /^Av\. Reforma 222/ })).toHaveAttribute("href", /^https:\/\/www\.google\.com\/maps\//);
  await expect(panel).toContainText("PIN 123456789");
  await expect(panel).toContainText("10 min antes, 1 día antes");
  await expect(panel.getByRole("link", { name: "ejemplo.mx/presentacion" })).toBeVisible();
  await expect(panel.getByRole("link", { name: "Propuesta 2027" })).toBeVisible();
  await expect(panel.getByRole("listitem")).toHaveText([/Laura Méndez.*Organiza.*Va$/, /Ana.*Va$/, /Tú.*Sin responder$/, /compras@cliente\.mx.*Opcional.*Sin responder$/, /Diego.*«Estoy de viaje».*No va$/]);
  expect(await reparos(page, ".n-panel")).toEqual([]);
  // Quien es del equipo lleva a su perfil, y de ahí se regresa.
  await panel.getByRole("button", { name: /^Ana/ }).click();
  await expect(page.getByRole("complementary", { name: /^Perfil de Ana/ })).toBeVisible();
  await panel.locator(".n-pg:not([inert])").getByRole("button", { name: "Regresar" }).click();
  await expect(panel.getByRole("heading", { name: "Junta con cliente" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  // Sin más datos, solo dice lo que hay.
  await page.getByRole("button", { name: "Día", exact: true }).click();
  await page.getByRole("button", { name: /Cierre de mes/ }).click();
  await expect(panel.getByRole("heading", { name: "Cierre de mes" })).toBeVisible();
  await expect(panel.locator(".n-pg:not([inert])").getByRole("button", { name: "Invitados" })).toHaveCount(0);
  expect(page.context().pages()).toHaveLength(1);
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
});

test("lo de todo el día se llama evento, no junta", async ({ page }) => {
  await abrir(page, "&juntas");
  await alCalendario(page);
  await page.getByRole("button", { name: "Todo el día Cumpleaños de Ana" }).click();
  const panel = page.getByRole("complementary", { name: "Evento", exact: true });
  await expect(panel.getByRole("heading", { name: "Cumpleaños de Ana" })).toBeVisible();
  await expect(panel).toContainText("Todo el día");
  await expect(panel.getByRole("link", { name: "Cambiarlo en Google" })).toBeVisible();
});

test("en un monitor grande, con el detalle abierto siguen a la vista los siete días y el mando", async ({ page }) => {
  await page.setViewportSize({ width: 2400, height: 1200 });
  await abrir(page, "&juntas");
  await alCalendario(page);
  await page.getByRole("button", { name: "12:00 Junta con cliente" }).click();
  const panel = page.locator(".n-panel");
  await expect(panel).toBeVisible();
  await page.waitForTimeout(700);
  const orilla = (await panel.boundingBox())!.x;
  for (const q of [".n-sem section:last-child", ".n-zoom"]) {
    const b = (await page.locator(q).boundingBox())!;
    expect(b.x + b.width, q).toBeLessThanOrEqual(orilla);
  }
  // Otra junta cambia lo que enseña el panel.
  await page.getByRole("button", { name: "9:00 Bici" }).click();
  await expect(panel.getByRole("heading", { name: "Bici" })).toBeVisible();
});

test("sin conectar, lo ofrece ahí y en Configuración; nada es de ejemplo", async ({ page }) => {
  await abrir(page);
  await alCalendario(page);
  const conectar = page.locator(".n-cal footer").getByRole("link", { name: "Conectar Google" });
  await expect(conectar).toHaveAttribute("href", "/api/calendario/google");
  await expect(page.locator(".n-cosa")).toHaveCount(0);
  expect(await reparos(page, ".n-win")).toEqual([]);
  await page.locator(".n-yo").click();
  await page.getByRole("menuitem", { name: "Configuración" }).click();
  await page.locator("dialog.settings").getByRole("button", { name: "Calendario", exact: true }).click();
  await expect(page.locator("dialog.settings").getByRole("link", { name: "Conectar Google" })).toBeVisible();
  expect(await reparos(page, "dialog.settings")).toEqual([]);
});

test("de regreso de Google abre el calendario y lo dice; si una cuenta perdió el permiso, se vuelve a conectar", async ({ page }) => {
  await abrir(page, "&juntas=falla&calendario=listo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Esta semana");
  await expect(page.getByText("Calendario conectado")).toBeVisible();
  expect(new URL(page.url()).searchParams.has("calendario")).toBe(false);
  await expect(page.locator(".n-cal footer")).toContainText("Google ya no deja ver ana@gmail.com.");
  await expect(page.getByRole("link", { name: "Volver a conectar" })).toBeVisible();
});

test("en Configuración elijo dónde se guarda lo que aparto y quito una cuenta", async ({ page }) => {
  await abrir(page, "&juntas");
  await page.locator(".n-yo").click();
  await page.getByRole("menuitem", { name: "Configuración" }).click();
  const ajustes = page.locator("dialog.settings");
  await ajustes.getByRole("button", { name: "Calendario", exact: true }).click();
  const [trabajo, personal] = ["ana@intralabs.ai", "ana@gmail.com"].map((c) => ajustes.getByRole("listitem").filter({ hasText: c }));
  await expect(trabajo).toContainText("Aquí se guarda lo que apartas");
  expect(await reparos(page, "dialog.settings")).toEqual([]);
  await personal.getByRole("button", { name: "Guardar aquí lo que aparto" }).click();
  await expect(personal).toContainText("Aquí se guarda lo que apartas");
  await trabajo.getByRole("button", { name: "Quitar ana@intralabs.ai" }).click();
  await expect(ajustes.getByRole("listitem")).toHaveCount(1);
  await personal.getByRole("button", { name: "Quitar ana@gmail.com" }).click();
  await expect(ajustes.getByRole("link", { name: "Conectar Google" })).toBeVisible();
});

test("mis juntas cuentan: apartar propone el rato que dejan, y a la que tiene llamada se entra 5 minutos antes", async ({ page }) => {
  await abrir(page, "&juntas", "11:54");
  const viene = page.locator(".n-viene");
  await expect(viene).toContainText("En 6 min");
  await expect(viene.getByRole("link")).toHaveCount(0);
  await ficha(page).click();
  await page.locator(".n-panel").getByRole("button", { name: "Apartar tiempo" }).click();
  // De 12 a 13 hay junta con el cliente.
  await expect(page.getByRole("slider", { name: "Tiempo apartado" })).toHaveAttribute("aria-valuetext", "13:00 a 14:00");
  await abrir(page, "&juntas", "11:55");
  const entrar = viene.getByRole("link", { name: "Entrar a Junta con cliente" });
  await expect(entrar).toHaveAttribute("href", /^https:\/\/meet\.google\.com\//);
  await expect(entrar).toHaveAttribute("target", "_blank");
  expect(await reparos(page, ".n-viene")).toEqual([]);
  await abrir(page, "&juntas", "12:09");
  await expect(viene).toContainText("Ya empezó");
  await expect(entrar).toBeVisible();
  await abrir(page, "&juntas", "12:10");
  await expect(viene).toHaveCount(0);
});

test("aparto tiempo: propone el primer hueco, sale en el calendario y junto al título, y lo quito", async ({ page }) => {
  await abrir(page);
  await ficha(page).click();
  const panel = page.locator(".n-panel");
  await panel.getByRole("button", { name: "Apartar tiempo" }).click();
  const rato = panel.getByRole("slider", { name: "Tiempo apartado" });
  await expect(rato).toHaveAttribute("aria-valuetext", "11:30 a 12:30");
  expect(await reparos(page, ".n-panel")).toEqual([]);
  // Arrastrar una hora hacia abajo y volver con el teclado.
  const caja = (await rato.boundingBox())!;
  await page.mouse.move(caja.x + 60, caja.y + 12);
  await page.mouse.down();
  await page.mouse.move(caja.x + 60, caja.y + 52, { steps: 6 });
  await page.mouse.up();
  await expect(rato).toHaveAttribute("aria-valuetext", "12:30 a 13:30");
  for (let i = 0; i < 3; i++) await rato.press("ArrowUp");
  await rato.press("Shift+ArrowDown");
  await expect(rato).toHaveAttribute("aria-valuetext", "11:45 a 13:00");
  await panel.getByRole("button", { name: "Apartar", exact: true }).click();
  await expect(panel.getByRole("button", { name: /^Tiempo: Hoy, 11:45 a 13:00/ })).toBeVisible();
  await panel.getByRole("button", { name: "Cerrar", exact: true }).click();
  const viene = page.locator(".n-viene");
  await expect(viene).toContainText("En 25 min");
  await viene.click();
  await page.locator(".n-cosa.foco").click();
  await panel.getByRole("button", { name: "Quitar el tiempo apartado" }).click();
  await expect(page.locator(".n-cosa.foco")).toHaveCount(0);
});

test("si choca con lo que ya aparté lo dice y ofrece otra hora; lo terminado deja libre su rato", async ({ page }) => {
  await abrir(page);
  const panel = page.locator(".n-panel");
  await ficha(page).click();
  await panel.getByRole("button", { name: "Apartar tiempo" }).click();
  await panel.getByRole("button", { name: "Apartar", exact: true }).click();
  await page.locator(".card").filter({ hasText: "Cotizar licencias" }).click();
  await panel.getByRole("button", { name: "Apartar tiempo" }).click();
  const rato = panel.getByRole("slider", { name: "Tiempo apartado" });
  await expect(rato).toHaveAttribute("aria-valuetext", "12:30 a 13:30");
  await rato.press("ArrowUp");
  await expect(panel.getByRole("status")).toHaveText(/^Choca con Armar caso de éxito/);
  await panel.getByRole("button", { name: /^Mejor a las/ }).click();
  await expect(panel.getByRole("status")).toHaveCount(0);
  await panel.getByRole("button", { name: "Cerrar", exact: true }).click();
  await expect(page.locator(".n-viene")).toBeVisible();
  await ficha(page).getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(page.locator(".n-viene")).toHaveCount(0);
});

for (const ancho of [1100, 1280, 1920]) {
  test(`al abrir Chats o una ficha no se mueven ni la campana ni lo que viene (${ancho} px)`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 800 });
    await abrir(page);
    await ficha(page).click();
    const panel = page.locator(".n-panel");
    await panel.getByRole("button", { name: "Apartar tiempo" }).click();
    await panel.getByRole("button", { name: "Apartar", exact: true }).click();
    await panel.getByRole("button", { name: "Cerrar", exact: true }).click();
    const viene = page.locator(".n-viene");
    const campana = page.locator(".n-campana");
    await expect(viene).toBeVisible();
    const lugares = async () => {
      await page.waitForTimeout(700);
      return [(await viene.boundingBox())!.x, (await campana.boundingBox())!.x].map(Math.round);
    };
    const antes = await lugares();
    await page.locator(".n-tres").click();
    expect(await lugares()).toEqual(antes);
    await expect(viene).toBeVisible();
    // Tampoco se encima con el título ni con el filtro.
    const filtro = (await page.locator(".n-esc > header > button").first().boundingBox())!;
    expect(antes[0]).toBeGreaterThanOrEqual(filtro.x + filtro.width);
    await page.locator(".n-tres").click();
    await ficha(page).click();
    expect(await lugares()).toEqual(antes);
  });
}

for (const ancho of [1100, 1280, 1920]) {
  test(`al abrir Chats el calendario se hace angosto y nada se sale (${ancho} px)`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 800 });
    await abrirTablero(page, "?nuevo&juntas");
    await page.getByRole("button", { name: "Calendario", exact: true }).click();
    await page.locator(".n-tres").click();
    for (const vista of ["Día", "Semana", "Mes"]) {
      await page.locator(".n-zoom").getByRole("button", { name: vista, exact: true }).click();
      await page.waitForTimeout(700);
      const [ventana, chats] = [(await page.locator(".n-win").boundingBox())!, (await page.locator(".n-chats").boundingBox())!];
      const orillas = await page.locator(".n-lienzo > *").evaluateAll((q) => q.map((x) => x.getBoundingClientRect()).map((r) => [r.left, r.right]));
      expect(orillas.length).toBeGreaterThan(0);
      for (const [izq, der] of orillas) {
        expect(izq, vista).toBeGreaterThanOrEqual(chats.x + chats.width - 1);
        expect(der, vista).toBeLessThanOrEqual(ventana.x + ventana.width);
      }
    }
  });
}

test("elijo el color de un calendario y se recuerda", async ({ page }) => {
  await abrir(page, "&juntas");
  await alCalendario(page);
  await page.locator(".n-yo").click();
  await page.getByRole("menuitem", { name: "Configuración" }).click();
  const ajustes = page.locator("dialog.settings");
  await ajustes.getByRole("button", { name: "Calendario", exact: true }).click();
  const suyos = ajustes.getByRole("radiogroup", { name: "Color de Personal" });
  await expect(suyos.getByRole("radio", { name: "Durazno" })).toBeChecked();
  await suyos.getByRole("radio", { name: "Lila" }).click();
  await expect(suyos.getByRole("radio", { name: "Lila" })).toBeChecked();
  expect(await reparos(page, "dialog.settings")).toEqual([]);
  await page.reload();
  await alCalendario(page);
  await expect(page.locator(".n-cal footer").getByRole("button", { name: "Personal" })).toHaveCSS("--c", "#b3a1ee");
});
