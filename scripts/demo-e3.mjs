// SÓ NO SUPABASE DE TESTE: publica alguns alimentos da TACO e cria receitas fictícias "Teste —" para
// demonstrar o planejamento (M08), a lista de compras (M10) e o custo por receita (M11).
// Não é conteúdo revisado: em produção as receitas vêm do painel, com revisão profissional.
// Uso: node --env-file=.env.local scripts/demo-e3.mjs
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!url?.includes("hvoxjdhrttbveyulyfyh")) throw new Error("Só roda no projeto de teste.");
const db = createClient(url, process.env.SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });

// fonte_ref TACO → alergênicos (fato do próprio alimento; [] = nenhum dos 9 principais).
const ALIMENTOS = {
  53: ["trigo"], 488: ["ovo"], 182: [], 7: [], 458: ["leite"], 226: [], 3: [], 561: [], 410: [], 78: [], 157: [],
  109: [], 70: [], 377: [], 91: [], 112: [], 448: ["leite"], 222: [], 589: ["castanhas"], 214: [], 301: ["peixe"],
};
const RECEITAS = [
  ["Teste — Pão com ovo e banana", "cafe-da-manha", 1, [[53, 50], [488, 50], [182, 80]]],
  ["Teste — Mingau de aveia com mamão", "cafe-da-manha", 1, [[7, 30], [458, 200], [226, 100]]],
  ["Teste — Arroz, feijão, frango e salada", "almoco", 1, [[3, 120], [561, 100], [410, 100], [78, 30], [157, 50]]],
  ["Teste — Arroz, feijão, ovo e legumes", "almoco", 1, [[3, 120], [561, 100], [488, 50], [109, 60], [70, 60]]],
  ["Teste — Peixe com batata e arroz", "almoco", 1, [[301, 120], [91, 150], [3, 100]]],
  ["Teste — Sopa de legumes com carne", "jantar", 2, [[377, 160], [91, 200], [109, 120], [112, 120]]],
  ["Teste — Omelete com salada e pão", "jantar", 1, [[488, 100], [157, 60], [78, 30], [53, 50]]],
  ["Teste — Iogurte com maçã", "lanches", 1, [[448, 170], [222, 100]]],
  ["Teste — Banana com castanha", "lanches", 1, [[182, 80], [589, 15]]],
  ["Teste — Salada de frutas", "sobremesas", 2, [[226, 160], [182, 120], [214, 160]]],
];

const { data: taco } = await db.from("fontes").select("id").eq("sigla", "TACO").single();
const ids = {};
for (const [ref, alerg] of Object.entries(ALIMENTOS)) {
  const { data: a } = await db.from("alimentos").select("id, status, alergenicos").eq("fonte_id", taco.id).eq("fonte_ref", ref).single();
  ids[ref] = a.id;
  if (a.status !== "publicado" || a.alergenicos === null) {
    await db.from("alimentos").update({ alergenicos: alerg, status: "revisao" }).eq("id", a.id);
    const { error } = await db.from("alimentos").update({ status: "publicado" }).eq("id", a.id);
    if (error) throw error;
  }
}
const { data: cats } = await db.from("categorias").select("id, slug").eq("tipo", "receita");
const cat = Object.fromEntries(cats.map((c) => [c.slug, c.id]));
for (const [titulo, slug, porcoes, itens] of RECEITAS) {
  const { data: existe } = await db.from("receitas").select("id").eq("titulo", titulo).maybeSingle();
  if (existe) continue;
  const { data: r, error } = await db.from("receitas").insert({
    titulo, categoria_id: cat[slug], porcoes, status: "revisao",
    descricao: "Receita fictícia para testar o planejamento. Não revisada por profissional.",
  }).select("id").single();
  if (error) throw error;
  const { error: e2 } = await db.from("receita_itens").insert(itens.map(([ref, g], ordem) => ({ receita_id: r.id, alimento_id: ids[ref], gramas: g, ordem })));
  if (e2) throw e2;
  const { error: e3 } = await db.from("receitas").update({ status: "publicado" }).eq("id", r.id);
  if (e3) throw e3;
}
console.log(`ok: ${Object.keys(ALIMENTOS).length} alimentos publicados, ${RECEITAS.length} receitas de teste`);

