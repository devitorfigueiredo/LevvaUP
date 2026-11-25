import { describe, expect, it } from "vitest";
import { permitir, tamanho } from "@/lib/limite";

describe("permitir", () => {
  it("5 permitidas, 6a recusada, libera após a janela, chaves independentes", () => {
    for (let i = 0; i < 5; i++) expect(permitir("a", 1000)).toBe(true);
    expect(permitir("a", 1000)).toBe(false);
    expect(permitir("b", 1000)).toBe(true);
    expect(permitir("a", 1000 + 600_001)).toBe(true);
  });

  it("poda chaves vencidas: o mapa não cresce sem limite", () => {
    for (let i = 0; i < 6000; i++) permitir(`k${i}`, 10_000_000);
    permitir("novo", 10_000_000 + 600_001);
    expect(tamanho()).toBeLessThan(10);
  });
});
