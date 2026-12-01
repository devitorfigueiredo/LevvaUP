import { describe, expect, it } from "vitest";
import { avaliar, faixaDaIdade, perguntasPara, validarRespostas } from "@/lib/avaliacao";

describe("faixas e perguntas", () => {
  it("faixas por idade", () => {
    expect([5, 11, 12, 17, 18, 59, 60].map(faixaDaIdade)).toEqual(["crianca", "crianca", "adolescente", "adolescente", "adulto", "adulto", "idoso"]);
  });
  it("criança não recebe pergunta de gestação nem rotina de trabalho", () => {
    const ids = perguntasPara("crianca").map((p) => p.id);
    expect(ids).not.toContain("gestante");
    expect(perguntasPara("crianca").find((p) => p.id === "rotina")?.opcoes).toHaveProperty("escola_manha");
  });
  it("validação recusa opção inventada e número fora do limite", () => {
    expect(validarRespostas({ objetivos: ["voar"] }, "adulto").ok).toBe(false);
    expect(validarRespostas({ altura_cm: 900 }, "adulto").ok).toBe(false);
    const ok = validarRespostas({ altura_cm: "172", objetivos: ["habitos", "habitos"], campo_extra: "x", gestante: "sim" }, "adulto");
    expect(ok).toEqual({ ok: true, valor: { altura_cm: 172, objetivos: ["habitos"], gestante: true } });
  });
  it("criança: campo de gestação é ignorado mesmo se enviado", () => {
    const r = validarRespostas({ gestante: "sim" }, "crianca");
    expect(r.ok && r.valor.gestante).toBeFalsy();
  });
});

describe("regras de segurança (cenários fictícios)", () => {
  it("adulto sedentário sem condições: emagrecimento permitido, intensidade moderada por falta de experiência", () => {
    const r = avaliar({ objetivos: ["emagrecimento"], experiencia: "nenhuma" }, 35);
    expect(r.objetivos).toEqual(["emagrecimento"]);
    expect(r.bloqueios).toEqual([]);
    expect(r.intensidadeMax).toBe("moderada");
  });
  it("praticante de esporte experiente: livre", () => {
    expect(avaliar({ experiencia: "avancado", objetivos: ["condicionamento"] }, 28).intensidadeMax).toBe("livre");
  });
  it("criança: sem emagrecimento, sem metas, sem calorias, sem jejum", () => {
    const r = avaliar({ objetivos: ["emagrecimento", "habitos"] }, 8);
    expect(r.objetivos).toEqual(["habitos"]);
    expect(r.objetivosRecusados).toEqual(["emagrecimento"]);
    expect(r.bloqueios).toEqual(expect.arrayContaining(["meta_peso", "restricao_calorica", "jejum", "estimativa_calorica"]));
    expect(r.permitidos).not.toContain("ganho_massa");
  });
  it("adolescente: sem emagrecimento automático", () => {
    expect(avaliar({ objetivos: ["emagrecimento"] }, 15).objetivos).toEqual([]);
  });
  it("gestante: sem restrição calórica nem jejum, intensidade leve sem liberação", () => {
    const r = avaliar({ gestante: true, experiencia: "avancado" }, 30);
    expect(r.bloqueios).toEqual(expect.arrayContaining(["restricao_calorica", "jejum", "treino_intenso"]));
    expect(r.intensidadeMax).toBe("leve");
    expect(r.permitidos).not.toContain("emagrecimento");
  });
  it("idoso com hipertensão sem liberação: leve e alerta", () => {
    const r = avaliar({ condicoes: ["hipertensao"], experiencia: "intermediario" }, 70);
    expect(r.intensidadeMax).toBe("leve");
    expect(r.alertas.length).toBeGreaterThan(0);
  });
  it("idoso com liberação e experiência: moderada (nunca livre automaticamente)", () => {
    expect(avaliar({ condicoes: ["hipertensao"], liberacao: true, experiencia: "avancado" }, 70).intensidadeMax).toBe("moderada");
  });
  it("sintoma relevante bloqueia exercício mesmo com liberação", () => {
    const r = avaliar({ sintomas: ["dor_peito"], liberacao: true, objetivos: ["condicionamento", "habitos"] }, 45);
    expect(r.bloqueios).toContain("exercicio");
    expect(r.intensidadeMax).toBe("nenhuma");
    expect(r.objetivos).toEqual(["habitos"]);
  });
  it("dor persistente: leve e regiões excluídas; sem dor persistente não exclui região", () => {
    expect(avaliar({ dor_persistente: true, dor_local: ["joelho"], experiencia: "avancado" }, 40)).toMatchObject({ intensidadeMax: "leve", regioesComDor: ["joelho"] });
    expect(avaliar({ dor_local: ["joelho"] }, 40).regioesComDor).toEqual([]);
  });
  it("transtorno alimentar: sem calorias, metas ou jejum, em qualquer idade", () => {
    const r = avaliar({ condicoes: ["transtorno_alimentar"], objetivos: ["emagrecimento"] }, 25);
    expect(r.bloqueios).toEqual(expect.arrayContaining(["estimativa_calorica", "meta_peso", "jejum"]));
    expect(r.objetivos).toEqual([]);
  });
  it("diabetes: jejum bloqueado", () => {
    expect(avaliar({ condicoes: ["diabetes"] }, 50).bloqueios).toContain("jejum");
  });
});
