import { describe, expect, it } from "vitest";
import {
  aComprar, arredondarEmbalagem, chaveProduto, consolidar, custoDe, descontarEstoque, estatisticas, paraBase,
  planejarRegeracao, precoUnitario, resumoGastos, situacaoValidade, substituicaoEconomica, textoWhatsApp,
  type Necessidade,
} from "@/lib/compras";

const n = (nome: string, qtd: number, unidade: "g" | "ml" | "un" = "g", alimentoId?: string): Necessidade =>
  ({ chave: chaveProduto(nome, alimentoId), nome, alimentoId, categoria: "hortifruti", qtd, unidade });

describe("unidades e chaves", () => {
  it("converte para base e recusa unidade desconhecida", () => {
    expect(paraBase(1.5, "kg")).toEqual({ qtd: 1500, unidade: "g" });
    expect(paraBase(2, "L")).toEqual({ qtd: 2000, unidade: "ml" });
    expect(paraBase(1, "duzia")).toEqual({ qtd: 12, unidade: "un" });
    expect(() => paraBase(1, "xícara")).toThrow();
  });
  it("equivalentes têm a mesma chave", () => {
    expect(chaveProduto("Tomates")).toBe(chaveProduto("tomate"));
    expect(chaveProduto("Feijão  Preto")).toBe(chaveProduto("feijao preto"));
    expect(chaveProduto("qualquer", "abc")).toBe("a:abc");
  });
});

describe("consolidação e estoque", () => {
  it("junta ingredientes equivalentes de vários familiares sem duplicar", () => {
    const r = consolidar([n("Tomate", 200), n("tomates", 300), n("Leite", 1000, "ml"), n("Tomate", 2, "un")]);
    expect(r.find((x) => x.chave === chaveProduto("tomate") && x.unidade === "g")?.qtd).toBe(500);
    expect(r).toHaveLength(3); // tomate em g e em un ficam separados (não converte un→g)
  });
  it("desconta estoque sem passar do disponível e sem usar o mesmo saldo duas vezes", () => {
    const itens = consolidar([n("Arroz", 1000), n("Feijão", 500)]);
    const r = descontarEstoque(itens, [{ chave: chaveProduto("arroz"), unidade: "g", qtd: 700 }, { chave: chaveProduto("feijao"), unidade: "g", qtd: 900 }]);
    expect(r.find((x) => x.nome === "Arroz")).toMatchObject({ qtd: 300, descontado: 700 });
    expect(r.find((x) => x.nome === "Feijão")).toMatchObject({ qtd: 0, descontado: 500 });
  });
  it("arredonda para embalagens", () => {
    expect(arredondarEmbalagem(1200, 500)).toEqual({ embalagens: 3, total: 1500 });
    expect(arredondarEmbalagem(1000, 500)).toEqual({ embalagens: 2, total: 1000 });
    expect(arredondarEmbalagem(0, 500)).toEqual({ embalagens: 0, total: 0 });
  });
  it("a comprar = manual + cardápio − estoque, nunca negativo", () => {
    expect(aComprar({ qtd_manual: 200, qtd_cardapio: 500, qtd_estoque: 300 })).toBe(400);
    expect(aComprar({ qtd_manual: 0, qtd_cardapio: 100, qtd_estoque: 300 })).toBe(0);
  });
});

describe("regerar pelo cardápio", () => {
  it("nunca apaga nem altera a parte manual; remove só o que era do cardápio", () => {
    const atuais = [
      { id: "1", chave: chaveProduto("sabão"), unidade: "un" as const, qtd_manual: 1, qtd_cardapio: 0, qtd_estoque: 0 },
      { id: "2", chave: chaveProduto("tomate"), unidade: "g" as const, qtd_manual: 100, qtd_cardapio: 400, qtd_estoque: 0 },
      { id: "3", chave: chaveProduto("cebola"), unidade: "g" as const, qtd_manual: 0, qtd_cardapio: 300, qtd_estoque: 0 },
    ];
    const novas = descontarEstoque(consolidar([n("Tomate", 600), n("Alho", 50)]), []);
    const p = planejarRegeracao(atuais, novas);
    expect(p.atualizar).toEqual([{ id: "2", qtd_cardapio: 600, qtd_estoque: 0 }]);
    expect(p.remover).toEqual(["3"]);
    expect(p.inserir.map((x) => x.nome)).toEqual(["Alho"]);
  });
  it("manual com cardápio que sumiu: zera só a parte do cardápio", () => {
    const p = planejarRegeracao([{ id: "9", chave: "t:ovo", unidade: "un", qtd_manual: 6, qtd_cardapio: 12, qtd_estoque: 0 }], []);
    expect(p).toEqual({ atualizar: [{ id: "9", qtd_cardapio: 0, qtd_estoque: 0 }], inserir: [], remover: [] });
  });
});

