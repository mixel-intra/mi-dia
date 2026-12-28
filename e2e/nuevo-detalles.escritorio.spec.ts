// Detalles del chat (docs/02, sección 39), contra /prueba?nuevo.
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("de un tema a lo general hay una línea con su nombre", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-tres").click();
  await page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ }).click();
  const lineas = page.locator(".n-panel .n-vuelve");
  await expect(lineas.first()).toHaveText("Chat general");
  // Justo después de un tema y antes de un mensaje suelto.
  for (const l of await lineas.all())
    expect(await l.evaluate((e) => [e.previousElementSibling?.className.includes("n-tema"), e.nextElementSibling?.className.includes("n-g")])).toEqual([true, true]);
});

test("lo escrito con Claude lo dice, con su icono, y lo demás no", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-tres").click();
  await page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ }).click();
  const panel = page.locator(".n-panel");
  await expect(panel.locator(".n-claude")).toHaveCount(1);
  await expect(panel.locator(".n-h", { has: page.locator(".n-claude") })).toHaveText("Mensaje de Claude · 17:32");
});

test("«Visto» va solo en el último mensaje leído", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-tres").click();
  await page.locator(".n-chats").getByRole("button", { name: /Sofía Méndez/ }).click();
  const panel = page.locator(".n-panel .n-pg:not([inert])");
  const campo = panel.locator('.n-pie input[type="text"]');
  for (const texto of ["¿Vienes a la comida?", "Es el viernes"]) {
    await campo.fill(texto);
    await campo.press("Enter");
  }
  await expect(panel.locator(".n-h").last()).toHaveText(/· Visto$/);
  await expect(panel.getByText(/Visto/)).toHaveCount(1);
});

test("quien no tiene foto lleva su color, el mismo en la lista y en el chat", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.locator(".n-tres").click();
  const tono = (l: import("@playwright/test").Locator) => l.evaluate((e) => (e as HTMLElement).style.getPropertyValue("--tono"));
  const caras = page.locator(".n-chats .n-cv .n-cara");
  const todos = await Promise.all((await caras.all()).map(tono));
  expect(todos.length).toBeGreaterThan(3);
  expect(new Set(todos).size).toBe(todos.length);
  const ana = page.locator(".n-chats").getByRole("button", { name: /Ana Ríos/ });
  const suyo = await tono(ana.locator(".n-cara"));
  await ana.click();
  expect(await tono(page.locator(".n-panel .n-cara").first())).toBe(suyo);
});
