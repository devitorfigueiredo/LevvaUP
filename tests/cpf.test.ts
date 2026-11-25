import { describe, expect, it } from "vitest";
import { cpfHash, cpfValido, soDigitos } from "@/lib/cpf";

describe("cpf", () => {
  it("soDigitos remove pontuação", () => {
    expect(soDigitos("529.982.247-25")).toBe("52998224725");
  });
  it("valida CPF com e sem máscara", () => {
    expect(cpfValido("529.982.247-25")).toBe(true);
    expect(cpfValido("52998224725")).toBe(true);
  });
  it("rejeita dígito verificador errado", () => {
    expect(cpfValido("529.982.247-24")).toBe(false);
  });
  it("rejeita sequências de dígitos iguais", () => {
    expect(cpfValido("111.111.111-11")).toBe(false);
  });
  it("rejeita tamanho errado", () => {
    expect(cpfValido("123")).toBe(false);
  });
  it("hash ignora a máscara e é hex de 64 caracteres sem expor o CPF", () => {
    expect(cpfHash("529.982.247-25", "s")).toBe(cpfHash("52998224725", "s"));
    expect(cpfHash("52998224725", "s")).toMatch(/^[0-9a-f]{64}$/);
    expect(cpfHash("52998224725", "s")).not.toContain("52998224725");
  });
});

describe("cpfHash segredo", () => {
  it("recusa segredo vazio para não enfraquecer o hash", () => {
    expect(() => cpfHash("52998224725", "")).toThrow();
  });
  it("segredos diferentes geram hashes diferentes", () => {
    expect(cpfHash("52998224725", "a")).not.toBe(cpfHash("52998224725", "b"));
  });
});
