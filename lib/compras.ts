// M09/M10/M11 — regras de estoque, lista de compras e preços. Tudo determinístico, sem IA nem API paga.
// Quantidades em unidade-base: g (massa), ml (volume) ou un (unidades). Nunca se converte massa em volume.

export type Base = "g" | "ml" | "un";

export const CATEGORIAS_COMPRA = {
  carnes: "Carnes", peixes: "Peixes", hortifruti: "Hortifrúti", laticinios: "Laticínios", mercearia: "Mercearia",
  bebidas: "Bebidas", congelados: "Congelados", suplementos: "Suplementos", higiene: "Higiene pessoal",
  limpeza: "Limpeza", domesticos: "Produtos domésticos", outros: "Outros",
} as const;
export type CategoriaCompra = keyof typeof CATEGORIAS_COMPRA;

// Categoria de alimento da biblioteca (slug) → seção do mercado.
const DE_ALIMENTO: Record<string, CategoriaCompra> = {
  "carnes-bovinas": "carnes", aves: "carnes", "carnes-suinas": "carnes", pescados: "peixes",
  verduras: "hortifruti", legumes: "hortifruti", frutas: "hortifruti", tuberculos: "hortifruti",
  leite: "laticinios", ovos: "laticinios", bebidas: "bebidas",
  cereais: "mercearia", leguminosas: "mercearia", oleaginosas: "mercearia", gorduras: "mercearia",
  temperos: "mercearia", industrializados: "mercearia", doces: "mercearia", preparacoes: "mercearia",
};
export const categoriaDoAlimento = (slug: string | null | undefined): CategoriaCompra => (slug && DE_ALIMENTO[slug]) || "outros";

const UNIDADES: Record<string, { base: Base; fator: number }> = {
  g: { base: "g", fator: 1 }, kg: { base: "g", fator: 1000 },
  ml: { base: "ml", fator: 1 }, l: { base: "ml", fator: 1000 },
  un: { base: "un", fator: 1 }, duzia: { base: "un", fator: 12 },
};
export const UNIDADES_ENTRADA = { g: "g", kg: "kg", ml: "mL", l: "L", un: "unidade", duzia: "dúzia" } as const;

export function paraBase(qtd: number, unidade: string): { qtd: number; unidade: Base } {
  const u = UNIDADES[unidade.trim().toLowerCase()];
  if (!u) throw new Error(`unidade desconhecida: ${unidade}`);
  if (!Number.isFinite(qtd) || qtd < 0) throw new Error("quantidade inválida");
  return { qtd: qtd * u.fator, unidade: u.base };
}

export function formatarQtd(qtd: number, unidade: Base): string {
  const f = (n: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(n);
  if (unidade === "g") return qtd >= 1000 ? `${f(qtd / 1000)} kg` : `${f(qtd)} g`;
  if (unidade === "ml") return qtd >= 1000 ? `${f(qtd / 1000)} L` : `${f(qtd)} mL`;
  return `${f(qtd)} un`;
}

// Chave do produto: mesmo alimento da biblioteca = mesma chave; texto livre normalizado
// (sem acento, minúsculo, sem plural simples), para não duplicar "Tomates" e "tomate".
export function chaveProduto(nome: string, alimentoId?: string | null): string {
  if (alimentoId) return `a:${alimentoId}`;
  const t = nome.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").trim().replace(/\s+/g, " ");
  if (!t) throw new Error("nome vazio");
  return "t:" + t.split(" ").map((p) => (p.length > 3 && p.endsWith("s") ? p.slice(0, -1) : p)).join(" ");
}

export type Necessidade = { chave: string; nome: string; alimentoId?: string | null; categoria: CategoriaCompra; qtd: number; unidade: Base };

// Junta necessidades do mesmo produto e unidade (vários familiares/refeições) numa linha só.
export function consolidar(itens: Necessidade[]): Necessidade[] {
  const m = new Map<string, Necessidade>();
  for (const i of itens) {
    if (!(i.qtd > 0)) continue;
    const k = `${i.chave}|${i.unidade}`;
    const atual = m.get(k);
    if (atual) atual.qtd += i.qtd;
    else m.set(k, { ...i });
  }
  return [...m.values()].sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nome.localeCompare(b.nome));
}

export type Saldo = { chave: string; unidade: Base; qtd: number };

