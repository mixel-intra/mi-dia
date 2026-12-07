import { describe, expect, it } from "vitest";
import {
  DatoInvalido,
  filaAFicha,
  filaAHistorial,
  filaEditable,
  validarAvance,
  validarCambios,
  validarFicha,
  validarId,
  validarVista,
  type FilaTarea,
} from "./filas";
import { repositorioEnMemoria } from "./repositorio";
import type { Ficha } from "./tipos";

const ID = "6f1c2d1e-1b2a-4c3d-9e8f-0a1b2c3d4e5f";

const fila: FilaTarea = {
  id: ID,
  col: "done",
  position: 2.5,
  title: "Conciliar pagos",
  notes: "",
  task_labels: [],
  due_on: "2026-12-03",
  prev_col: "doing",
  done_at: "2026-12-01T16:00:00+00:00",
  done_on: "2026-12-01",
  since_on: "2026-12-01",
  sent_by: null,
  sent_at: null,
  is_new: false,
  status_text: "Ya se timbró",
  status_at: "2026-12-01T15:30:00+00:00",
  progress: 40,
  progress_on: "2026-11-30",
};

describe("Filas de public.tasks", () => {
  it("una fila se vuelve ficha y regresa con los mismos datos editables", () => {
    const f = filaAFicha(fila);
    expect(f).toMatchObject({ id: ID, col: "done", prevCol: "doing", doneOn: "2026-12-01", tagId: null });
    expect(filaEditable(f)).toEqual({
      col: "done",
      position: 2.5,
      title: "Conciliar pagos",
      notes: "",
      client_id: null,
      due_on: "2026-12-03",
      prev_col: "doing",
      done_at: "2026-12-01T16:00:00+00:00",
      done_on: "2026-12-01",
      since_on: "2026-12-01",
      is_new: false,
    });
  });

  it("el cliente viene en la fila y regresa al guardar (decisión 188)", () => {
    const f = filaAFicha({ ...fila, client_id: ID });
    expect(f.clientId).toBe(ID);
    expect(filaEditable(f).client_id).toBe(ID);
    expect(filaAFicha(fila).clientId).toBeNull();
  });

  it("trae estatus y avance, pero mover o deshacer no los reescribe", () => {
    const f = filaAFicha(fila);
    expect(f).toMatchObject({ statusText: "Ya se timbró", statusAt: "2026-12-01T15:30:00+00:00", progress: 40, progressOn: "2026-11-30" });
    const editable = Object.keys(filaEditable(f));
    for (const campo of ["status_text", "status_at", "progress", "progress_on"]) expect(editable).not.toContain(campo);
  });

  it("una línea del historial", () => {
    expect(
      filaAHistorial({ id: ID, kind: "progress", text: "Avance 55%", progress: 55, col: "doing", created_at: "2026-12-01T15:30:00+00:00" }),
    ).toEqual({ id: ID, kind: "progress", text: "Avance 55%", progress: 55, col: "doing", at: "2026-12-01T15:30:00+00:00" });
  });

  it("nunca manda dueño, equipo ni remitente al editar", () => {
    const editable = filaEditable(filaAFicha({ ...fila, sent_by: ID, sent_at: "2026-11-30T15:00:00Z" }));
    expect(Object.keys(editable)).not.toContain("owner_id");
    expect(Object.keys(editable)).not.toContain("sent_by");
    expect(Object.keys(editable)).not.toContain("workspace_id");
  });
});

describe("Validación de lo que manda el navegador", () => {
  it("rechaza ids, columnas y fechas raras", () => {
    expect(() => validarId("1; drop table tasks")).toThrow(DatoInvalido);
    expect(() => validarCambios({ dueOn: "mañana" })).toThrow(DatoInvalido);
    expect(() => validarCambios({ title: "x".repeat(501) })).toThrow(DatoInvalido);
    expect(validarCambios({ dueOn: "", tagId: null })).toEqual({ dueOn: null, tagId: null });
  });

  it("avance: nulo o de 0 a 100 en múltiplos de 5; vista: expandida o compacta", () => {
    expect(validarAvance(null)).toBeNull();
    expect(validarAvance(35)).toBe(35);
    for (const malo of [37, -5, 105, 2.5, "40", undefined]) expect(() => validarAvance(malo)).toThrow(DatoInvalido);
    expect(validarVista("compact")).toBe("compact");
    expect(() => validarVista("grande")).toThrow(DatoInvalido);
  });

  it("una ficha que regresa (deshacer) debe cumplir la regla de Hecho", () => {
    const f = filaAFicha(fila);
    expect(validarFicha(f)).toEqual(f);
    expect(() => validarFicha({ ...f, doneAt: null })).toThrow(DatoInvalido); // Hecho sin fecha
    expect(() => validarFicha({ ...f, col: "todo" })).toThrow(DatoInvalido); // fecha sin Hecho
    expect(() => validarFicha({ ...f, col: "basura" })).toThrow(DatoInvalido);
    expect(() => validarFicha({ ...f, title: "   " })).toThrow(DatoInvalido);
    expect(() => validarFicha({ ...f, progress: 37 })).toThrow(DatoInvalido);
  });
});

describe("Repositorio en memoria", () => {
  const base = (): Ficha => ({
    ...filaAFicha(fila),
    col: "todo",
    doneAt: null,
    doneOn: null,
    prevCol: null,
    sinceOn: "2026-11-20",
    statusText: "",
    statusAt: null,
    progress: null,
    progressOn: null,
    progressFrom: null,
    progressFromOn: null,
  });

  it("guarda con las reglas: mover a Hecho pone las fechas, Recibidos no acepta", async () => {
    const repo = repositorioEnMemoria([base()], "America/Merida");
    const [movida] = await repo.mover(ID, "done", 0, []);
    expect(movida.col).toBe("done");
    expect(movida.prevCol).toBe("todo");
    expect(movida.doneOn).not.toBeNull();
    await expect(repo.mover(ID, "inbox", 0, [])).rejects.toThrow();
  });

  it("restaurar deja la ficha tal cual y borra las creadas", async () => {
    const original = base();
    const repo = repositorioEnMemoria([original], "America/Merida");
    await repo.editar(ID, { title: "Otro" });
    const nueva = { ...original, id: "otra", title: "Nueva" };
    await repo.crear(nueva);
    await repo.restaurar([original], ["otra"]);
    expect(await repo.cargar()).toEqual([original]);
  });

  it("estatus y avance con su historial; deshacer no los regresa", async () => {
    const original = base();
    const repo = repositorioEnMemoria([original], "America/Merida");
    await repo.estatus(ID, "A");
    await repo.estatus(ID, "   ");
    const [conB] = await repo.estatus(ID, "B");
    expect(conB.statusText).toBe("B");
    const [conAvance] = await repo.avance(ID, 55);
    expect(conAvance.progress).toBe(55);
    expect(conAvance.progressOn).not.toBeNull();
    expect((await repo.historial(ID)).map((h) => [h.kind, h.text, h.col])).toEqual([
      ["status", "A", "todo"],
      ["status", "B", "todo"],
      ["progress", "Avance 55%", "todo"],
    ]);
    const [restaurada] = await repo.restaurar([original], []);
    expect(restaurada).toMatchObject({ statusText: "B", progress: 55 });
    await repo.avance(ID, null);
    expect((await repo.historial(ID)).length).toBe(3);
  });
});

