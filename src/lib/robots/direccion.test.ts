import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
const avisar = vi.fn();
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ rpc }) }));
vi.mock("@/lib/supabase/config", () => ({ leerConfigSupabase: () => ({ url: "http://x", llavePublica: "x" }) }));
vi.mock("@/lib/notificaciones/mandar", () => ({ avisarDeRobot: avisar }));
const { POST } = await import("@/app/api/robot/[secreto]/route");

const SECRETO = "ab".repeat(32);
const manda = async (cuerpo: string, secreto = SECRETO, tipo = "application/json") => {
  const r = await POST(new Request("http://x/api/robot/x", { method: "POST", body: cuerpo, headers: { "content-type": tipo } }), { params: Promise.resolve({ secreto }) });
  return [r.status, await r.text()];
};
beforeEach(() => {
  rpc.mockReset().mockResolvedValue({ data: [], error: null });
  avisar.mockReset();
});

describe("la dirección de un robot", () => {
  it("guarda el texto, avisa y contesta ok", async () => {
    rpc.mockResolvedValue({ data: [{ endpoint: "x" }], error: null });
    expect(await manda('{"text":"Hola"}')).toEqual([200, "ok"]);
    expect(rpc).toHaveBeenCalledWith("robot_escribe", { p_secreto: SECRETO, p_partes: ["Hola"] });
    expect(avisar).toHaveBeenCalledWith([{ endpoint: "x" }]);
  });
  it("también entiende el formulario de Slack", async () => {
    expect(await manda(`payload=${encodeURIComponent('{"text":"Hola & adiós"}')}`, SECRETO, "application/x-www-form-urlencoded")).toEqual([200, "ok"]);
    expect(rpc.mock.calls[0][1].p_partes).toEqual(["Hola & adiós"]);
  });
  it("dice qué estuvo mal sin llegar a la base", async () => {
    for (const [cuerpo, secreto, estado] of [["hola", SECRETO, 400], ["{}", SECRETO, 400], ['{"text":"Hola"}', "corto", 404], [`{"text":"${"x".repeat(200_001)}"}`, SECRETO, 413]] as const) expect((await manda(cuerpo, secreto))[0]).toBe(estado);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("un robot que no existe, sin grupo, o la base caída", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    for (const [code, estado] of [["P0002", 404], ["55000", 409], ["XX000", 502]] as const) {
      rpc.mockResolvedValue({ data: null, error: { code, message: "x" } });
      expect((await manda('{"text":"Hola"}'))[0]).toBe(estado);
    }
    expect(avisar).not.toHaveBeenCalled();
    expect(JSON.stringify(error.mock.calls)).not.toContain(SECRETO);
    error.mockRestore();
  });
});
