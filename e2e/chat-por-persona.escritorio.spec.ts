// Prototipo del chat por persona (solo /prueba?chat=persona): plática suelta y una carpeta por tarea.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

const sinFallas = async (page: Parameters<typeof abrirTablero>[0]) => {
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).include(".cp").analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};

test("cada tarea es una carpeta con su plática; lo suelto queda afuera y nada se mezcla", async ({ page }) => {
  await abrirTablero(page, "?limpio&chat=persona");
  const boton = page.getByRole("button", { name: /^Chat/ });
  await expect(boton.locator(".n")).toHaveText("4");
  await boton.click();
  const chat = page.getByRole("region", { name: "Chat", exact: true });
  const hilo = chat.getByRole("log");
  // Abre con la plática más reciente: solo lo suelto queda leído.
  await expect(chat.getByRole("heading")).toHaveText("Ana Ríos");
  await expect(boton.locator(".n")).toHaveText("3");
  await expect(hilo).toContainText("¿Te mando la liga?");
  await expect(hilo).not.toContainText("Business Manager");

  // La carpeta con algo nuevo va primero y enseña lo último que se dijo.
  const carpetas = chat.getByRole("group", { name: "Tareas con Ana" }).getByRole("button");
  await expect(carpetas.first()).toHaveText(/Enviar accesos del pixel al cliente nuevo.*Hoy queda/);
  await sinFallas(page);
  await carpetas.first().click();
  await expect(chat.getByRole("heading")).toHaveText("Enviar accesos del pixel al cliente nuevo");
  await expect(chat).toContainText("La trabaja hoy · 60%");
  await expect(boton.locator(".n")).toHaveText("2");
  const campo = chat.getByLabel("Comentario para Ana Ríos");
  await campo.fill("Va, gracias");
  await campo.press("Enter");
  await expect(hilo.locator(".msg.mine").last()).toContainText("Va, gracias");
  await sinFallas(page);

  // La flecha regresa a Ana; lo que dije en la tarea no se ve en lo suelto.
  await chat.getByRole("button", { name: "Volver al chat con Ana" }).click();
  await expect(hilo).not.toContainText("Va, gracias");
  await expect(carpetas.filter({ hasText: "Tú: Va, gracias" })).toHaveCount(1);

  // Una tarea de la que nadie ha hablado también tiene su carpeta.
  await carpetas.filter({ hasText: "Agendar llamada de seguimiento con el hotel" }).click();
  await expect(chat).toContainText("No la ha empezado");
  await campo.fill("¿Ya hay fecha?");
  await campo.press("Enter");
  await expect(hilo).toContainText("¿Ya hay fecha?");
});

test("«Ver tarea» lleva a la ficha, con la misma plática; Esc cierra el chat", async ({ page }) => {
  await abrirTablero(page, "?limpio&chat=persona");
  const boton = page.getByRole("button", { name: /^Chat/ });
  await boton.click();
  const chat = page.getByRole("region", { name: "Chat", exact: true });
  await page.keyboard.press("Escape");
  await expect(chat).toHaveCount(0);
  await boton.click();
  await chat.getByRole("button", { name: /^DL|Diego/ }).first().click();
  await chat.getByRole("group", { name: "Tareas con Diego" }).getByRole("button", { name: /Aprobar el presupuesto/ }).click();
  await expect(chat.getByRole("log")).toContainText("Esto urge");
  await chat.getByRole("button", { name: "Ver tarea" }).click();
  await expect(page.locator("dialog.hoja.ficha[open]")).toContainText("Es para arrancar el lunes");
});

test("el visto bueno que me piden se responde en la carpeta, y el aviso lleva ahí", async ({ page }) => {
  await abrirTablero(page, "?limpio&chat=persona&visto");
  await page.locator(".btn-campana").click();
  await page.locator(".notif-item", { hasText: "Reporte de leads de la semana" }).click();
  const chat = page.getByRole("region", { name: "Chat", exact: true });
  await expect(chat.getByRole("heading")).toHaveText("Reporte de leads de la semana");
  await expect(chat).toContainText("Ya la terminó. Falta tu visto bueno");
  await expect(chat.locator(".cp-p", { hasText: "Diego" })).toContainText("Falta tu visto bueno");
  await chat.getByRole("button", { name: "Sí, quedó" }).click();
  await expect(chat.getByRole("button", { name: "Sí, quedó" })).toHaveCount(0);
  await expect(chat).toContainText("Terminada");
  await page.locator(".toast.show").getByRole("button", { name: "Deshacer" }).click();
  await expect(chat.getByRole("button", { name: "Sí, quedó" })).toBeVisible();
});

test("puedo escribirle a alguien con quien no he hablado", async ({ page }) => {
  await abrirTablero(page, "?limpio&chat=persona");
  await page.getByRole("button", { name: /^Chat/ }).click();
  const chat = page.getByRole("region", { name: "Chat", exact: true });
  await chat.getByRole("button", { name: /Luis/ }).click();
  await chat.getByLabel("Comentario para Luis Peña").fill("¿Cómo vas?");
  await chat.getByLabel("Comentario para Luis Peña").press("Enter");
  await expect(chat.locator(".cp-p").first()).toContainText("Tú: ¿Cómo vas?");
});
