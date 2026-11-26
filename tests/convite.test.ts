import { describe, expect, it } from "vitest";
import { gerarToken, hashToken, linkDoConvite } from "@/lib/convite";

describe("convite", () => {
  it("gera token base64url de 43 caracteres, diferente a cada chamada", () => {
    const t = gerarToken();
    expect(t).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(gerarToken()).not.toBe(t);
  });

  it("hash SHA-256 em hex", async () => {
    expect(await hashToken("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("monta o link do convite", () => {
    expect(linkDoConvite("https://levvaup.com.br", "tok")).toBe("https://levvaup.com.br/convite/tok");
    expect(linkDoConvite("https://levvaup.com.br//", "tok")).toBe("https://levvaup.com.br/convite/tok");
  });
});
