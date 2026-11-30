import { describe, expect, it } from "vitest";
import { leerConfigSupabase } from "./config";

describe("leerConfigSupabase", () => {
  it("regresa la dirección y la llave pública, sin espacios", () => {
    expect(
      leerConfigSupabase({
        NEXT_PUBLIC_SUPABASE_URL: " https://abc.supabase.co ",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x ",
      }),
    ).toEqual({ url: "https://abc.supabase.co", llavePublica: "sb_publishable_x" });
  });

  it("nombra las variables que faltan", () => {
    expect(() => leerConfigSupabase({})).toThrow(
      "Faltan variables de Supabase: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    );
  });

  it("rechaza una dirección inválida o sin https", () => {
    const llave = { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x" };
    expect(() => leerConfigSupabase({ ...llave, NEXT_PUBLIC_SUPABASE_URL: "abc" })).toThrow("no es una dirección válida");
    expect(() => leerConfigSupabase({ ...llave, NEXT_PUBLIC_SUPABASE_URL: "http://abc.supabase.co" })).toThrow("https");
  });

  it("acepta la base local del CLI de Supabase", () => {
    expect(
      leerConfigSupabase({
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
      }).url,
    ).toBe("http://127.0.0.1:54321");
  });
});
