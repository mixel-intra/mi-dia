import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

// El menú que se recoge, la pregunta sin contestar y el fondo «Año nuevo» (docs/02, sección 51).

test("lo de abajo de la raya se recoge y así se queda", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  const riel = page.locator(".n-riel");
  await expect(riel.getByRole("button", { name: "Buscar" })).toBeVisible();
  await riel.getByRole("button", { name: "Mostrar menos" }).click();
  const mas = riel.getByRole("button", { name: "Mostrar más" });
  await expect(mas).toHaveAttribute("aria-expanded", "false");
  await expect(riel.getByRole("button", { name: "Buscar" })).toHaveCount(0);
  // La luna o el sol no se recoge: vive abajo, junto a mi foto.
  await expect(riel.getByRole("button", { name: /^Modo (claro|oscuro)$/ })).toBeVisible();
  await expect.poll(async () => (await riel.locator(".n-otros").boundingBox())!.height).toBeLessThan(2);
  await page.reload();
  await mas.click();
  await riel.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("una pregunta leída se queda con el contorno hasta que contesto, y se puede apagar", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-tres").click();
  const ana = page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ });
  await expect(ana.getByRole("img", { name: "Sin leer" })).toBeVisible();
  await ana.click();
  const aviso = ana.getByRole("img", { name: "Te preguntó algo" });
  await expect(aviso).toBeVisible();
  expect((await new AxeBuilder({ page }).include(".n-chats").analyze()).violations).toEqual([]);

  await page.evaluate(() => localStorage.setItem("mi-dia:n-preguntas", "0"));
  await page.evaluate(() => dispatchEvent(new StorageEvent("storage")));
  await expect(aviso).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem("mi-dia:n-preguntas", "1"));
  await page.evaluate(() => dispatchEvent(new StorageEvent("storage")));
  await expect(aviso).toBeVisible();

  const campo = page.locator(".n-panel").getByLabel("Escríbele a Ana");
  await campo.fill("Sí, mándamela");
  await campo.press("Enter");
  await expect(aviso).toHaveCount(0);
});

test("el recordatorio de preguntas se apaga en Configuración > Notificaciones", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-yo").click();
  await page.getByRole("menuitem", { name: "Configuración" }).click();
  await page.locator(".set-nav").getByRole("button", { name: "Notificaciones" }).click();
  const sw = page.getByRole("switch", { name: "Recordarme lo que me preguntan" });
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "false");
  expect(await page.evaluate(() => localStorage.getItem("mi-dia:n-preguntas"))).toBe("0");
});

test("a todos les sale «Año nuevo» una vez, aunque ya tuvieran otro; lo que elijan después se queda", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mi-dia:n-fondo", "nieve"));
  await abrirTablero(page, "?nuevo");
  await expect(page.locator("html")).toHaveAttribute("data-foto", "fuegos");
  await page.locator(".n-yo").click();
  await page.locator(".n-fondos").getByRole("button", { name: "Nieve" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-foto", "nieve");
});

test("«Año nuevo» lanza fuegos, y con movimiento reducido no", async ({ page }) => {
  const pintado = () =>
    page.locator(".n-inicio canvas.n-fuegos").evaluate((c: HTMLCanvasElement) => c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data.some((v) => v > 0));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await abrirTablero(page, "?nuevo&home");
  await expect.poll(pintado, { timeout: 8000 }).toBe(true);
  // Adentro también, más tenues (decisión 306).
  await expect(page.locator(".n-detalles.dentro canvas.n-fuegos")).toHaveCount(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator(".n-inicio")).toBeVisible();
  await expect(page.locator("canvas.n-fuegos").filter({ visible: true })).toHaveCount(0);
});
