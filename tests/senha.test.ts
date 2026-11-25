import { describe, expect, it } from "vitest";
import { errosSenha } from "@/lib/senha";

describe("errosSenha", () => {
  it("aceita senha que cumpre todas as regras", () => {
    expect(errosSenha("Abcdef!1")).toEqual([]);
  });
  it("exige mínimo de 8 caracteres", () => {
    expect(errosSenha("Abcde!1")).toContain("Mínimo de 8 caracteres");
  });
  it("conta caracteres por code point, não por unidade UTF-16", () => {
    expect(errosSenha("Ábcdé!1")).toContain("Mínimo de 8 caracteres");
    expect(errosSenha("Ábcdéf!1")).toEqual([]);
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
  it("letras sem caixa (CJK) e dígitos não contam como especial", () => {
    expect(errosSenha("Aa1日本語語")).toContain("Pelo menos 1 caractere especial");
    expect(errosSenha("Abcdef1日")).toContain("Pelo menos 1 caractere especial");
  });
  it("espaço conta como especial", () => {
    expect(errosSenha("Abcdef 1")).toEqual([]);
  });
  it("acentos em letras maiúsculas e minúsculas são reconhecidos", () => {
    expect(errosSenha("Ábcdéf!1")).toEqual([]);
  });
});
