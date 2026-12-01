"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ingredientesDoCardapio } from "@/lib/cardapio";
import { carregarCandidatas } from "@/lib/cardapioDados";
import {
  CATEGORIAS_COMPRA, categoriaDoAlimento, chaveProduto, consolidar, descontarEstoque, paraBase, planejarRegeracao,
  type Base, type CategoriaCompra,
} from "@/lib/compras";
import { contexto } from "@/lib/contexto";

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const num = (v: FormDataEntryValue | null) => { const n = Number(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : NaN; };
const categoria = (v: unknown): CategoriaCompra => (typeof v === "string" && v in CATEGORIAS_COMPRA ? (v as CategoriaCompra) : "outros");
const fim = () => revalidatePath("/", "layout");

export async function criarLista(form: FormData) {
  const ctx = await contexto();
  const nome = String(form.get("nome") ?? "").trim().slice(0, 80) || "Lista de compras";
  const tipo = ["semanal", "mensal"].includes(String(form.get("tipo"))) ? String(form.get("tipo")) : "personalizada";
  const individual = form.get("escopo") === "individual" || !ctx.familiaId;
  const dono = individual ? { familia_id: null, user_id: ctx.user.id } : { familia_id: ctx.familiaId, user_id: null };
  const origem = String(form.get("origem") || "") || null;
  const { data: l, error } = await ctx.supabase.from("listas_compras").insert({ ...dono, nome, tipo, origem_id: origem, criado_por: ctx.user.id }).select("id").single();
  if (error || !l) return;
  if (origem) {
    // Reaproveitar: copia produtos e quantidades (como manuais), sem compras nem preços.
    const { data: itens } = await ctx.supabase.from("lista_itens").select("chave, nome, alimento_id, categoria, unidade, qtd_manual, qtd_cardapio").eq("lista_id", origem);
    if (itens?.length) await ctx.supabase.from("lista_itens").insert(itens.map((i) => ({
      lista_id: l.id, chave: i.chave, nome: i.nome, alimento_id: i.alimento_id, categoria: i.categoria, unidade: i.unidade,
      qtd_manual: Number(i.qtd_manual) + Number(i.qtd_cardapio),
    })));
  }
  redirect(`/compras/${l.id}`);
}

export async function adicionarItem(form: FormData) {
  const ctx = await contexto();
  const lista = String(form.get("lista"));
  const nome = String(form.get("nome") ?? "").trim().slice(0, 120);
  const qtd = num(form.get("qtd"));
  if (!nome || !(qtd > 0)) return;
  let base: { qtd: number; unidade: Base };
  try { base = paraBase(qtd, String(form.get("unidade") ?? "un")); } catch { return; }
  const chave = chaveProduto(nome);
  // Produto equivalente já na lista (mesma chave e unidade): soma na parte manual em vez de duplicar.
  const { data: existe } = await ctx.supabase.from("lista_itens").select("id, qtd_manual").eq("lista_id", lista).eq("chave", chave).eq("unidade", base.unidade).maybeSingle();
  if (existe) await ctx.supabase.from("lista_itens").update({ qtd_manual: Number(existe.qtd_manual) + base.qtd }).eq("id", existe.id);
  else await ctx.supabase.from("lista_itens").insert({ lista_id: lista, chave, nome, categoria: categoria(form.get("categoria")), unidade: base.unidade, qtd_manual: base.qtd });
  fim();
}

export async function atualizarItem(form: FormData) {
  const ctx = await contexto();
  const id = String(form.get("id"));
  const acao = String(form.get("acao"));
  if (acao === "remover") await ctx.supabase.from("lista_itens").delete().eq("id", id);
  else if (acao === "manual") {
    const q = num(form.get("qtd"));
    if (q >= 0) await ctx.supabase.from("lista_itens").update({ qtd_manual: q }).eq("id", id);
  } else if (acao === "comprar") {
    const qtd = num(form.get("qtd"));
    const preco = String(form.get("preco") ?? "").trim() ? num(form.get("preco")) : null;
    const local = ["geladeira", "freezer", "despensa"].includes(String(form.get("local"))) ? String(form.get("local")) : "despensa";
    const validade = DATA.test(String(form.get("validade"))) ? String(form.get("validade")) : null;
    if (!(qtd > 0) || (preco !== null && !(preco >= 0))) return;
    const { error } = await ctx.supabase.rpc("confirmar_compra", {
      p_item: id, p_qtd: qtd, p_preco: preco, p_mercado: String(form.get("mercado") || "") || null, p_local: local, p_validade: validade,
    });
    if (error) console.error("confirmar_compra:", error.code, error.message);
  }
  fim();
}

export async function concluirLista(form: FormData) {
  const ctx = await contexto();
  const status = form.get("status") === "aberta" ? "aberta" : "concluida";
  await ctx.supabase.from("listas_compras").update({ status }).eq("id", String(form.get("lista")));
  fim();
}

// Cardápio → lista: soma os ingredientes das refeições que eu vejo (minhas, dos meus dependentes e da família),
// desconta o estoque da casa e atualiza a lista do período sem tocar no que foi adicionado à mão.
export async function levarParaLista(form: FormData) {
  const ctx = await contexto();
  const de = String(form.get("de")), ate = String(form.get("ate"));
  if (!DATA.test(de) || !DATA.test(ate)) return;
  const [{ data: refs }, candidatas, { data: estoque }] = await Promise.all([
    ctx.supabase.from("refeicoes").select("receita_id, porcoes").gte("data", de).lte("data", ate).not("receita_id", "is", null),
    carregarCandidatas(ctx.supabase),
    ctx.supabase.from("estoque_itens").select("chave, unidade, quantidade").eq(ctx.filtroCasa[0], ctx.filtroCasa[1]),
  ]);
  const ingredientes = ingredientesDoCardapio((refs ?? []).map((r) => ({ receitaId: r.receita_id, porcoes: Number(r.porcoes ?? 1) })), new Map(candidatas.map((c) => [c.id, c])));
  const necessidades = descontarEstoque(
    consolidar(ingredientes.map((i) => ({ chave: chaveProduto(i.nome, i.alimentoId), nome: i.nome, alimentoId: i.alimentoId, categoria: categoriaDoAlimento(i.categoria), qtd: i.gramas, unidade: "g" as Base }))),
    (estoque ?? []).map((e) => ({ chave: e.chave, unidade: e.unidade as Base, qtd: Number(e.quantidade) })),
  );
  const nome = `Cardápio ${de.slice(8, 10)}/${de.slice(5, 7)} a ${ate.slice(8, 10)}/${ate.slice(5, 7)}`;
  let { data: lista } = await ctx.supabase.from("listas_compras").select("id").eq(ctx.filtroCasa[0], ctx.filtroCasa[1]).eq("nome", nome).eq("status", "aberta").maybeSingle();
  if (!lista) {
    ({ data: lista } = await ctx.supabase.from("listas_compras").insert({ ...ctx.donoCasa, nome, tipo: "semanal", inicio: de, fim: ate, criado_por: ctx.user.id }).select("id").single());
  }
  if (!lista) return;
  const { data: atuais } = await ctx.supabase.from("lista_itens").select("id, chave, unidade, qtd_manual, qtd_cardapio, qtd_estoque, comprado").eq("lista_id", lista.id);
  // Itens já comprados ficam como estão.
  const abertos = (atuais ?? []).filter((a) => !a.comprado).map((a) => ({ ...a, unidade: a.unidade as Base, qtd_manual: Number(a.qtd_manual), qtd_cardapio: Number(a.qtd_cardapio), qtd_estoque: Number(a.qtd_estoque) }));
  const comprados = new Set((atuais ?? []).filter((a) => a.comprado).map((a) => `${a.chave}|${a.unidade}`));
  const plano = planejarRegeracao(abertos, necessidades.filter((n) => !comprados.has(`${n.chave}|${n.unidade}`)));
  for (const u of plano.atualizar) await ctx.supabase.from("lista_itens").update({ qtd_cardapio: u.qtd_cardapio, qtd_estoque: u.qtd_estoque }).eq("id", u.id);
  if (plano.remover.length) await ctx.supabase.from("lista_itens").delete().in("id", plano.remover);
  if (plano.inserir.length) await ctx.supabase.from("lista_itens").insert(plano.inserir.map((n) => ({
    lista_id: lista!.id, chave: n.chave, nome: n.nome, alimento_id: n.alimentoId ?? null, categoria: n.categoria, unidade: n.unidade,
    qtd_cardapio: n.qtd + n.descontado, qtd_estoque: n.descontado,
  })));
  redirect(`/compras/${lista.id}`);
}