// Desconta o que já há em casa. Devolve quanto foi descontado de cada linha (para mostrar e auditar).
export function descontarEstoque(itens: Necessidade[], estoque: Saldo[]): (Necessidade & { descontado: number })[] {
  const disp = new Map<string, number>();
  for (const s of estoque) disp.set(`${s.chave}|${s.unidade}`, (disp.get(`${s.chave}|${s.unidade}`) ?? 0) + Math.max(0, s.qtd));
  return itens.map((i) => {
    const k = `${i.chave}|${i.unidade}`;
    const tem = disp.get(k) ?? 0;
    const descontado = Math.min(tem, i.qtd);
    disp.set(k, tem - descontado);
    return { ...i, qtd: i.qtd - descontado, descontado };
  });
}

// Arredonda para embalagens comerciais: quantas embalagens de `tamanho` cobrem a necessidade.
export function arredondarEmbalagem(qtd: number, tamanho: number): { embalagens: number; total: number } {
  if (!(tamanho > 0)) throw new Error("tamanho de embalagem inválido");
  if (qtd <= 0) return { embalagens: 0, total: 0 };
  const embalagens = Math.ceil(qtd / tamanho - 1e-9);
  return { embalagens, total: embalagens * tamanho };
}

// Embalagens comuns (padrão quando o usuário não informou): referência, não regra.
export const EMBALAGEM_PADRAO: Record<Base, number[]> = { g: [100, 200, 250, 500, 1000, 2000, 5000], ml: [200, 500, 1000, 2000], un: [1, 6, 12] };
export function embalagemSugerida(qtd: number, unidade: Base): number {
  const ops = EMBALAGEM_PADRAO[unidade];
  return ops.find((t) => t >= qtd) ?? ops[ops.length - 1];
}

// Linha da lista: separa a parte manual da do cardápio; total a comprar = manual + cardápio − estoque.
export type LinhaLista = { qtd_manual: number; qtd_cardapio: number; qtd_estoque: number };
export const aComprar = (l: LinhaLista) => Math.max(0, l.qtd_manual + l.qtd_cardapio - l.qtd_estoque);

// Plano de atualização da lista ao regerar pelo cardápio: só mexe em qtd_cardapio/qtd_estoque;
// linhas só-manuais ficam intactas; linhas só-cardápio que sumiram do cardápio são removidas.
export function planejarRegeracao(
  atuais: (LinhaLista & { id: string; chave: string; unidade: Base })[],
  novas: (Necessidade & { descontado: number })[],
): { atualizar: { id: string; qtd_cardapio: number; qtd_estoque: number }[]; inserir: (Necessidade & { descontado: number })[]; remover: string[] } {
  const porChave = new Map(novas.map((n) => [`${n.chave}|${n.unidade}`, n]));
  const atualizar: { id: string; qtd_cardapio: number; qtd_estoque: number }[] = [];
  const remover: string[] = [];
  const vistas = new Set<string>();
  for (const a of atuais) {
    const k = `${a.chave}|${a.unidade}`;
    const n = porChave.get(k);
    vistas.add(k);
    if (n) atualizar.push({ id: a.id, qtd_cardapio: n.qtd + n.descontado, qtd_estoque: n.descontado });
    else if (a.qtd_manual > 0) { if (a.qtd_cardapio || a.qtd_estoque) atualizar.push({ id: a.id, qtd_cardapio: 0, qtd_estoque: 0 }); }
    else remover.push(a.id);
  }
  const inserir = novas.filter((n) => !vistas.has(`${n.chave}|${n.unidade}`) && n.qtd + n.descontado > 0);
  return { atualizar, inserir, remover };
}

// Texto para WhatsApp: só nome, quantidade e seção. Nada de saúde, alergia ou de quem é o pedido.
export function textoWhatsApp(nome: string, linhas: { nome: string; categoria: CategoriaCompra; qtd: number; unidade: Base; comprado?: boolean }[]): string {
  const grupos = new Map<CategoriaCompra, string[]>();
  for (const l of linhas) {
    if (l.comprado || l.qtd <= 0) continue;
    const g = grupos.get(l.categoria) ?? [];
    g.push(`• ${l.nome} — ${formatarQtd(l.qtd, l.unidade)}`);
    grupos.set(l.categoria, g);
  }
  const partes = [`*${nome}*`];
  for (const c of Object.keys(CATEGORIAS_COMPRA) as CategoriaCompra[]) {
    const g = grupos.get(c);
    if (g) partes.push(`\n_${CATEGORIAS_COMPRA[c]}_\n${g.join("\n")}`);
  }
  return partes.join("\n");
}

