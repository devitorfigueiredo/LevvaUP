import { describe, expect, it } from "vitest";
import { validarCompletarPerfil } from "@/lib/perfil";

const ok = { nome: "Ana Souza", nascimento: "1990-05-10", aceite: true };
const hoje = new Date(2026, 10, 25);

describe("validarCompletarPerfil", () => {
  it("aceita adulto", () => expect(validarCompletarPerfil(ok, hoje)).toEqual({}));
  it("rejeita nome em branco", () => expect(validarCompletarPerfil({ ...ok, nome: "  " }, hoje)).toHaveProperty("nome"));
  it("rejeita menor de 18", () =>
    expect(validarCompletarPerfil({ ...ok, nascimento: "2010-01-01" }, hoje).nascimento).toBe("É preciso ter 18 anos ou mais"));
  it("exige aceite", () => expect(validarCompletarPerfil({ ...ok, aceite: false }, hoje)).toHaveProperty("aceite"));
  it("rejeita nome com 121 caracteres", () =>
    expect(validarCompletarPerfil({ ...ok, nome: "a".repeat(121) }, hoje).nome).toBe("O nome deve ter até 120 caracteres"));
  it("rejeita data inválida", () => expect(validarCompletarPerfil({ ...ok, nascimento: "10/05/1990" }, hoje)).toHaveProperty("nascimento"));
});
