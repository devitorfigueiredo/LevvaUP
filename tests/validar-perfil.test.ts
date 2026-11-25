import { describe, expect, it } from "vitest";
import { validarPerfil } from "@/lib/perfil";
import { fotoAceita } from "@/lib/foto";

const ok = { nome: "Ana Souza", altura: "170", peso: "72", objetivo: "forca" };

describe("validarPerfil", () => {
  it("válido", () => {
    const r = validarPerfil(ok);
    expect(r.erros).toEqual({});
    expect(r.valores).toEqual({ nome: "Ana Souza", altura_cm: 170, peso_kg: 72, objetivo: "forca" });
  });
  it("altura e peso são opcionais", () => {
    const r = validarPerfil({ ...ok, altura: "", peso: "" });
    expect(r.erros).toEqual({});
    expect(r.valores).toMatchObject({ altura_cm: null, peso_kg: null });
  });
  it("nome em branco", () => expect(validarPerfil({ ...ok, nome: "   " }).erros.nome).toBeTruthy());
  it("nome com 121 caracteres", () => expect(validarPerfil({ ...ok, nome: "a".repeat(121) }).erros.nome).toBeTruthy());
  it("nome com 120 caracteres", () => expect(validarPerfil({ ...ok, nome: "a".repeat(120) }).erros.nome).toBeUndefined());
  it("altura 40", () => expect(validarPerfil({ ...ok, altura: "40" }).erros.altura).toBeTruthy());
  it("altura não inteira", () => expect(validarPerfil({ ...ok, altura: "170,5" }).erros.altura).toBeTruthy());
  it("peso 72,5 vira 72.5", () => expect(validarPerfil({ ...ok, peso: "72,5" }).valores.peso_kg).toBe(72.5));
  it("peso fora da faixa", () => expect(validarPerfil({ ...ok, peso: "10" }).erros.peso).toBeTruthy());
  it("objetivo inválido", () => expect(validarPerfil({ ...ok, objetivo: "x" }).erros.objetivo).toBeTruthy());
});

describe("fotoAceita", () => {
  it("aceita jpeg, png e webp", () => {
    expect(fotoAceita({ type: "image/jpeg", size: 3_000_000 })).toBeNull();
    expect(fotoAceita({ type: "image/png", size: 100 })).toBeNull();
    expect(fotoAceita({ type: "image/webp", size: 100 })).toBeNull();
  });
  it("recusa formato e tamanho", () => {
    expect(fotoAceita({ type: "image/heic", size: 100 })).toBe("Formato não suportado. Use JPG, PNG ou WebP.");
    expect(fotoAceita({ type: "image/jpeg", size: 15_000_000 })).toBe("A foto deve ter até 10 MB.");
  });
});
