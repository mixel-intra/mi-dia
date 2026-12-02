import { describe, expect, it } from "vitest";
import { DatoInvalido, filaAFicha, filaEditable, validarCambios, validarFicha, validarId, type FilaTarea } from "./filas";
import { repositorioEnMemoria } from "./repositorio";
import type { Ficha } from "./tipos";

const ID = "6f1c2d1e-1b2a-4c3d-9e8f-0a1b2c3d4e5f";

const fila: FilaTarea = {
  id: ID,
  col: "done",
  position: 2.5,
  title: "Conciliar pagos",
  notes: "",
  tag_id: null,
  priority: "alta",
  due_on: "2026-12-03",
  prev_col: "doing",
  done_at: "2026-12-01T16:00:00+00:00",
  done_on: "2026-12-01",
  since_on: "2026-12-01",
  sent_by: null,
  sent_at: null,
  is_new: false,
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
      tag_id: null,
      priority: "alta",
      due_on: "2026-12-03",
      prev_col: "doing",
      done_at: "2026-12-01T16:00:00+00:00",
      done_on: "2026-12-01",
      since_on: "2026-12-01",
      is_new: false,
    });
  });

  it("nunca manda dueño, equipo ni remitente al editar", () => {
    const editable = filaEditable(filaAFicha({ ...fila, sent_by: ID, sent_at: "2026-11-30T15:00:00Z" }));
    expect(Object.keys(editable)).not.toContain("owner_id");
    expect(Object.keys(editable)).not.toContain("sent_by");
    expect(Object.keys(editable)).not.toContain("workspace_id");
  });
});

describe("Validación de lo que manda el navegador", () => {
  it("rechaza ids, columnas, fechas y prioridades raras", () => {
    expect(() => validarId("1; drop table tasks")).toThrow(DatoInvalido);
    expect(() => validarCambios({ priority: "urgente" })).toThrow(DatoInvalido);
    expect(() => validarCambios({ dueOn: "mañana" })).toThrow(DatoInvalido);
    expect(() => validarCambios({ title: "x".repeat(501) })).toThrow(DatoInvalido);
    expect(validarCambios({ dueOn: "", tagId: null })).toEqual({ dueOn: null, tagId: null });
  });

  it("una ficha que regresa (deshacer) debe cumplir la regla de Hecho", () => {
    const f = filaAFicha(fila);
    expect(validarFicha(f)).toEqual(f);
    expect(() => validarFicha({ ...f, doneAt: null })).toThrow(DatoInvalido); // Hecho sin fecha
    expect(() => validarFicha({ ...f, col: "todo" })).toThrow(DatoInvalido); // fecha sin Hecho
    expect(() => validarFicha({ ...f, col: "basura" })).toThrow(DatoInvalido);
    expect(() => validarFicha({ ...f, title: "   " })).toThrow(DatoInvalido);
  });
});

describe("Repositorio en memoria", () => {
  const base = (): Ficha => ({ ...filaAFicha(fila), col: "todo", doneAt: null, doneOn: null, prevCol: null, sinceOn: "2026-11-20" });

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
});
