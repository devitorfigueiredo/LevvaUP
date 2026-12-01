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
