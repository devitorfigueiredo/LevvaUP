"use server";
import { revalidatePath } from "next/cache";
import { CATEGORIAS_COMPRA, chaveProduto, paraBase, type Base } from "@/lib/compras";
import { contexto } from "@/lib/contexto";

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const data = (v: FormDataEntryValue | null) => (DATA.test(String(v)) ? String(v) : null);
const num = (v: FormDataEntryValue | null) => { const s = String(v ?? "").trim(); if (!s) return null; const n = Number(s.replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : NaN; };
const LOCAIS = ["geladeira", "freezer", "despensa"];
const fim = () => revalidatePath("/", "layout");

export async function cadastrar(form: FormData) {
  const ctx = await contexto();
  const nome = String(form.get("nome") ?? "").trim().slice(0, 120);
  const qtd = num(form.get("qtd"));
  if (!nome || qtd === null || Number.isNaN(qtd)) return;
  let base: { qtd: number; unidade: Base };
  try { base = paraBase(qtd, String(form.get("unidade") ?? "un")); } catch { return; }
  const unidadeEntrada = String(form.get("unidade") ?? "un");
  const minimo = num(form.get("minimo"));
  const preco = num(form.get("preco"));
  const cat = String(form.get("categoria"));
  await ctx.supabase.from("estoque_itens").insert({
    ...ctx.donoCasa, chave: chaveProduto(nome), nome, quantidade: base.qtd, unidade: base.unidade,
    categoria: cat in CATEGORIAS_COMPRA ? cat : "outros",
    local: LOCAIS.includes(String(form.get("local"))) ? String(form.get("local")) : "despensa",
    comprado_em: data(form.get("comprado_em")), aberto_em: data(form.get("aberto_em")), validade: data(form.get("validade")),
    preco_pago: Number.isNaN(preco) ? null : preco, mercado_id: String(form.get("mercado") || "") || null,
    lote: String(form.get("lote") ?? "").trim().slice(0, 40) || null,
    estoque_minimo: minimo === null || Number.isNaN(minimo) ? null : paraBase(minimo, unidadeEntrada).qtd,
  });
  fim();
}

// Entrada, saída (consumo/descarte) ou ajuste manual: sempre pela função do banco, que guarda o histórico.
export async function movimentar(form: FormData) {
  const ctx = await contexto();
  const tipo = String(form.get("tipo"));
  const qtd = num(form.get("qtd"));
  if (!["entrada", "saida", "ajuste"].includes(tipo) || qtd === null || Number.isNaN(qtd)) return;
  let base;
  try { base = paraBase(qtd, String(form.get("unidade") ?? "un")); } catch { return; }
  await ctx.supabase.rpc("movimentar_estoque", { p_item: String(form.get("id")), p_tipo: tipo, p_qtd: base.qtd, p_motivo: String(form.get("motivo") ?? "").slice(0, 120) });
  fim();
}

export async function editar(form: FormData) {
  const ctx = await contexto();
  const id = String(form.get("id"));
  if (form.get("acao") === "remover") {
    await ctx.supabase.from("estoque_itens").delete().eq("id", id);
  } else {
    const minimo = num(form.get("minimo"));
    await ctx.supabase.from("estoque_itens").update({
      local: LOCAIS.includes(String(form.get("local"))) ? String(form.get("local")) : "despensa",
      aberto_em: data(form.get("aberto_em")), validade: data(form.get("validade")),
      estoque_minimo: minimo === null || Number.isNaN(minimo) ? null : minimo,
    }).eq("id", id);
  }
  fim();
}
