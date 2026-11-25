import { describe, expect, it } from "vitest";
import { perfilCompleto, TERMOS_VERSAO } from "@/lib/perfil";

const ACEITE = "2026-11-25T00:00:00Z";

describe("perfilCompleto", () => {
  it("nulo é incompleto", () => expect(perfilCompleto(null)).toBe(false));
  it("sem nascimento é incompleto", () =>
    expect(perfilCompleto({ nome: "Ana", nascimento: null, aceite_termos_em: ACEITE, termos_versao: TERMOS_VERSAO })).toBe(false));
  it("menor de idade é incompleto", () =>
    expect(perfilCompleto({ nome: "Ana", nascimento: "2010-01-01", aceite_termos_em: ACEITE, termos_versao: TERMOS_VERSAO })).toBe(false));
  it("sem aceite dos termos é incompleto", () =>
    expect(perfilCompleto({ nome: "Ana", nascimento: "1990-01-01", aceite_termos_em: null, termos_versao: TERMOS_VERSAO })).toBe(false));
  it("nome vazio é incompleto", () =>
    expect(perfilCompleto({ nome: "  ", nascimento: "1990-01-01", aceite_termos_em: ACEITE, termos_versao: TERMOS_VERSAO })).toBe(false));
  it("versão antiga dos termos é incompleto", () =>
    expect(perfilCompleto({ nome: "Ana", nascimento: "1990-01-01", aceite_termos_em: ACEITE, termos_versao: "x" })).toBe(false));
  it("sem versão dos termos é incompleto", () =>
    expect(perfilCompleto({ nome: "Ana", nascimento: "1990-01-01", aceite_termos_em: ACEITE, termos_versao: null })).toBe(false));
  it("completo", () =>
    expect(perfilCompleto({ nome: "Ana", nascimento: "1990-01-01", aceite_termos_em: ACEITE, termos_versao: TERMOS_VERSAO })).toBe(true));
});
