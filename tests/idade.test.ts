import { describe, expect, it } from "vitest";
import { idadeEm, maiorDeIdade } from "@/lib/idade";

const hoje = new Date(2026, 10, 25); // 2026-11-25

describe("idade", () => {
  it("completa 18 anos no próprio dia do aniversário", () => {
    expect(maiorDeIdade("2008-11-25", hoje)).toBe(true);
  });
  it("ainda não é maior no dia seguinte ao aniversário de 18", () => {
    expect(maiorDeIdade("2008-11-26", hoje)).toBe(false);
  });
  it("calcula a idade em anos completos", () => {
    expect(idadeEm("1990-01-01", hoje)).toBe(36);
  });
  it("data inválida não é maior de idade", () => {
    expect(maiorDeIdade("data-ruim", hoje)).toBe(false);
  });
});
