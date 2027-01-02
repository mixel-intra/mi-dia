// Citas en el chat (docs/02, sección 66).
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

const abrirChat = async (page: import("@playwright/test").Page, quien: RegExp) => {
  await page.getByRole("button", { name: /^Chats/ }).click();
  await page.locator(".n-chats").getByRole("button", { name: quien }).first().click();
};

test("la cita llega al chat de quien invita y abre el calendario en su día", async ({ page }) => {
  await abrirTablero(page, "?nuevo&citas&juntas");
  await abrirChat(page, /Ana/);
  const cita = page.locator(".n-sx", { hasText: "Revisar propuesta con el hotel" });
  await expect(cita).toContainText(/Ana te invitó.*Mañana, 10:00 a 11:00/);
  expect((await new AxeBuilder({ page }).include(".n-sx").analyze()).violations).toEqual([]);
  await cita.click();
  await expect(page.locator(".n-mando")).toBeVisible();
  await expect(page.locator(".n-panel")).toHaveCount(0);
});

test("los avisos seguidos comparten placa; solo la cita lleva su hojita de calendario", async ({ page }) => {
  await abrirTablero(page, "?nuevo&citas");
  await abrirChat(page, /Luis/);
  const placa = page.locator(".n-placa", { hasText: "Arranque de enero" });
  await expect(placa.locator(".n-sx")).toHaveCount(2);
  await expect(placa.locator(".n-fe")).toHaveCount(1);
  await expect(placa.locator(".n-sx", { hasText: "Se lo pediste" }).locator(".n-sena")).toBeVisible();
  expect((await new AxeBuilder({ page }).include(".n-placa").analyze()).violations).toEqual([]);
});
