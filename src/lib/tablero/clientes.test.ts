// docs/02, sección 28: Clientes.
import { describe, expect, it } from "vitest";
import { buscarClientePorNombre, limpiarNombreCliente, MAX_CLIENTE, nuevoCliente, ordenarClientes, renombrarCliente } from "./clientes";
import { coincide, crear, editar, valoresElegidos, valoresPorFiltro } from "./reglas";
import { SIN_FILTROS, type Cliente } from "./tipos";

const HILTON: Cliente = { id: "c-hilton", name: "Hilton" };
const MASPOR: Cliente = { id: "c-maspor", name: "Maspor Marine" };
const CATALOGO = [MASPOR, HILTON];
const MARTES = { hoy: "2026-12-01", ahora: "2026-12-01T16:00:00.000Z" };

describe("02 · 28. Clientes", () => {
  it("el nombre se guarda sin espacios de más y de 40 letras a lo mucho", () => {
    expect(limpiarNombreCliente("  Maspor   Marine ")).toBe("Maspor Marine");
    expect(limpiarNombreCliente("x".repeat(60))).toHaveLength(MAX_CLIENTE);
    expect(limpiarNombreCliente("   ")).toBe("");
  });

  it("se busca sin importar mayúsculas ni acentos", () => {
    expect(buscarClientePorNombre(CATALOGO, "hilton")).toBe(HILTON);
    expect(buscarClientePorNombre([{ id: "x", name: "Operación" }], "OPERACION")?.id).toBe("x");
    expect(buscarClientePorNombre(CATALOGO, "")).toBeUndefined();
  });

  it("el catálogo sale en orden alfabético", () => {
    expect(ordenarClientes(CATALOGO).map((c) => c.name)).toEqual(["Hilton", "Maspor Marine"]);
  });

  it("no se agrega un cliente sin nombre ni uno repetido", () => {
    expect(nuevoCliente(CATALOGO, "  Viking ", "n")).toEqual({ id: "n", name: "Viking" });
    expect(nuevoCliente(CATALOGO, "HILTON", "n")).toBeNull();
    expect(nuevoCliente(CATALOGO, "  ", "n")).toBeNull();
  });

  it("renombrar no deja el nombre vacío ni igual al de otro cliente", () => {
    expect(renombrarCliente(CATALOGO, HILTON.id, "Hilton México")).toEqual({ id: HILTON.id, name: "Hilton México" });
    expect(renombrarCliente(CATALOGO, HILTON.id, "hilton")).toEqual({ id: HILTON.id, name: "hilton" });
    expect(renombrarCliente(CATALOGO, HILTON.id, "Hilton")).toBeNull();
    expect(renombrarCliente(CATALOGO, HILTON.id, "maspor marine")).toBeNull();
    expect(renombrarCliente(CATALOGO, HILTON.id, " ")).toBeNull();
  });

  it("una ficha nace sin cliente; se le pone, se cambia y se quita al editarla", () => {
    const creada = crear([], { id: "a", col: "todo", title: "Propuesta" }, MARTES)!;
    expect(creada.despues[0].clientId).toBeNull();
    const con = editar(creada.fichas, "a", { clientId: HILTON.id })!;
    expect(con.despues[0].clientId).toBe(HILTON.id);
    expect(editar(con.fichas, "a", { clientId: HILTON.id })).toBeNull();
    expect(editar(con.fichas, "a", { clientId: null })!.despues[0].clientId).toBeNull();
    expect(crear([], { id: "b", col: "todo", title: "Con cliente", clientId: MASPOR.id }, MARTES)!.despues[0].clientId).toBe(MASPOR.id);
  });

  it("el filtro por cliente deja las fichas de cualquiera de los elegidos y cuenta como filtro", () => {
    const fichas = [
      crear([], { id: "a", col: "todo", title: "Uno", clientId: HILTON.id }, MARTES)!.despues[0],
      crear([], { id: "b", col: "todo", title: "Dos", clientId: MASPOR.id }, MARTES)!.despues[0],
      crear([], { id: "c", col: "todo", title: "Tres" }, MARTES)!.despues[0],
    ];
    const ctx = { hoy: MARTES.hoy, etiqueta: () => "", persona: () => "", cliente: (id: string) => CATALOGO.find((c) => c.id === id)?.name ?? "" };
    const quedan = (clientes: string[]) => fichas.filter((f) => coincide(f, { ...SIN_FILTROS, clientes }, ctx)).map((f) => f.id);
    expect(quedan([HILTON.id])).toEqual(["a"]);
    expect(quedan([HILTON.id, MASPOR.id])).toEqual(["a", "b"]);
    expect(valoresElegidos({ ...SIN_FILTROS, clientes: [HILTON.id] })).toBe(1);
    // La búsqueda también encuentra por el nombre del cliente.
    expect(fichas.filter((f) => coincide(f, { ...SIN_FILTROS, texto: "maspor" }, ctx)).map((f) => f.id)).toEqual(["b"]);
  });

  it("con un solo cliente filtrado, la ficha nueva nace con ese cliente", () => {
    expect(valoresPorFiltro({ etiquetas: [], fechas: [], clientes: [HILTON.id] }, MARTES.hoy).clientId).toBe(HILTON.id);
    expect(valoresPorFiltro({ etiquetas: [], fechas: [], clientes: [HILTON.id, MASPOR.id] }, MARTES.hoy).clientId).toBeNull();
    expect(valoresPorFiltro({ etiquetas: [], fechas: [] }, MARTES.hoy).clientId).toBeNull();
  });
});
