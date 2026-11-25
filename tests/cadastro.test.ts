import { describe, expect, it } from "vitest";
import { validarCadastro } from "@/lib/cadastro";

const ok = { nome: "Ana Souza", email: "ana@ex.com", cpf: "529.982.247-25", nascimento: "1990-05-10", senha: "Abcdef!1", aceite: true };
const hoje = new Date(2026, 10, 25);

describe("validarCadastro", () => {
  it("aceita dados válidos", () => expect(validarCadastro(ok, hoje)).toEqual({}));
  it("rejeita nome vazio", () => expect(validarCadastro({ ...ok, nome: " " }, hoje)).toHaveProperty("nome"));
  it("rejeita e-mail inválido", () => expect(validarCadastro({ ...ok, email: "ana" }, hoje)).toHaveProperty("email"));
  it("rejeita CPF inválido", () => expect(validarCadastro({ ...ok, cpf: "111.111.111-11" }, hoje)).toHaveProperty("cpf"));
  it("rejeita menor de 18", () =>
    expect(validarCadastro({ ...ok, nascimento: "2010-01-01" }, hoje).nascimento).toBe("É preciso ter 18 anos ou mais"));
  it("rejeita senha fraca", () => expect(validarCadastro({ ...ok, senha: "abc" }, hoje)).toHaveProperty("senha"));
  it("exige aceite", () => expect(validarCadastro({ ...ok, aceite: false }, hoje)).toHaveProperty("aceite"));
});
