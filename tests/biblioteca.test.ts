import { describe, expect, it } from "vitest";
import {
  faixaDaPagina, formatarValor, linhaFonte, linhaRevisao, linhasAlimento, padraoBusca, visaoReceita,
} from "@/lib/biblioteca";

describe("formatação", () => {
  it("null é indisponível, traço é Tr, número usa vírgula", () => {
    expect(formatarValor(null, "g")).toBe("indisponível");
    expect(formatarValor(0, "mg", true)).toBe("traço (Tr)");
    expect(formatarValor(2.5208, "g")).toBe("2,5 g");
    expect(formatarValor(128.2585, "kcal")).toBe("128 kcal");
  });
  it("fonte e revisão", () => {
    expect(linhaFonte("TACO", "3")).toBe("Fonte: TACO 4ª ed. (NEPA/UNICAMP, 2011), alimento nº 3");
    expect(linhaFonte(null, null)).toBe("Fonte não informada");
    expect(linhaRevisao(null)).toBe("Revisão pendente");
    expect(linhaRevisao("2026-11-26T15:00:00Z")).toBe("Revisado em 26/11/2026");
  });
});

describe("linhasAlimento", () => {
  const a = {
    porcao_ref_g: 50, energia_kcal: 100, proteina_g: null, lipidio_g: 0, carboidrato_g: 20, fibra_g: 2, sodio_mg: 10,
    tracos: ["lipidio_g", "niacina_mg"], outros_nutrientes: { niacina_mg: 0, calcio_mg: 5, vitamina_c_mg: null },
  };
  it("por 100 g, por porção, indisponível e traço", () => {
    const l = Object.fromEntries(linhasAlimento(a).map((x) => [x.chave, x]));
    expect(l.energia_kcal).toMatchObject({ por100: "100 kcal", porPorcao: "50 kcal" });
    expect(l.proteina_g).toMatchObject({ por100: "indisponível", porPorcao: "indisponível" });
    expect(l.lipidio_g.por100).toBe("traço (Tr)");
    expect(l.niacina_mg.porPorcao).toBe("traço (Tr)");
    expect(l.calcio_mg).toMatchObject({ rotulo: "Cálcio", por100: "5 mg", porPorcao: "2,5 mg" });
    expect(l.vitamina_c_mg.por100).toBe("indisponível");
  });
});

describe("visaoReceita", () => {
  const arroz = { energia_kcal: 100, proteina_g: 2 };
  const itens = [
    { nome: "Arroz", gramas: 200, medida_caseira: "1 xícara", valores100: arroz },
    { nome: null, gramas: 50, medida_caseira: null, valores100: null },
  ];
  it("ingrediente invisível: parcial, nunca zero silencioso", () => {
    const v = visaoReceita(itens, 2, 2);
    expect(v.itens[1]).toMatchObject({ nome: "ingrediente em revisão", emRevisao: true });
    const e = v.linhas.find((l) => l.chave === "energia_kcal")!;
    expect(e).toMatchObject({ total: "200 kcal", porPorcao: "100 kcal", parcial: true });
    expect(v.linhas.find((l) => l.chave === "sodio_mg")).toMatchObject({ total: "indisponível", parcial: true });
    expect(v.itens[0].medida).toBe("1 xícara");
  });
  it("escala quantidades e total; porção fica igual; medida caseira some", () => {
    const v = visaoReceita(itens, 2, 4);
    expect(v.itens[0]).toMatchObject({ gramas: "400 g", medida: null });
    const e = v.linhas.find((l) => l.chave === "energia_kcal")!;
    expect(e).toMatchObject({ total: "400 kcal", porPorcao: "100 kcal" });
  });
  it("completo não é parcial", () => {
    const v = visaoReceita([itens[0]], 1, 1);
    expect(v.linhas.find((l) => l.chave === "energia_kcal")!.parcial).toBe(false);
  });
});

describe("listas", () => {
  it("busca escapa curingas", () => {
    expect(padraoBusca("  ")).toBeNull();
    expect(padraoBusca("100%_x")).toBe("%100\\%\\_x%");
  });
  it("paginação 24 por página", () => {
    expect(faixaDaPagina(undefined)).toEqual({ pagina: 1, de: 0, ate: 23 });
    expect(faixaDaPagina("3")).toEqual({ pagina: 3, de: 48, ate: 71 });
    expect(faixaDaPagina("-5").pagina).toBe(1);
    expect(faixaDaPagina("abc").pagina).toBe(1);
  });
});
