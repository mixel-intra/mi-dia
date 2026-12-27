// Prototipo del chat por persona (solo /prueba?chat=persona).
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("un hilo por persona: se lee, se contesta sobre su pendiente o suelto, y nada desaparece", async ({ page }) => {
  await abrirTablero(page, "?chat=persona");
  await expect(page.locator(".btn-chats .n")).toHaveText("4");
  await page.locator(".btn-chats").click();
  const chat = page.getByRole("region", { name: "Chat", exact: true });
  // Abre con la plática más reciente y la deja leída.
  await expect(chat.getByRole("heading")).toHaveText("Ana Ríos");
  await expect(page.locator(".btn-chats .n")).toHaveText("2");
  await expect(chat.getByRole("log")).toContainText("Nuevos");

  // Diego: su estatus y su mensaje, de dos pendientes, en el mismo hilo.
  await chat.getByRole("button", { name: /Diego/ }).click();
  const hilo = chat.getByRole("log");
  await expect(hilo).toContainText("Estatus: Listo el borrador; falta tu visto bueno");
  await expect(hilo).toContainText("Es para arrancar el lunes");
  await expect(page.locator(".btn-chats .n")).toHaveCount(0);

  // Contesto sobre lo último que se dijo; luego, suelto.
  const sobre = chat.getByLabel("Sobre qué pendiente");
  await expect(sobre.locator("option:checked")).toHaveText("Aprobar el presupuesto de pauta de diciembre");
  const campo = chat.getByLabel("Comentario para Diego Lara");
  await campo.fill("Confirmado, arranca el lunes");
  await campo.press("Enter");
  await expect(hilo.locator(".msg.mine")).toHaveText(/Confirmado, arranca el lunes/);
  await sobre.selectOption({ label: "Ningún pendiente" });
  await campo.fill("¿Comemos?");
  await campo.press("Enter");
  await expect(hilo.locator(".msg.mine")).toHaveCount(2);

  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).include(".cp").analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);

  // El título lleva al pendiente, y ahí está solo lo de ese pendiente.
  await hilo.getByRole("button", { name: "Aprobar el presupuesto de pauta de diciembre" }).first().click();
  const hoja = page.locator("dialog.hoja.ficha[open]");
  await expect(hoja).toContainText("Confirmado, arranca el lunes");
  await expect(hoja).not.toContainText("¿Comemos?");
});

test("puedo escribirle a alguien con quien no he hablado; Esc cierra", async ({ page }) => {
  await abrirTablero(page, "?chat=persona");
  await page.locator(".btn-chats").click();
  const chat = page.getByRole("region", { name: "Chat", exact: true });
  await chat.getByRole("button", { name: /Luis/ }).click();
  await chat.getByLabel("Comentario para Luis Peña").fill("¿Cómo vas?");
  await chat.getByLabel("Comentario para Luis Peña").press("Enter");
  // Sube a la primera fila: es lo último que se dijo.
  await expect(chat.locator(".cp-p").first()).toContainText("Tú: ¿Cómo vas?");
  await page.keyboard.press("Escape");
  await expect(chat).toHaveCount(0);
});
