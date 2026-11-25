import { afterEach, describe, expect, it, vi } from "vitest";
import { hojeEmSaoPaulo, idadeEm, maiorDeIdade } from "@/lib/idade";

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

describe("hojeEmSaoPaulo", () => {
  afterEach(() => vi.useRealTimers());
  it("ainda é dia 25 em São Paulo quando em UTC já é dia 26", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-26T02:30:00Z"));
    const d = hojeEmSaoPaulo();
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 10, 25]);
  });
});
