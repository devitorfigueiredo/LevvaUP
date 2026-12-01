"use server";
import { revalidatePath } from "next/cache";
import { CATEGORIAS_COMPRA, chaveProduto, inicioDaSemana, inicioDoMes, isoData, paraBase } from "@/lib/compras";
import { contexto } from "@/lib/contexto";
import { hojeEmSaoPaulo } from "@/lib/idade";

const num = (v: FormDataEntryValue | null) => { const n = Number(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : NaN; };
const fim = () => revalidatePath("/", "layout");

export async function salvarMercado(form: FormData) {
  const ctx = await contexto();
  const nome = String(form.get("nome") ?? "").trim().slice(0, 80);
  const tipo = ["mercado", "feira", "atacado", "fornecedor", "online", "outro"].includes(String(form.get("tipo"))) ? String(form.get("tipo")) : "mercado";
  if (nome) await ctx.supabase.from("mercados").insert({ ...ctx.donoCasa, nome, tipo, bairro: String(form.get("bairro") ?? "").trim().slice(0, 80) || null });
  fim();
}

export async function registrarPreco(form: FormData) {
  const ctx = await contexto();
  const nome = String(form.get("nome") ?? "").trim().slice(0, 120);
  const preco = num(form.get("preco"));
  const qtd = num(form.get("qtd"));
  const data = /^\d{4}-\d{2}-\d{2}$/.test(String(form.get("data"))) ? String(form.get("data")) : isoData(hojeEmSaoPaulo());
  if (!nome || !(preco >= 0) || !(qtd > 0)) return;
  let base;
  try { base = paraBase(qtd, String(form.get("unidade") ?? "un")); } catch { return; }
  const cat = String(form.get("categoria"));
  await ctx.supabase.from("precos").insert({
    ...ctx.donoCasa, chave: chaveProduto(nome), nome, preco, quantidade: base.qtd, unidade: base.unidade, data,
    categoria: cat in CATEGORIAS_COMPRA ? cat : "outros", mercado_id: String(form.get("mercado") || "") || null, criado_por: ctx.user.id,
  });
  fim();
}

export async function salvarOrcamento(form: FormData) {
  const ctx = await contexto();
  const tipo = form.get("tipo") === "mensal" ? "mensal" : "semanal";
  const valor = num(form.get("valor"));
  if (!(valor >= 0)) return;
  const hoje = hojeEmSaoPaulo();
  const inicio = isoData(tipo === "mensal" ? inicioDoMes(hoje) : inicioDaSemana(hoje));
  const col = ctx.familiaId ? "familia_id" : "user_id";
  const { data: existe } = await ctx.supabase.from("orcamentos").select("id").eq(col, ctx.filtroCasa[1]).eq("tipo", tipo).eq("inicio", inicio).maybeSingle();
  if (existe) await ctx.supabase.from("orcamentos").update({ valor }).eq("id", existe.id);
  else await ctx.supabase.from("orcamentos").insert({ ...ctx.donoCasa, tipo, inicio, valor });
  fim();
}

export async function removerPreco(form: FormData) {
  const ctx = await contexto();
  await ctx.supabase.from("precos").delete().eq("id", String(form.get("id"))).eq("origem", "manual");
  fim();
}