describe("WhatsApp e privacidade", () => {
  it("lista só nome e quantidade, agrupada, sem itens comprados", () => {
    const t = textoWhatsApp("Semana", [
      { nome: "Tomate", categoria: "hortifruti", qtd: 1500, unidade: "g" },
      { nome: "Sabão", categoria: "limpeza", qtd: 1, unidade: "un", comprado: true },
    ]);
    expect(t).toBe("*Semana*\n\n_Hortifrúti_\n• Tomate — 1,5 kg");
  });
});

describe("preços e orçamento", () => {
  it("compara embalagens por kg/L/un", () => {
    expect(precoUnitario({ preco: 5, quantidade: 500, unidade: "g" })).toBe(10);
    expect(precoUnitario({ preco: 18, quantidade: 2000, unidade: "g" })).toBe(9);
    expect(precoUnitario({ preco: 12, quantidade: 12, unidade: "un" })).toBe(1);
  });
  it("estatísticas com data e alerta de preço antigo", () => {
    const e = estatisticas([
      { preco: 10, quantidade: 1000, unidade: "g", data: "2026-10-01", mercado: "A" },
      { preco: 8, quantidade: 1000, unidade: "g", data: "2026-11-20", mercado: "B" },
      { preco: 12, quantidade: 1000, unidade: "g", data: "2026-09-01", mercado: "A" },
    ], new Date(2026, 11, 1));
    expect(e).toMatchObject({ ultimo: { valor: 8, data: "2026-11-20", mercado: "B" }, menor: { valor: 8 }, medio: 10, registros: 3, antigo: false });
    expect(estatisticas([{ preco: 8, quantidade: 1000, unidade: "g", data: "2026-08-01" }], new Date(2026, 11, 1))?.antigo).toBe(true);
  });
  it("custo de quantidade e resumo de gastos com orçamento", () => {
    expect(custoDe(250, "g", 40)).toBe(10);
    const r = resumoGastos([
      { valor: 50, categoria: "carnes", mercado: "A", data: "2026-12-01" },
      { valor: 30, categoria: "hortifruti", mercado: null, data: "2026-12-02" },
      { valor: 99, categoria: "carnes", mercado: "A", data: "2026-11-30" },
    ], "2026-12-01", "2026-12-07", 70);
    expect(r).toMatchObject({ total: 80, saldo: -10, estourou: true, porCategoria: { carnes: 50, hortifruti: 30 }, porMercado: { A: 50, "Sem mercado": 30 } });
  });
  it("substituição econômica só se valer a pena", () => {
    expect(substituicaoEconomica(40, [{ nome: "Frango", unit: 20 }, { nome: "Ovo", unit: 30 }])).toMatchObject({ nome: "Frango", economia: 0.5 });
    expect(substituicaoEconomica(40, [{ nome: "X", unit: 38 }])).toBeNull();
  });
});

describe("validade", () => {
  it("vencido, vence logo, ok, sem data", () => {
    const hoje = new Date(2026, 11, 1);
    expect(situacaoValidade("2026-11-30", hoje)).toBe("vencido");
    expect(situacaoValidade("2026-12-03", hoje)).toBe("vence_logo");
    expect(situacaoValidade("2026-12-20", hoje)).toBe("ok");
    expect(situacaoValidade(null, hoje)).toBe("sem_data");
  });
});
