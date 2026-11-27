// Cálculo nutricional determinístico: quantidade_g × valor_100g / 100. Sem arredondar (só na exibição).
// null (ou chave ausente) = indisponível: o nutriente entra em `parcial`, nunca soma zero em silêncio.
// Se nenhum item tem o valor, o total é null (indisponível), não 0.

export type ItemNutricional = { gramas: number; valores100: Record<string, number | null> };
export type Totais = Record<string, number | null>;

function positivo(n: number, nome: string) {
  if (!Number.isFinite(n) || n <= 0) throw new Error(`${nome} deve ser um número > 0`);
}

export function nutrientesDe(itens: ItemNutricional[]): { totais: Totais; parcial: string[] } {
  const chaves = new Set<string>();
  for (const i of itens) {
    if (!Number.isFinite(i.gramas) || i.gramas < 0) throw new Error("gramas deve ser um número ≥ 0");
    for (const [k, v] of Object.entries(i.valores100)) {
      if (v !== null && !Number.isFinite(v)) throw new Error(`valor inválido em ${k}`);
      chaves.add(k);
    }
  }
  const totais: Totais = {};
  const parcial: string[] = [];
  for (const k of chaves) {
    let soma: number | null = null;
    for (const i of itens) {
      const v = i.valores100[k];
      if (v === null || v === undefined) {
        if (!parcial.includes(k)) parcial.push(k);
      } else soma = (soma ?? 0) + (i.gramas * v) / 100;
    }
    totais[k] = soma;
  }
  return { totais, parcial };
}

export function porPorcao(totais: Totais, porcoes: number): Totais {
  positivo(porcoes, "porções");
  return Object.fromEntries(Object.entries(totais).map(([k, v]) => [k, v === null ? null : v / porcoes]));
}

export function escalarReceita<T extends { gramas: number }>(itens: T[], porcoesOrig: number, porcoesNovas: number): T[] {
  positivo(porcoesOrig, "porções originais");
  positivo(porcoesNovas, "porções novas");
  return itens.map((i) => ({ ...i, gramas: (i.gramas * porcoesNovas) / porcoesOrig }));
}
