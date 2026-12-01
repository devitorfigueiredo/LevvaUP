import { describe, expect, it } from "vitest";
import {
  alternativas, datasDoPeriodo, estimativaDoDia, gerarCardapio, ingredientesDoCardapio, motivoRecusa, receitaPermitida,
  type Candidata, type Ingrediente,
} from "@/lib/cardapio";

const ing = (nome: string, categoria: string, alergenicos: string[] | null, gramas = 100, kcal: number | null = 100): Ingrediente =>
  ({ alimentoId: nome, nome, categoria, alergenicos, tracos: [], gramas, valores100: { energia_kcal: kcal } });
const rec = (id: string, categoria: string, itens: Ingrediente[], porcoes = 1): Candidata => ({ id, titulo: id, categoria, porcoes, itens });

const arroz = ing("Arroz cozido", "cereais", []);
const frango = ing("Frango grelhado", "aves", []);
const ovo = ing("Ovo cozido", "ovos", ["ovo"]);
const pao = ing("Pão francês", "cereais", ["trigo"]);
const leite = ing("Leite integral", "leite", ["leite"]);
const semInfo = ing("Biscoito", "industrializados", null);
const camarao = ing("Camarão cozido", "pescados", ["crustaceos"]);

const sem = { restricoes: [], alergias: [], naoGosta: [] };

describe("restrições e alergias (cenários fictícios)", () => {
  it("vegetariano recusa carne; vegano recusa ovo e leite", () => {
    expect(motivoRecusa(frango, { ...sem, restricoes: ["vegetariano"] })).toBe("contém carne ou peixe");
    expect(motivoRecusa(ovo, { ...sem, restricoes: ["vegetariano"] })).toBeNull();
    expect(motivoRecusa(ovo, { ...sem, restricoes: ["vegano"] })).toMatch(/origem animal/);
  });
  it("alergia: recusa pelo alergênico, pela categoria e quando a informação falta", () => {
    expect(motivoRecusa(ovo, { ...sem, alergias: ["ovo"] })).toBe("alergia: ovo");
    expect(motivoRecusa(ing("Gema", "ovos", []), { ...sem, alergias: ["ovo"] })).toBe("alergia: ovo");
    expect(motivoRecusa(semInfo, { ...sem, alergias: ["amendoim"] })).toBe("sem informação de alergênicos");
    expect(motivoRecusa(arroz, { ...sem, alergias: ["amendoim"] })).toBeNull();
  });
  it("traços contam como alergênico", () => {
    expect(motivoRecusa({ ...arroz, tracos: ["amendoim"] }, { ...sem, alergias: ["amendoim"] })).toBe("alergia: amendoim");
  });
  it("sem glúten e sem lactose; sem frutos do mar; não gosta", () => {
    expect(motivoRecusa(pao, { ...sem, restricoes: ["sem_gluten"] })).toBe("contém glúten");
    expect(motivoRecusa(semInfo, { ...sem, restricoes: ["sem_gluten"] })).toMatch(/sem informação/);
    expect(motivoRecusa(leite, { ...sem, restricoes: ["sem_lactose"] })).toBe("contém lactose");
    expect(motivoRecusa(camarao, { ...sem, restricoes: ["sem_frutos_mar"] })).toBe("contém frutos do mar");
    expect(motivoRecusa(frango, { ...sem, naoGosta: ["Frângo"] })).toBe("você não come: frango");
  });
  it("receita sem ingredientes nunca entra", () => {
    expect(receitaPermitida(rec("vazia", "almoco", []), sem)).toEqual({ ok: false, motivo: "receita sem ingredientes cadastrados" });
  });
});

describe("geração de cardápio", () => {
  const cands = [
    rec("A frango", "almoco", [arroz, frango]),
    rec("B ovo", "almoco", [arroz, ovo]),
    rec("C pão", "cafe-da-manha", [pao, leite]),
    rec("D sopa", "jantar", [arroz, frango], 2),
  ];
  it("gira as receitas sem repetir no dia seguinte e é determinístico", () => {
    const datas = datasDoPeriodo(new Date(2026, 11, 1), "semana");
    const r1 = gerarCardapio(cands, sem, datas, ["almoco"]);
    expect(r1.refeicoes).toHaveLength(7);
    for (let i = 1; i < 7; i++) expect(r1.refeicoes[i].receitaId).not.toBe(r1.refeicoes[i - 1].receitaId);
    expect(gerarCardapio(cands, sem, datas, ["almoco"])).toEqual(r1);
  });
  it("vegetariano com alergia a ovo: almoço sem opção (avisa em vez de inventar)", () => {
    const r = gerarCardapio(cands, { restricoes: ["vegetariano"], alergias: ["ovo"], naoGosta: [] }, ["2026-12-01"], ["almoco", "cafe"]);
    expect(r.semOpcao).toEqual(["almoco"]);
    expect(r.refeicoes.map((x) => x.receitaId)).toEqual(["C pão"]);
  });
  it("alternativas respeitam o momento e as restrições", () => {
    expect(alternativas(cands, sem, "almoco", "A frango").map((c) => c.id)).toEqual(["B ovo"]);
    expect(alternativas(cands, { ...sem, alergias: ["ovo"] }, "almoco", "A frango")).toEqual([]);
  });
  it("ingredientes escalam pelas porções", () => {
    const m = new Map(cands.map((c) => [c.id, c]));
    const r = ingredientesDoCardapio([{ receitaId: "D sopa", porcoes: 1 }], m);
    expect(r.map((x) => x.gramas)).toEqual([50, 50]);
  });
  it("estimativa: soma TACO × gramas; bloqueada devolve null; parcial quando falta valor", () => {
    const m = new Map(cands.map((c) => [c.id, c]));
    expect(estimativaDoDia([{ receitaId: "A frango", porcoes: 2 }], m, false)?.totais.energia_kcal).toBe(400);
    expect(estimativaDoDia([{ receitaId: "A frango", porcoes: 1 }], m, true)).toBeNull();
    const parcial = new Map([["x", rec("x", "almoco", [ing("Y", "cereais", [], 100, null), arroz])]]);
    expect(estimativaDoDia([{ receitaId: "x", porcoes: 1 }], parcial, false)).toEqual({ totais: { energia_kcal: 100 }, parcial: ["energia_kcal"] });
  });
  it("períodos: dia, semana, resto do mês", () => {
    expect(datasDoPeriodo(new Date(2026, 11, 30), "mes")).toEqual(["2026-12-30", "2026-12-31"]);
    expect(datasDoPeriodo(new Date(2026, 11, 1), "dia")).toEqual(["2026-12-01"]);
  });
});
