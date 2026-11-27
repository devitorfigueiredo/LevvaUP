import { describe, expect, it } from "vitest";
import { ENTIDADES, importarCsv } from "@/lib/conteudo";
import {
  CATEGORIAS_MIDIA, PAINEL, acoesDeStatus, consultaDe, exportarCsv, faltando, lerForm, lerParametros, linhasValidas,
  paraBanco, paraExportacao, porSlug, quem,
} from "@/lib/painel";

const alimentos = porSlug("alimentos")!;
const fd = (o: Record<string, string | string[]>) => ({
  get: (k: string) => { const v = o[k]; return Array.isArray(v) ? v[0] : v ?? null; },
  getAll: (k: string) => { const v = o[k]; return v === undefined ? [] : Array.isArray(v) ? v : [v]; },
});

describe("config", () => {
  it("toda entidade do painel existe em ENTIDADES e os slugs são únicos", () => {
    expect(new Set(PAINEL.map((c) => c.slug)).size).toBe(PAINEL.length);
    for (const c of PAINEL) expect(ENTIDADES).toHaveProperty(c.entidade);
  });
  it("categorias de mídia pedidas existem com slug válido", () => {
    expect(CATEGORIAS_MIDIA).toHaveLength(8);
    for (const [slug] of CATEGORIAS_MIDIA) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
  it("fluxo de botões por status", () => {
    expect(acoesDeStatus("rascunho").map((a) => a.rotulo)).toEqual(["Enviar para revisão"]);
    expect(acoesDeStatus("revisao").map((a) => a.para)).toEqual(["publicado", "rascunho"]);
    expect(acoesDeStatus("publicado").map((a) => a.para)).toEqual(["arquivado"]);
    expect(acoesDeStatus("arquivado").map((a) => a.para)).toEqual(["rascunho"]);
  });
  it("quem", () => {
    expect(quem("abc", "abc")).toBe("você");
    expect(quem("12345678-aaaa", "x")).toBe("12345678");
    expect(quem(null, "x")).toBe("—");
  });
});

describe("incompletos", () => {
  it("alimento: lista os campos faltando; nutriente nulo não conta; lista vazia conta como informada", () => {
    const row = { nome: "Arroz", categoria_id: "c", descricao: null, porcao_ref_g: 100, conservacao: "  ", unidade_comercial: "kg",
      alergenicos: [], midia_id: null, energia_kcal: null };
    expect(faltando(alimentos, row)).toEqual(["Descrição", "Conservação", "Foto"]);
    expect(faltando(alimentos, { ...row, alergenicos: null })).toContain("Alergênicos");
  });
});

describe("parâmetros e consulta", () => {
  it("normaliza parâmetros inválidos", () => {
    expect(lerParametros({ pagina: "-3", status: "x", categoria: "nao-uuid", q: "  arroz ", incompleto: "1" })).toEqual(
      { q: "arroz", categoria: "", status: "", incompleto: true, pagina: 1, ordem: "atualizado" });
  });
  it("monta busca, filtros, incompletos, paginação e ordem", () => {
    const cat = "11111111-1111-1111-1111-111111111111";
    const c = consultaDe(alimentos, lerParametros({ q: "100%", categoria: cat, status: "revisao", incompleto: "1", pagina: "3", ordem: "nome" }));
    expect(c.ilike).toEqual(["nome", "%100\\%%"]);
    expect(c.eq).toEqual([["categoria_id", cat], ["status", "revisao"]]);
    expect(c.or).toBe("categoria_id.is.null,descricao.is.null,porcao_ref_g.is.null,conservacao.is.null,unidade_comercial.is.null,alergenicos.is.null,midia_id.is.null");
    expect([c.de, c.ate]).toEqual([50, 74]);
    expect(c.ordem).toEqual({ col: "nome", asc: true });
  });
  it("tabela sem status ignora o filtro de status; padrão ordena por atualização", () => {
    const c = consultaDe(porSlug("fontes")!, lerParametros({ status: "publicado" }));
    expect(c.eq).toEqual([]);
    expect(c.ordem).toEqual({ col: "atualizado_em", asc: false });
  });
});

describe("lerForm", () => {
  const campos = alimentos.campos;
  it("converte números com vírgula, vazio vira null, linhas e kv", () => {
    const r = lerForm(campos, fd({
      nome: " Arroz ", categoria_id: "c1", porcao_ref_g: "100", energia_kcal: "128,5", proteina_g: "",
      tracos: "fibra\n\n", alergenicos: "", alergenicos__nenhum: "on", outros_nutrientes__k: ["Cálcio (mg)", ""], outros_nutrientes__v: ["4,5", ""],
    }));
    expect(r.erros).toEqual({});
    expect(r.valor).toMatchObject({ nome: "Arroz", energia_kcal: 128.5, proteina_g: null, tracos: ["fibra"], alergenicos: [],
      outros_nutrientes: { "Cálcio (mg)": 4.5 }, descricao: null });
  });
  it("alergênicos vazio sem a caixa = null (indisponível); tracos vazio = []", () => {
    const r = lerForm(campos, fd({ nome: "A", categoria_id: "c", porcao_ref_g: "100" }));
    expect(r.valor).toMatchObject({ alergenicos: null, tracos: [] });
  });
  it("erros em português", () => {
    const r = lerForm(campos, fd({ nome: "", porcao_ref_g: "0", energia_kcal: "muito", outros_nutrientes__k: ["Ferro"], outros_nutrientes__v: [""] }));
    expect(r.erros).toMatchObject({ nome: "obrigatório", categoria_id: "obrigatório", porcao_ref_g: "deve ser ≥ 0.001", energia_kcal: "número inválido",
      outros_nutrientes: "Ferro: falta o valor" });
  });
});

describe("importação e exportação", () => {
  const m = { categorias: new Map([["cereais", "id-cer"]]), fontes: new Map([["TACO", "id-taco"]]) };
  it("troca slug/sigla por id e força rascunho", () => {
    const r = paraBanco(alimentos, { nome: "X", categoria: "cereais", fonte: "TACO", status: "publicado", tracos: null }, m);
    expect(r).toEqual({ ok: true, linha: { nome: "X", categoria_id: "id-cer", fonte_id: "id-taco", status: "rascunho" } });
  });
  it("categoria ou fonte inexistente é recusada com motivo", () => {
    expect(paraBanco(alimentos, { nome: "X", categoria: "nada" }, m)).toEqual({ ok: false, erro: 'categoria: "nada" não existe' });
    expect(paraBanco(alimentos, { nome: "X", categoria: "cereais", fonte: "ZZ" }, m)).toEqual({ ok: false, erro: 'fonte: "ZZ" não existe' });
  });
  it("tabela sem status não ganha coluna status", () => {
    const r = paraBanco(porSlug("fontes")!, { sigla: "A", nome: "B" }, m);
    expect(r).toEqual({ ok: true, linha: { sigla: "A", nome: "B" } });
  });
  it("exporta e reimporta (ida e volta) com acento, vírgula e lista", () => {
    const row = { nome: "Pão, francês", categoria_id: "id-cer", fonte_id: "id-taco", energia_kcal: 300, alergenicos: ["glúten", "soja"], status: "revisao", descricao: null };
    const exp = paraExportacao(alimentos, row, { categorias: new Map([["id-cer", "cereais"]]), fontes: new Map([["id-taco", "TACO"]]) });
    expect(exp).toMatchObject({ nome: "Pão, francês", categoria: "cereais", fonte: "TACO", alergenicos: ["glúten", "soja"], descricao: null });
    const imp = importarCsv("alimento", exportarCsv(alimentos, [exp]));
    expect(imp.recusados).toEqual([]);
    expect(imp.validos[0]).toMatchObject({ nome: "Pão, francês", categoria: "cereais", alergenicos: ["glúten", "soja"], energia_kcal: 300 });
  });
  it("linhasValidas numera os itens aceitos pulando os recusados", () => {
    expect(linhasValidas(4, [3], 2)).toEqual([2, 4, 5]);
    expect(linhasValidas(2, [], 1)).toEqual([1, 2]);
  });
});
