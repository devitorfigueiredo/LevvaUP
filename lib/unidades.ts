// Conversões para gramas e formatação de exibição. mL/L só valem para líquidos com densidade 1 (declarado).

const FATOR: Record<string, number> = { g: 1, kg: 1000, mg: 0.001 };
const VOLUME: Record<string, number> = { ml: 1, l: 1000 };

export function paraGramas(qtd: number, unidade: string, opcoes: { densidade1?: boolean } = {}): number {
  if (!Number.isFinite(qtd) || qtd < 0) throw new Error("quantidade deve ser um número ≥ 0");
  const u = unidade.trim().toLowerCase();
  if (u in FATOR) return qtd * FATOR[u];
  if (u in VOLUME) {
    if (!opcoes.densidade1) throw new Error(`${unidade}: conversão só para líquido com densidade 1 declarada`);
    return qtd * VOLUME[u];
  }
  throw new Error(`unidade desconhecida: ${unidade}`);
}

export function paraExibir(valor: number | null, casas = 1): string {
  if (valor === null) return "indisponível";
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: casas }).format(valor);
}

// "1,5" e "1.234,5" (pt-BR) ou "128.2585" (ponto decimal). Vazio = null (indisponível). Inválido lança erro.
// Sem `decimal`, "1.234" (só grupos de milhar) é ambíguo e lança erro: pode ser 1234 ou 1,234.
export function lerNumero(v: string | number | null | undefined, opcoes: { decimal?: "," | "." } = {}): number | null {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new Error("número inválido");
    return v;
  }
  let s = v.trim();
  if (s === "") return null;
  if (!opcoes.decimal && /^-?\d{1,3}(\.\d{3})+$/.test(s)) throw new Error("número ambíguo");
  const decimal = opcoes.decimal ?? (s.includes(",") ? "," : ".");
  s = decimal === "," ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  if (!/^-?\d+(\.\d+)?$/.test(s)) throw new Error("número inválido");
  return Number(s);
}
