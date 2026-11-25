import { describe, expect, it } from "vitest";
import { permitir } from "@/lib/limite";

describe("permitir", () => {
  it("5 permitidas, 6a recusada, libera após a janela, chaves independentes", () => {
    for (let i = 0; i < 5; i++) expect(permitir("a", 1000)).toBe(true);
    expect(permitir("a", 1000)).toBe(false);
    expect(permitir("b", 1000)).toBe(true);
    expect(permitir("a", 1000 + 600_001)).toBe(true);
  });
});
