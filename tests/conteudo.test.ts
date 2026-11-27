import { describe, expect, it } from "vitest";
import { STATUS, importarCsv, importarJson, podeMudarStatus, validar } from "@/lib/conteudo";

describe("status", () => {
  it("fluxo rascunho → revisão → publicado → arquivado", () => {
    expect(STATUS).toEqual(["rascunho", "revisao", "publicado", "arquivado"]);
    expect(podeMudarStatus("rascunho", "revisao")).toBe(true);
    expect(podeMudarStatus("revisao", "publicado")).toBe(true);
    expect(podeMudarStatus("revisao", "rascunho")).toBe(true);
    expect(podeMudarStatus("publicado", "arquivado")).toBe(true);
    expect(podeMudarStatus("arquivado", "rascunho")).toBe(true);
    expect(podeMudarStatus("rascunho", "publicado")).toBe(false); // nunca pula a revisão
    expect(podeMudarStatus("arquivado", "publicado")).toBe(false);
  });
});

describe("validar", () => {
  it("alimento: converte números com vírgula; vazio vira null (indisponível)", () => {
    const r = validar("alimento", { nome: " Arroz, tipo 1, cozido ", categoria: "cereais", energia_kcal: "128,2585", sodio_mg: "" });
    expect(r).toEqual({ ok: true, valor: { nome: "Arroz, tipo 1, cozido", categoria: "cereais", energia_kcal: 128.2585, sodio_mg: null } });
  });
  it("alimento: nome obrigatório, número negativo e texto em campo numérico são recusados", () => {
    const r = validar("alimento", { nome: "", categoria: "cereais", energia_kcal: "-1", proteina_g: "muito" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros).toEqual(["nome: obrigatório", "energia_kcal: deve ser ≥ 0", "proteina_g: número inválido"]);
  });
  it("campo desconhecido é recusado (evita perder coluna com nome errado)", () => {
    const r = validar("alimento", { nome: "X", categoria: "frutas", energai_kcal: "1" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros).toEqual(["energai_kcal: campo desconhecido"]);
  });
  it("milhar ambíguo (1.234) é recusado com motivo", () => {
    const r = validar("alimento", { nome: "X", categoria: "frutas", sodio_mg: "1.234" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros).toEqual(["sodio_mg: número ambíguo"]);
  });
  it("status fora da lista é recusado", () => {
    const r = validar("receita", { titulo: "Sopa", porcoes: "4", status: "aprovado" });
    expect(r.ok).toBe(false);
  });
  it("receita: porções inteiras ≥ 1", () => {
    expect(validar("receita", { titulo: "Sopa", porcoes: "4" })).toEqual({ ok: true, valor: { titulo: "Sopa", porcoes: 4 } });
    expect(validar("receita", { titulo: "Sopa", porcoes: "2,5" }).ok).toBe(false);
    expect(validar("receita", { titulo: "Sopa", porcoes: "0" }).ok).toBe(false);
    expect(validar("receita", { titulo: "Sopa" }).ok).toBe(false);
  });
  it("exercício: listas separadas por | (CSV) ou arrays (JSON)", () => {
    expect(validar("exercicio", { nome: "Agachamento", sequencia: "Desça | Suba" })).toEqual({
      ok: true, valor: { nome: "Agachamento", sequencia: ["Desça", "Suba"] },
    });
    expect(validar("exercicio", { nome: "Agachamento", precaucoes: ["Sem dor"] })).toEqual({
      ok: true, valor: { nome: "Agachamento", precaucoes: ["Sem dor"] },
    });
  });
  it("mídia: tipo e descrição alternativa obrigatórios", () => {
    expect(validar("midia", { caminho: "exercicios/agachamento-inicio.webp", tipo: "imagem", descricao_alt: "Pessoa em pé" }).ok).toBe(true);
    expect(validar("midia", { caminho: "a.webp", tipo: "gif" }).ok).toBe(false);
  });
  it("artigo: slug em minúsculas com hífens", () => {
    expect(validar("artigo", { titulo: "Água", slug: "agua-no-dia" }).ok).toBe(true);
    expect(validar("artigo", { titulo: "Água", slug: "Água no dia" }).ok).toBe(false);
  });
});

describe("importarCsv", () => {
  it("importa as linhas válidas e lista as recusadas com o número da linha", () => {
    const csv = [
      "nome;categoria;energia_kcal;proteina_g",
      "Maçã, Fuji, com casca, crua;frutas;55,5;0,3",
      '"Pão ""caseiro""";cereais;;8',
      ";frutas;10;1",
      "Banana;frutas;abc;1",
      "Curto;frutas",
    ].join("\r\n");
    const r = importarCsv("alimento", csv);
    expect(r.validos).toEqual([
      { nome: "Maçã, Fuji, com casca, crua", categoria: "frutas", energia_kcal: 55.5, proteina_g: 0.3 },
      { nome: 'Pão "caseiro"', categoria: "cereais", energia_kcal: null, proteina_g: 8 },
    ]);
    expect(r.recusados).toEqual([
      { linha: 4, erros: ["nome: obrigatório"] },
      { linha: 5, erros: ["energia_kcal: número inválido"] },
      { linha: 6, erros: ["esperava 4 colunas, veio 2"] },
    ]);
  });
  it("cabeçalho com coluna desconhecida recusa o arquivo inteiro", () => {
    expect(() => importarCsv("alimento", "nome,caloria\nX,1")).toThrow(/caloria/);
  });
});

describe("importarJson", () => {
  it("aceita lista de objetos e recusa itens inválidos pela posição (1 = primeiro)", () => {
    const r = importarJson("receita", JSON.stringify([{ titulo: "Sopa", porcoes: 4 }, { titulo: "", porcoes: 2 }, 5]));
    expect(r.validos).toEqual([{ titulo: "Sopa", porcoes: 4 }]);
    expect(r.recusados).toEqual([{ linha: 2, erros: ["titulo: obrigatório"] }, { linha: 3, erros: ["não é um objeto"] }]);
  });
  it("JSON que não é lista é erro", () => {
    expect(() => importarJson("receita", "{}")).toThrow();
    expect(() => importarJson("receita", "{")).toThrow();
  });
});