// Preços FICTÍCIOS (dois mercados de teste) para a família da conta fictícia Ana: só para demonstrar o M11.
const { data: lista } = await db.auth.admin.listUsers({ perPage: 200 });
const ana = lista.users.find((u) => u.email === "ana.teste@example.com");
const { data: mem } = ana ? await db.from("membros").select("familia_id").eq("user_id", ana.id).maybeSingle() : { data: null };
if (mem) {
  const f = mem.familia_id;
  const merc = {};
  for (const nome of ["Mercado Teste A", "Mercado Teste B"]) {
    let { data: m } = await db.from("mercados").select("id").eq("familia_id", f).eq("nome", nome).maybeSingle();
    if (!m) ({ data: m } = await db.from("mercados").insert({ familia_id: f, nome, tipo: "mercado" }).select("id").single());
    merc[nome] = m.id;
  }
  const { count } = await db.from("precos").select("id", { count: "exact", head: true }).eq("familia_id", f).eq("origem", "manual");
  if (!count) {
    // [ref, preço A, preço B, embalagem g] — valores inventados para teste, não são preços reais.
    const P = [[53, 1.2, 1.1, 50], [488, 12, 13.5, 600], [182, 6, 5.5, 1000], [7, 5, 4.6, 250], [458, 5.2, 4.9, 1000], [226, 7, 8, 1000],
      [561, 8, 7.2, 1000], [410, 22, 20, 1000], [78, 3, 3.5, 200], [157, 7, 6.5, 1000], [109, 5, 4.5, 1000], [70, 6, 6.4, 1000],
      [377, 45, 42, 1000], [91, 5.5, 5, 1000], [112, 4, 3.8, 1000], [448, 3.5, 3.2, 170], [222, 9, 10, 1000], [589, 12, 11, 100],
      [214, 4.5, 4, 1000], [301, 38, 35, 1000]];
    const linhas = [];
    for (const [ref, a, b, g] of P) {
      const { data: al } = await db.from("alimentos").select("nome, categorias(slug)").eq("id", ids[ref]).single();
      const base = { familia_id: f, chave: `a:${ids[ref]}`, nome: al.nome, categoria: "mercearia", quantidade: g, unidade: "g", origem: "manual" };
      linhas.push({ ...base, mercado_id: merc["Mercado Teste A"], preco: a, data: "2026-11-25" }, { ...base, mercado_id: merc["Mercado Teste B"], preco: b, data: "2026-11-28" });
    }
    const { error } = await db.from("precos").insert(linhas);
    if (error) throw error;
    console.log(`ok: ${linhas.length} preços fictícios`);
  }
}

// Exercícios de DEMONSTRAÇÃO (rascunho, sem orientações): só a classificação óbvia de grupos e equipamentos,
// para a montagem por divisão funcionar na prévia da equipe de conteúdo. Continuam não publicados e sem revisão.
const CLASSE = {
  "Agachamento livre": [["Quadríceps", "Glúteos"], ["Peso do corpo"], "peso-corporal"],
  "Flexão de braço na parede": [["Peitoral", "Tríceps", "Ombros"], ["Parede"], "peso-corporal"],
  "Prancha abdominal": [["Abdômen", "Oblíquos"], ["Colchonete"], "peso-corporal"],
  "Ponte de glúteos": [["Glúteos", "Posteriores da coxa"], ["Colchonete"], "peso-corporal"],
  "Elevação de panturrilha": [["Panturrilhas"], ["Degrau"], "peso-corporal"],
  "Remada com elástico": [["Dorsais", "Bíceps"], ["Elástico"], "elasticos"],
  "Afundo": [["Quadríceps", "Glúteos"], ["Peso do corpo"], "peso-corporal"],
  "Alongamento de posteriores da coxa": [["Posteriores da coxa"], ["Colchonete"], "alongamentos"],
  "Mobilidade de ombros com bastão": [["Ombros"], ["Bastão"], "mobilidade-ombros"],
  "Marcha estacionária": [["Quadríceps", "Panturrilhas"], ["Peso do corpo"], "baixo-impacto"],
};
const { data: grupos } = await db.from("grupos_musculares").select("id, nome");
const { data: equips } = await db.from("equipamentos").select("id, nome");
const { data: catsEx } = await db.from("categorias").select("id, slug").eq("tipo", "exercicio");
for (const [nome, [gs, eqs, slug]] of Object.entries(CLASSE)) {
  const { data: e } = await db.from("exercicios").select("id, status").eq("nome", nome).eq("demonstracao", true).maybeSingle();
  if (!e) continue;
  const { count } = await db.from("exercicio_grupos").select("exercicio_id", { count: "exact", head: true }).eq("exercicio_id", e.id);
  if (count) continue;
  await db.from("exercicio_grupos").insert(gs.map((g, i) => ({ exercicio_id: e.id, grupo_id: grupos.find((x) => x.nome === g).id, principal: i === 0 })));
  await db.from("exercicio_equipamentos").insert(eqs.map((q) => ({ exercicio_id: e.id, equipamento_id: equips.find((x) => x.nome === q).id })));
  await db.from("exercicios").update({ categoria_id: catsEx.find((c) => c.slug === slug)?.id ?? null }).eq("id", e.id);
}
console.log("ok: exercícios de demonstração classificados");
