import { describe, expect, it } from "vitest";
import { resolverPerfil, saudacao, semanaAtual } from "@/lib/perfilSelecionado";

const deps = [{ id: "d1", nome: "Maria" }, { id: "d2", nome: "João" }];

describe("resolverPerfil", () => {
  it("sem cookie, 'eu' ou vazio → eu", () => {
    expect(resolverPerfil(undefined, deps)).toEqual({ tipo: "eu" });
    expect(resolverPerfil("eu", deps)).toEqual({ tipo: "eu" });
    expect(resolverPerfil("", deps)).toEqual({ tipo: "eu" });
  });
  it("id de dependente conhecido → dependente", () => {
    expect(resolverPerfil("d2", deps)).toEqual({ tipo: "dependente", id: "d2", nome: "João" });
  });
  it("id desconhecido ou sem dependentes → eu", () => {
    expect(resolverPerfil("zzz", deps)).toEqual({ tipo: "eu" });
    expect(resolverPerfil("d1", [])).toEqual({ tipo: "eu" });
  });
});

describe("saudacao", () => {
  it("por faixa de hora", () => {
    expect(saudacao(0)).toBe("Bom dia");
    expect(saudacao(11)).toBe("Bom dia");
    expect(saudacao(12)).toBe("Boa tarde");
    expect(saudacao(17)).toBe("Boa tarde");
    expect(saudacao(18)).toBe("Boa noite");
    expect(saudacao(23)).toBe("Boa noite");
  });
});

describe("semanaAtual", () => {
  it("segunda a domingo, a partir de uma quarta", () => {
    const s = semanaAtual(new Date(2026, 10, 25)); // quarta
    expect(s).toHaveLength(7);
    expect(s[0]).toEqual({ rotulo: "seg", dia: 23, hoje: false });
    expect(s[2]).toEqual({ rotulo: "qua", dia: 25, hoje: true });
    expect(s[6]).toEqual({ rotulo: "dom", dia: 29, hoje: false });
  });
  it("domingo pertence à semana que começou na segunda anterior", () => {
    const s = semanaAtual(new Date(2026, 10, 29));
    expect(s[0].dia).toBe(23);
    expect(s[6].hoje).toBe(true);
  });
  it("atravessa o mês", () => {
    const s = semanaAtual(new Date(2026, 11, 1)); // terça
    expect(s.map((x) => x.dia)).toEqual([30, 1, 2, 3, 4, 5, 6]);
  });
});
