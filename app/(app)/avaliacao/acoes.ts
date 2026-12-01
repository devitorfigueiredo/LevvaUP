"use server";
import { revalidatePath } from "next/cache";
import { perguntasPara, validarRespostas } from "@/lib/avaliacao";
import { contexto } from "@/lib/contexto";

export type EstadoAvaliacao = { ok?: boolean; erros?: string[] };

export async function salvarAvaliacao(_: EstadoAvaliacao, form: FormData): Promise<EstadoAvaliacao> {
  const ctx = await contexto();
  const bruto: Record<string, unknown> = {};
  for (const p of perguntasPara(ctx.faixa)) bruto[p.id] = p.tipo === "multipla" ? form.getAll(p.id) : form.get(p.id);
  const v = validarRespostas(bruto, ctx.faixa);
  if (!v.ok) return { erros: v.erros };
  const { error } = await ctx.supabase.from("avaliacoes").insert({ ...ctx.donoPerfil, respostas: v.valor, criado_por: ctx.user.id });
  if (error) return { erros: ["Não foi possível salvar. Tente novamente."] };
  revalidatePath("/", "layout");
  return { ok: true };
}
