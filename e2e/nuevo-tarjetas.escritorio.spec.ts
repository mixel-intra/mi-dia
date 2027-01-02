// Citas y copias en el chat (docs/02, secciones 66 y 67).
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

const abrirChat = async (page: import("@playwright/test").Page, quien: RegExp) => {
  await page.getByRole("button", { name: /^Chats/ }).click();
  await page.locator(".n-chats").getByRole("button", { name: quien }).first().click();
};

test("la cita llega al chat de quien invita y abre el calendario en su día", async ({ page }) => {
  await abrirTablero(page, "?nuevo&tarjetas&juntas");
  await abrirChat(page, /Ana/);
  const cita = page.locator(".n-tarjeta.cita");
  await expect(cita).toContainText("Mañana, 10:00 a 11:00");
  expect((await new AxeBuilder({ page }).include(".n-tarjeta").analyze()).violations).toEqual([]);
  await cita.click();
  await expect(page.locator(".n-mando")).toBeVisible();
  await expect(page.locator(".n-panel")).toHaveCount(0);
});

test("un pendiente del que estoy al tanto se lee, y no está en mi tablero", async ({ page }) => {
  await abrirTablero(page, "?nuevo&tarjetas");
  await expect(page.getByText("Cambiar el servidor de correo")).toHaveCount(0);
  await abrirChat(page, /Luis/);
  await page.getByRole("button", { name: /Cambiar el servidor de correo.*Diego, lo trabaja hoy/ }).click();
  await expect(page.locator(".n-panel")).toContainText("Se hace en la noche");
  await expect(page.locator(".n-panel")).toContainText("Diego Lara");
  expect((await new AxeBuilder({ page }).include(".n-panel").analyze()).violations).toEqual([]);
});

test("pedir algo con copia: a la otra persona le llega en su chat conmigo", async ({ page }) => {
  await abrirTablero(page, "?nuevo");
  await page.keyboard.press("n");
  const hoja = page.getByRole("dialog", { name: "Nuevo pendiente" });
  await hoja.getByLabel("Título").fill("Cambiar los accesos");
  await expect(hoja.getByRole("button", { name: /Con copia/ })).toHaveCount(0);
  await hoja.getByRole("button", { name: /Para quién/ }).click();
  await page.getByRole("menuitemradio", { name: "Diego Lara" }).click();
  await hoja.getByRole("button", { name: /Con copia/ }).click();
  await expect(page.getByRole("menuitemradio", { name: "Diego Lara" })).toHaveCount(0);
  await page.getByRole("menuitemradio", { name: "Luis Peña" }).click();
  await hoja.getByRole("button", { name: "Pedírselo a Diego" }).click();
  await abrirChat(page, /Luis/);
  await page.getByRole("button", { name: /Cambiar los accesos.*Diego, sin empezar/ }).click();
  await expect(page.locator(".n-panel")).toContainText("Con copia");
  await expect(page.locator(".n-panel")).toContainText("Luis");
});
