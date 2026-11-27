"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { alergenicosSugeridos } from "@/lib/editores";
import { clienteServidor } from "@/lib/supabase/servidor";
import { lerNumero } from "@/lib/unidades";
import { devolverParaRevisao } from "../dados";
import { carregarItens } from "./dados";

const UUID = /^[0-9a-f-]{36}$/i;
const voltar = (id: string, chave: "msg" | "erro", texto: string): never => {
  revalidatePath("/admin", "layout");
  return redirect(`/admin/receitas/${id}?${chave}=${encodeURIComponent(texto.slice(0, 300))}#ingredientes`);
};

async function ctx(id: string) {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  if (!UUID.test(id)) redirect("/admin/receitas");
  return supabase; // a RLS (papel `conteudo`) é a guarda de verdade
}

function lerItem(fd: FormData): { gramas: number; medida: string | null } | string {
  let gramas: number | null;
  try { gramas = lerNumero(String(fd.get("gramas") ?? "")); } catch (e) { return `Gramas: ${(e as Error).message}`; }
  if (gramas === null || gramas <= 0) return "Informe as gramas (maior que zero).";
  const medida = String(fd.get("medida_caseira") ?? "").trim();
  if (medida.length > 100) return "Medida caseira: até 100 caracteres.";
  return { gramas, medida: medida || null };
}

export async function adicionarItem(receitaId: string, fd: FormData): Promise<void> {
  const supabase = await ctx(receitaId);
  const alimentoId = String(fd.get("alimento_id") ?? "");
  const v = lerItem(fd);
  if (!UUID.test(alimentoId)) return voltar(receitaId, "erro", "Alimento inválido.");
  if (typeof v === "string") return voltar(receitaId, "erro", v);
  const ult = await supabase.from("receita_itens").select("ordem").eq("receita_id", receitaId).order("ordem", { ascending: false }).limit(1);
  const ordem = ((ult.data?.[0]?.ordem as number | undefined) ?? 0) + 1;
  const { error } = await supabase.from("receita_itens").insert({ receita_id: receitaId, alimento_id: alimentoId, gramas: v.gramas, medida_caseira: v.medida, ordem });
  if (error) return voltar(receitaId, "erro", `Não foi possível adicionar: ${error.message}`);
  await devolverParaRevisao(supabase, "receitas", receitaId);
  return voltar(receitaId, "msg", "Ingrediente adicionado.");
}

export async function atualizarItem(receitaId: string, itemId: string, fd: FormData): Promise<void> {
  const supabase = await ctx(receitaId);
  const v = lerItem(fd);
  if (!UUID.test(itemId)) return voltar(receitaId, "erro", "Item inválido.");
  if (typeof v === "string") return voltar(receitaId, "erro", v);
  const { data, error } = await supabase.from("receita_itens").update({ gramas: v.gramas, medida_caseira: v.medida }).eq("id", itemId).eq("receita_id", receitaId).select("id");
  if (error) return voltar(receitaId, "erro", `Não foi possível salvar: ${error.message}`);
  if (!data?.length) return voltar(receitaId, "erro", "Ingrediente não encontrado.");
  await devolverParaRevisao(supabase, "receitas", receitaId);
  return voltar(receitaId, "msg", "Ingrediente atualizado.");
}

export async function removerItem(receitaId: string, itemId: string): Promise<void> {
  const supabase = await ctx(receitaId);
  if (!UUID.test(itemId)) return voltar(receitaId, "erro", "Item inválido.");
  const { error } = await supabase.from("receita_itens").delete().eq("id", itemId).eq("receita_id", receitaId);
  if (error) return voltar(receitaId, "erro", `Não foi possível remover: ${error.message}`);
  await devolverParaRevisao(supabase, "receitas", receitaId);
  return voltar(receitaId, "msg", "Ingrediente removido.");
}

// Recalcula no servidor (não confia em valor vindo da tela) e grava na receita.
export async function aplicarAlergenicos(receitaId: string): Promise<void> {
  const supabase = await ctx(receitaId);
  const { erro, itens } = await carregarItens(supabase, receitaId);
  if (erro) return voltar(receitaId, "erro", `Não foi possível ler os ingredientes: ${erro}`);
  const s = alergenicosSugeridos(itens);
  const { error } = await supabase.from("receitas").update({ alergenicos: s.lista }).eq("id", receitaId);
  if (error) return voltar(receitaId, "erro", `Não foi possível salvar: ${error.message}`);
  return voltar(receitaId, "msg", s.faltam.length
    ? `Sugestão aplicada, mas sem informação de alergênicos em: ${s.faltam.join(", ")}. Confira antes de publicar.`
    : "Sugestão de alergênicos aplicada.");
}
