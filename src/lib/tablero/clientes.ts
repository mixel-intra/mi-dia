// Clientes (decisión 188; docs/02, sección 28). Un catálogo corto del equipo: lo lleva el
// administrador y todos lo ven. El cliente es de la ficha (viaja al enviarla) y es opcional.
// Aquí, las reglas puras.

import type { Cliente } from "./tipos";

/** Largo máximo del nombre de un cliente. */
export const MAX_CLIENTE = 40;

const plegar = (texto: string) => texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** El nombre como se guarda: sin espacios de más y de 40 letras a lo mucho. Vacío si no hay nada. */
export function limpiarNombreCliente(texto: string): string {
  return texto.replace(/\s+/g, " ").trim().slice(0, MAX_CLIENTE).trim();
}

/** El cliente con ese nombre, sin importar mayúsculas ni acentos. */
export function buscarClientePorNombre(clientes: readonly Cliente[], texto: string): Cliente | undefined {
  const buscado = plegar(limpiarNombreCliente(texto));
  return buscado ? clientes.find((c) => plegar(c.name) === buscado) : undefined;
}

/** El catálogo en orden alfabético, como sale en la ficha, en el filtro y en Configuración. */
export function ordenarClientes(clientes: readonly Cliente[]): Cliente[] {
  return [...clientes].sort((a, b) => a.name.localeCompare(b.name, "es", { sensitivity: "base" }));
}

/**
 * Agregar un cliente: nulo si el nombre queda vacío o si ya hay uno con ese nombre.
 * El id lo trae quien llama, para pintarlo antes de guardar.
 */
export function nuevoCliente(clientes: readonly Cliente[], texto: string, id: string): Cliente | null {
  const name = limpiarNombreCliente(texto);
  if (!name || buscarClientePorNombre(clientes, name)) return null;
  return { id, name };
}

/** Renombrar: nulo si queda vacío, si no cambia o si otro cliente ya se llama así. */
export function renombrarCliente(clientes: readonly Cliente[], id: string, texto: string): Cliente | null {
  const actual = clientes.find((c) => c.id === id);
  const name = limpiarNombreCliente(texto);
  if (!actual || !name || name === actual.name) return null;
  const igual = buscarClientePorNombre(clientes, name);
  if (igual && igual.id !== id) return null;
  return { id, name };
}
