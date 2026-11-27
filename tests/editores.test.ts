import { describe, expect, it } from "vitest";
import { alergenicosSugeridos, bloqueioStatus, diffLigacoes, montarPrevia, podePublicarExercicio } from "@/lib/editores";

const item = (nome: string, gramas: number, v: Record<string, number | null>, status = "publicado", alergenicos: string[] | null = []) =>
  ({ nome, gramas, status, valores100: v, alergenicos });

describe("montarPrevia", () => {
  it("soma por receita e por porção", () => {
    const { linhas } = montarPrevia([item("Arroz", 200, { energia_kcal: 100 }), item("Feijão", 100, { energia_kcal: 50 })], 2);
    const e = linhas.find((l) => l.chave === "energia_kcal")!;
    expect(e.receita).toBe(250);
    expect(e.porcao).toBe(125);
    expect(e.parcial).toBeNull();
  });
  it("ingrediente sem valor marca parcial e não soma zero em silêncio", () => {
    const { linhas } = montarPrevia([item("Arroz", 100, { energia_kcal: 100, sodio_mg: null }), item("Sal", 5, { energia_kcal: null })], 1);
    expect(linhas.find((l) => l.chave === "energia_kcal")!.parcial).toBe("parcial: falta energia em Sal");
    const sodio = linhas.find((l) => l.chave === "sodio_mg")!;
    expect(sodio.receita).toBeNull(); // ninguém contribui: indisponível, não 0
    expect(sodio.parcial).toBeNull();
  });
  it("avisa alimento não publicado", () => {
    expect(montarPrevia([item("Quinoa", 50, {}, "rascunho")], 1).avisos[0]).toContain("Quinoa não está publicado");
  });
  it("sem itens: tudo indisponível", () => {
    expect(montarPrevia([], 4).linhas.every((l) => l.receita === null && l.porcao === null)).toBe(true);
  });
});

describe("alergenicosSugeridos", () => {
  it("une, ordena e separa os indisponíveis", () => {
    const r = alergenicosSugeridos([
      { nome: "Leite", alergenicos: ["leite"] }, { nome: "Pão", alergenicos: ["glúten", "leite"] },
      { nome: "Sal", alergenicos: null }, { nome: "Água", alergenicos: [] },
    ]);
    expect(r).toEqual({ lista: ["glúten", "leite"], faltam: ["Sal"] });
  });
});

describe("bloqueioStatus", () => {
  it("demonstração não vai para revisão nem publicação", () => {
    expect(bloqueioStatus("receitas", "rascunho", "revisao", { demonstracao: true })).toMatch(/Demonstração/);
    expect(bloqueioStatus("receitas", "rascunho", "arquivado", { demonstracao: true })).toBeNull();
  });
  it("exercício exige revisão profissional para publicar", () => {
    expect(podePublicarExercicio({ revisao_profissional: "pendente" })).toBe(false);
    expect(podePublicarExercicio({ revisao_profissional: "revisado" })).toBe(true);
    expect(podePublicarExercicio({ revisao_profissional: "revisado", demonstracao: true })).toBe(false);
    expect(bloqueioStatus("exercicios", "rascunho", "revisao", { revisao_profissional: "pendente" })).toBeNull();
  });
  it("receita publica sem revisão profissional", () => {
    expect(bloqueioStatus("receitas", "revisao", "publicado", {})).toBeNull();
  });
});

describe("diffLigacoes", () => {
  it("calcula adicionar e remover", () => {
    expect(diffLigacoes(["a", "b"], ["b", "c"])).toEqual({ adicionar: ["c"], remover: ["a"] });
  });
});
