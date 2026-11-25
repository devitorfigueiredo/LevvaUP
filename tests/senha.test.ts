import { describe, expect, it } from "vitest";
import { errosSenha } from "@/lib/senha";

describe("errosSenha", () => {
  it("aceita senha que cumpre todas as regras", () => {
    expect(errosSenha("Abcdef!1")).toEqual([]);
  });
  it("exige mínimo de 8 caracteres", () => {
    expect(errosSenha("Abcde!1")).toContain("Mínimo de 8 caracteres");
  });
  it("exige letra maiúscula", () => {
    expect(errosSenha("abcdefg!")).toContain("Pelo menos 1 letra maiúscula");
  });
  it("exige letra minúscula", () => {
    expect(errosSenha("ABCDEFG!")).toContain("Pelo menos 1 letra minúscula");
  });
  it("exige caractere especial", () => {
    expect(errosSenha("Abcdefgh")).toContain("Pelo menos 1 caractere especial");
  });
});
