import { describe, expect, it } from "vitest";
import { escalarReceita, nutrientesDe, porPorcao } from "@/lib/nutricao";

// Valores exatos de supabase/dados/taco-4ed.json (por 100 g).
const arroz = { energia_kcal: 128.2585, proteina_g: 2.5208, vitamina_c_mg: null }; // TACO 3, Arroz, tipo 1, cozido
const feijao = { energia_kcal: 76.4241, proteina_g: 4.775, vitamina_c_mg: 0.0 }; // TACO 561, Feijão, carioca, cozido
const leite = { energia_kcal: null, calcio_mg: 122.58 }; // TACO 458, Leite, de vaca, integral (sem energia na TACO)

describe("nutrientesDe", () => {
  it("150 g de arroz tipo 1 cozido = 1,5 × 128,2585 kcal", () => {
    const { totais, parcial } = nutrientesDe([{ gramas: 150, valores100: { energia_kcal: arroz.energia_kcal } }]);
    expect(totais.energia_kcal).toBeCloseTo(192.38775, 10);
    expect(parcial).toEqual([]);
  });

  it("soma ingredientes: 150 g de arroz + 100 g de feijão", () => {
    const { totais } = nutrientesDe([
      { gramas: 150, valores100: arroz },
      { gramas: 100, valores100: feijao },
    ]);
    expect(totais.energia_kcal).toBeCloseTo(192.38775 + 76.4241, 10);
    expect(totais.proteina_g).toBeCloseTo(1.5 * 2.5208 + 4.775, 10);
  });

  it("null é indisponível: total marcado parcial, nunca somado como zero em silêncio", () => {
    const { totais, parcial } = nutrientesDe([
      { gramas: 150, valores100: arroz },
      { gramas: 100, valores100: feijao },
    ]);
    expect(parcial).toEqual(["vitamina_c_mg"]);
    expect(totais.vitamina_c_mg).toBe(0); // só o feijão (0,0 medido) entrou
  });

  it("chave ausente em um item também conta como indisponível", () => {
    const { totais, parcial } = nutrientesDe([
      { gramas: 200, valores100: leite },
      { gramas: 100, valores100: feijao },
    ]);
    expect(parcial.sort()).toEqual(["calcio_mg", "energia_kcal", "proteina_g", "vitamina_c_mg"]);
    expect(totais.energia_kcal).toBeCloseTo(76.4241, 10);
    expect(totais.calcio_mg).toBeCloseTo(2 * 122.58, 10);
  });

  it("nutriente sem nenhum valor disponível tem total null (não 0) e fica em parcial", () => {
    const { totais, parcial } = nutrientesDe([{ gramas: 150, valores100: arroz }]);
    expect(totais.vitamina_c_mg).toBeNull();
    expect(parcial).toEqual(["vitamina_c_mg"]);
    expect(porPorcao(totais, 2).vitamina_c_mg).toBeNull();
  });

  it("lista vazia dá totais vazios; gramas inválidas são recusadas", () => {
    expect(nutrientesDe([])).toEqual({ totais: {}, parcial: [] });
    expect(() => nutrientesDe([{ gramas: -1, valores100: arroz }])).toThrow();
    expect(() => nutrientesDe([{ gramas: Number.NaN, valores100: arroz }])).toThrow();
    expect(() => nutrientesDe([{ gramas: 10, valores100: { energia_kcal: Number.POSITIVE_INFINITY } }])).toThrow();
  });
});

describe("porPorcao", () => {
  it("divide os totais pelo número de porções", () => {
    expect(porPorcao({ energia_kcal: 192.38775, proteina_g: 3.7812 }, 3)).toEqual({
      energia_kcal: 192.38775 / 3,
      proteina_g: 3.7812 / 3,
    });
  });
  it("recusa porções ≤ 0 ou não finitas", () => {
    expect(() => porPorcao({ energia_kcal: 1 }, 0)).toThrow();
    expect(() => porPorcao({ energia_kcal: 1 }, Number.NaN)).toThrow();
  });
});

describe("escalarReceita", () => {
  it("4 → 6 porções multiplica as gramas por 1,5 e preserva os outros campos", () => {
    const itens = [
      { gramas: 200, valores100: arroz, medida: "1 xícara" },
      { gramas: 120, valores100: feijao, medida: "1 concha" },
    ];
    const novos = escalarReceita(itens, 4, 6);
    expect(novos.map((i) => i.gramas)).toEqual([300, 180]);
    expect(novos[0].medida).toBe("1 xícara");
    expect(itens[0].gramas).toBe(200); // não muta a entrada
    const total = nutrientesDe(novos).totais.energia_kcal;
    expect(total).toBeCloseTo(1.5 * nutrientesDe(itens).totais.energia_kcal!, 10);
  });
  it("recusa porções inválidas", () => {
    expect(() => escalarReceita([], 0, 6)).toThrow();
    expect(() => escalarReceita([], 4, -1)).toThrow();
  });
});
