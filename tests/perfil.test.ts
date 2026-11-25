import { describe, expect, it } from "vitest";
import { perfilCompleto } from "@/lib/perfil";

const ACEITE = "2026-11-25T00:00:00Z";

describe("perfilCompleto", () => {
  it("nulo é incompleto", () => expect(perfilCompleto(null)).toBe(false));
  it("sem nascimento é incompleto", () =>
    expect(perfilCompleto({ nome: "Ana", nascimento: null, aceite_termos_em: ACEITE })).toBe(false));
  it("menor de idade é incompleto", () =>
    expect(perfilCompleto({ nome: "Ana", nascimento: "2010-01-01", aceite_termos_em: ACEITE })).toBe(false));
  it("sem aceite dos termos é incompleto", () =>
    expect(perfilCompleto({ nome: "Ana", nascimento: "1990-01-01", aceite_termos_em: null })).toBe(false));
  it("nome vazio é incompleto", () =>
    expect(perfilCompleto({ nome: "  ", nascimento: "1990-01-01", aceite_termos_em: ACEITE })).toBe(false));
  it("completo", () =>
    expect(perfilCompleto({ nome: "Ana", nascimento: "1990-01-01", aceite_termos_em: ACEITE })).toBe(true));
});
