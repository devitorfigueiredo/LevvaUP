import { describe, expect, it, vi } from "vitest";
import { permitir } from "@/lib/limite";
import { hashToken } from "@/lib/convite";

const cliente = (r: { data: unknown; error: unknown } | Error) => {
  const rpc = vi.fn(async () => { if (r instanceof Error) throw r; return r; });
  return { rpc };
};

describe("permitir", () => {
  it("repassa a resposta do banco e manda a chave só como hash", async () => {
    const ok = cliente({ data: true, error: null });
    expect(await permitir(ok, "login:1.2.3.4:a@b.com", 10, 600)).toBe(true);
    expect(ok.rpc).toHaveBeenCalledWith("registrar_tentativa", {
      p_chave: await hashToken("login:1.2.3.4:a@b.com"), p_max: 10, p_janela_s: 600,
    });
    expect(await permitir(cliente({ data: false, error: null }), "k", 5, 600)).toBe(false);
  });

  it("erro do banco (ou exceção) permite e loga sem a chave", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await permitir(cliente({ data: null, error: { code: "PGRST202", message: "x" } }), "cadastro:9.9.9.9", 5, 600)).toBe(true);
    expect(await permitir(cliente(new Error("rede")), "cadastro:9.9.9.9", 5, 600)).toBe(true);
    expect(log).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(log.mock.calls)).not.toContain("9.9.9.9");
    log.mockRestore();
  });
});
