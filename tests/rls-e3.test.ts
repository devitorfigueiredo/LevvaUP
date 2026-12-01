import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SERVICE = process.env.SUPABASE_SERVICE_KEY!;

// Cenário fictício: família F1 (A admin, C adulto, dependente D sob responsabilidade de A) e família F2 (B).
describe.skipIf(!SERVICE || !URL_ || !ANON)("RLS E3: avaliação, cardápio, estoque, compras, preços e treinos", () => {
  let admin: SupabaseClient;
  const run = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const senha = `Tmp-${run}-Aa1!`;
  const ids: Record<string, string> = {};
  let a: SupabaseClient, b: SupabaseClient, c: SupabaseClient, anon: SupabaseClient;
  let f1 = "", f2 = "", dep = "";

  async function conta(n: string) {
    const r = await admin.auth.admin.createUser({ email: `e3-${n}-${run}@example.com`, password: senha, email_confirm: true, user_metadata: { nome: n.toUpperCase() } });
    if (r.error) throw r.error;
    ids[n] = r.data.user!.id;
    const cli = createClient(URL_, ANON, { auth: { persistSession: false } });
    const s = await cli.auth.signInWithPassword({ email: `e3-${n}-${run}@example.com`, password: senha });
    if (s.error) throw s.error;
    return cli;
  }

  beforeAll(async () => {
    admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });
    anon = createClient(URL_, ANON, { auth: { persistSession: false } });
    a = await conta("a"); b = await conta("b"); c = await conta("c");
    f1 = (await a.rpc("criar_familia", { p_nome: `F1 ${run}` })).data;
    f2 = (await b.rpc("criar_familia", { p_nome: `F2 ${run}` })).data;
    expect(f1 && f2).toBeTruthy();
    const m = await admin.from("membros").insert({ familia_id: f1, user_id: ids.c, papel: "adulto" });
    expect(m.error).toBeNull();
    dep = (await a.rpc("criar_dependente", { p_nome: "Lia Teste", p_nascimento: "2018-03-10" })).data;
    expect(dep).toBeTruthy();
  });

  afterAll(async () => {
    for (const f of [f1, f2]) if (f) await admin.from("familias").delete().eq("id", f);
    for (const id of Object.values(ids)) await admin.auth.admin.deleteUser(id);
  });

  it("avaliação: dono e responsável gravam; outro adulto da família, outra família e anônimo não leem", async () => {
    expect((await a.from("avaliacoes").insert({ user_id: ids.a, respostas: { objetivos: ["habitos"] } })).error).toBeNull();
    expect((await a.from("avaliacoes").insert({ dependente_id: dep, respostas: { alergias: ["ovo"] } })).error).toBeNull();
    expect((await a.from("avaliacoes").select("id")).data).toHaveLength(2);
    expect((await c.from("avaliacoes").select("id")).data).toHaveLength(0);
    expect((await b.from("avaliacoes").select("id")).data).toHaveLength(0);
    expect((await anon.from("avaliacoes").select("id")).data ?? []).toHaveLength(0);
    // C não grava pelo dependente de A nem em nome de A; criado_por não pode ser forjado.
    expect((await c.from("avaliacoes").insert({ dependente_id: dep, respostas: {} })).error).not.toBeNull();
    expect((await c.from("avaliacoes").insert({ user_id: ids.a, respostas: {} })).error).not.toBeNull();
    expect((await a.from("avaliacoes").insert({ user_id: ids.a, respostas: {}, criado_por: ids.c })).error).not.toBeNull();
  });

  it("refeições: a da família aparece para todos da família; a pessoal, só para o dono", async () => {
    const hoje = "2026-12-01";
    expect((await a.from("refeicoes").insert({ familia_id: f1, data: hoje, momento: "jantar", descricao: "Sopa da família" })).error).toBeNull();
    expect((await a.from("refeicoes").insert({ user_id: ids.a, data: hoje, momento: "cafe", descricao: "Pão" })).error).toBeNull();
    expect((await c.from("refeicoes").select("descricao")).data?.map((r) => r.descricao)).toEqual(["Sopa da família"]);
    expect((await b.from("refeicoes").select("id")).data).toHaveLength(0);
    expect((await b.from("refeicoes").insert({ familia_id: f1, data: hoje, momento: "jantar", descricao: "invasão" })).error).not.toBeNull();
    expect((await c.from("refeicoes").insert({ dependente_id: dep, data: hoje, momento: "almoco", descricao: "x" })).error).not.toBeNull();
    expect((await a.from("refeicoes").insert({ dependente_id: dep, data: hoje, momento: "almoco", descricao: "Arroz" })).error).toBeNull();
  });

  it("estoque: quantidade só muda por movimento, com histórico; outra família não vê nem movimenta", async () => {
    const ins = await a.from("estoque_itens").insert({ familia_id: f1, chave: "t:arroz", nome: "Arroz", quantidade: 1000, unidade: "g", categoria: "mercearia" }).select("id").single();
    expect(ins.error).toBeNull();
    const item = ins.data!.id;
    expect((await c.rpc("movimentar_estoque", { p_item: item, p_tipo: "saida", p_qtd: 300, p_motivo: "almoço" })).data).toBe(700);
    expect((await c.rpc("movimentar_estoque", { p_item: item, p_tipo: "saida", p_qtd: 5000 })).error).not.toBeNull();
    expect((await a.rpc("movimentar_estoque", { p_item: item, p_tipo: "ajuste", p_qtd: 650, p_motivo: "contagem" })).data).toBe(650);
    expect((await b.rpc("movimentar_estoque", { p_item: item, p_tipo: "entrada", p_qtd: 1 })).error).not.toBeNull();
    expect((await b.from("estoque_itens").select("id")).data).toHaveLength(0);
    expect((await a.from("estoque_itens").update({ quantidade: 99999 }).eq("id", item)).error).not.toBeNull();
    const mov = await a.from("estoque_movimentos").select("tipo, saldo_apos").eq("item_id", item).order("id");
    expect(mov.data).toEqual([{ tipo: "entrada", saldo_apos: 1000 }, { tipo: "saida", saldo_apos: 700 }, { tipo: "ajuste", saldo_apos: 650 }]);
    expect((await b.from("estoque_movimentos").select("id").eq("item_id", item)).data).toHaveLength(0);
  });

  it("compras: lista familiar compartilhada; confirmar 2× não duplica estoque nem preço; lista individual é privada", async () => {
    const merc = await a.from("mercados").insert({ familia_id: f1, nome: "Mercado Teste" }).select("id").single();
    const mercB = await b.from("mercados").insert({ familia_id: f2, nome: "Mercado B" }).select("id").single();
    const lista = await a.from("listas_compras").insert({ familia_id: f1, nome: "Semana", tipo: "semanal" }).select("id").single();
    expect(lista.error).toBeNull();
    const it1 = await c.from("lista_itens").insert({ lista_id: lista.data!.id, chave: "t:feijao", nome: "Feijão", unidade: "g", qtd_manual: 1000, categoria: "mercearia" }).select("id").single();
    expect(it1.error).toBeNull();
    // mesmo produto e unidade de novo: recusado (não duplica)
    expect((await a.from("lista_itens").insert({ lista_id: lista.data!.id, chave: "t:feijao", nome: "feijão", unidade: "g", qtd_cardapio: 500 })).error).not.toBeNull();
    expect((await b.from("lista_itens").select("id").eq("lista_id", lista.data!.id)).data).toHaveLength(0);
    // mercado de outra família é recusado
    expect((await a.rpc("confirmar_compra", { p_item: it1.data!.id, p_qtd: 1000, p_preco: 8.5, p_mercado: mercB.data!.id })).error).not.toBeNull();
    const ok1 = await a.rpc("confirmar_compra", { p_item: it1.data!.id, p_qtd: 1000, p_preco: 8.5, p_mercado: merc.data!.id });
    expect(ok1.error).toBeNull();
    const ok2 = await c.rpc("confirmar_compra", { p_item: it1.data!.id, p_qtd: 1000, p_preco: 8.5, p_mercado: merc.data!.id });
    expect(ok2.data).toBe(ok1.data);
    const est = await a.from("estoque_itens").select("quantidade").eq("chave", "t:feijao").eq("familia_id", f1);
    expect(est.data).toEqual([{ quantidade: 1000 }]);
    expect((await a.from("precos").select("preco, origem").eq("chave", "t:feijao")).data).toEqual([{ preco: 8.5, origem: "compra" }]);
    expect((await b.rpc("confirmar_compra", { p_item: it1.data!.id, p_qtd: 1, p_preco: 1, p_mercado: null })).error).not.toBeNull();
    expect((await a.from("lista_itens").update({ estoque_em: null }).eq("id", it1.data!.id)).error).not.toBeNull();
    // lista individual de C (user_id): A não vê
    expect((await c.from("listas_compras").insert({ user_id: ids.c, nome: "Minha" })).error).toBeNull();
    expect((await a.from("listas_compras").select("nome")).data?.map((l) => l.nome)).toEqual(["Semana"]);
  });

  it("preços: outra família não grava na sua; ninguém forja preço de compra", async () => {
    expect((await b.from("precos").insert({ familia_id: f1, chave: "t:x", nome: "X", preco: 1, quantidade: 1, unidade: "un", data: "2026-12-01" })).error).not.toBeNull();
    expect((await a.from("precos").insert({ familia_id: f1, chave: "t:x", nome: "X", preco: 1, quantidade: 1, unidade: "un", data: "2026-12-01", origem: "compra" })).error).not.toBeNull();
    expect((await a.from("precos").insert({ familia_id: f1, chave: "t:x", nome: "X", preco: 1, quantidade: 1, unidade: "un", data: "2026-12-01" })).error).toBeNull();
    expect((await a.from("orcamentos").insert({ familia_id: f1, tipo: "semanal", inicio: "2026-11-30", valor: 300 })).error).toBeNull();
    expect((await b.from("orcamentos").select("id")).data).toHaveLength(0);
  });

  it("treinos e atividades: responsável registra pelo dependente; outro adulto não vê", async () => {
    const ex = await admin.from("exercicios").select("id").limit(1).single();
    const t = await a.from("treinos").insert({ dependente_id: dep, nome: "Brincadeiras" }).select("id").single();
    expect(t.error).toBeNull();
    expect((await a.from("treino_exercicios").insert({ treino_id: t.data!.id, exercicio_id: ex.data!.id })).error).toBeNull();
    const s = await a.from("sessoes_treino").insert({ user_id: ids.a, data: "2026-12-01", esforco: 6, desconforto: 1 }).select("id").single();
    expect((await a.from("sessao_series").insert({ sessao_id: s.data!.id, exercicio_id: ex.data!.id, serie: 1, repeticoes: 10, carga_kg: 8 })).error).toBeNull();
    expect((await a.from("atividades").insert({ user_id: ids.a, tipo: "caminhada", data: "2026-12-01", duracao_min: 30, distancia_km: 3 })).error).toBeNull();
    for (const tab of ["treinos", "treino_exercicios", "sessoes_treino", "sessao_series", "atividades"]) {
      expect((await c.from(tab).select("*")).data, tab).toHaveLength(0);
      expect((await b.from(tab).select("*")).data, tab).toHaveLength(0);
    }
    expect((await c.from("sessao_series").insert({ sessao_id: s.data!.id, exercicio_id: ex.data!.id, serie: 2, repeticoes: 1 })).error).not.toBeNull();
  });
});