// ---- Preços (M11) ----

export type Preco = { preco: number; quantidade: number; unidade: Base; data: string; mercado?: string | null };

// Preço por kg, L ou unidade: compara embalagens de tamanhos diferentes.
export function precoUnitario(p: { preco: number; quantidade: number; unidade: Base }): number {
  if (!(p.quantidade > 0)) throw new Error("quantidade inválida");
  return p.unidade === "un" ? p.preco / p.quantidade : (p.preco / p.quantidade) * 1000;
}
export const rotuloUnitario = (u: Base) => (u === "g" ? "por kg" : u === "ml" ? "por litro" : "por unidade");

export function estatisticas(precos: Preco[], hoje: Date, diasRecente = 30) {
  if (!precos.length) return null;
  const ord = [...precos].sort((a, b) => b.data.localeCompare(a.data));
  const unit = ord.map(precoUnitario);
  const menorI = unit.indexOf(Math.min(...unit));
  const ultimo = ord[0];
  const idadeDias = Math.floor((hoje.getTime() - new Date(ultimo.data + "T12:00:00").getTime()) / 86400000);
  return {
    ultimo: { valor: unit[0], data: ultimo.data, mercado: ultimo.mercado ?? null },
    menor: { valor: unit[menorI], data: ord[menorI].data, mercado: ord[menorI].mercado ?? null },
    medio: unit.reduce((s, v) => s + v, 0) / unit.length,
    registros: ord.length,
    antigo: idadeDias > diasRecente, // preço antigo: nunca exibir como oferta atual
  };
}

// Custo de uma quantidade (base) pelo preço unitário de referência.
export function custoDe(qtd: number, unidade: Base, refUnitario: number): number {
  return unidade === "un" ? qtd * refUnitario : (qtd / 1000) * refUnitario;
}

export function inicioDaSemana(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
}
export const inicioDoMes = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
export const isoData = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export type Gasto = { valor: number; categoria: string; mercado: string | null; data: string };
export function resumoGastos(gastos: Gasto[], de: string, ate: string, orcado: number | null) {
  const no = gastos.filter((g) => g.data >= de && g.data <= ate);
  const somar = (chave: (g: Gasto) => string) => {
    const m: Record<string, number> = {};
    for (const g of no) m[chave(g)] = (m[chave(g)] ?? 0) + g.valor;
    return m;
  };
  const total = no.reduce((s, g) => s + g.valor, 0);
  return {
    total,
    porCategoria: somar((g) => g.categoria),
    porMercado: somar((g) => g.mercado ?? "Sem mercado"),
    orcado,
    saldo: orcado === null ? null : orcado - total,
    estourou: orcado !== null && total > orcado,
  };
}

// Substituição econômica: entre alternativas com preço registrado, a mais barata por kg/L/un,
// só se for pelo menos `minimo` (10%) mais barata. Alternativas vêm da tabela de substituições (revisada).
export function substituicaoEconomica(atualUnit: number, alternativas: { nome: string; unit: number }[], minimo = 0.1) {
  const melhor = [...alternativas].sort((a, b) => a.unit - b.unit)[0];
  if (!melhor || melhor.unit > atualUnit * (1 - minimo)) return null;
  return { ...melhor, economia: 1 - melhor.unit / atualUnit };
}

export const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

// ---- Estoque (M09) ----

export type Validade = "vencido" | "vence_logo" | "ok" | "sem_data";
export function situacaoValidade(validade: string | null, hoje: Date, avisoDias = 3): Validade {
  if (!validade) return "sem_data";
  const d = new Date(validade + "T12:00:00");
  const h = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 12);
  const dias = Math.round((d.getTime() - h.getTime()) / 86400000);
  return dias < 0 ? "vencido" : dias <= avisoDias ? "vence_logo" : "ok";
}
export const AVISO_VALIDADE =
  "A data de validade não garante que o alimento está seguro: confira cheiro, aspecto, embalagem e como foi guardado. Alimentos abertos costumam durar menos.";

export const emFalta = (i: { quantidade: number; estoque_minimo: number | null }) =>
  i.quantidade <= 0 || (i.estoque_minimo !== null && i.quantidade < i.estoque_minimo);
