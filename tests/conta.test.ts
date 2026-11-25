import { describe, expect, it } from "vitest";
import { confirmacaoValida } from "@/lib/conta";

describe("confirmacaoValida", () => {
  it("aceita EXCLUIR, com espaços nas pontas", () => {
    expect(confirmacaoValida("EXCLUIR")).toBe(true);
    expect(confirmacaoValida(" EXCLUIR ")).toBe(true);
  });
  it("recusa minúsculas e vazio", () => {
    expect(confirmacaoValida("excluir")).toBe(false);
    expect(confirmacaoValida("")).toBe(false);
  });
});
