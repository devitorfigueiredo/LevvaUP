"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { type Respostas } from "@/lib/avaliacao";
import { datasDoPeriodo, gerarCardapio, MOMENTOS, type Momento } from "@/lib/cardapio";
import { carregarCandidatas, preferenciasDe } from "@/lib/cardapioDados";
import { contexto } from "@/lib/contexto";
import { hojeEmSaoPaulo } from "@/lib/idade";

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const momentoValido = (m: unknown): m is Momento => typeof m === "string" && m in MOMENTOS;
const fim = () => revalidatePath("/", "layout");

// Preferências de todos os perfis que eu acesso (eu + dependentes) quando a refeição é da família;
// avaliações de outros adultos não são lidas (privacidade) — eles ajustam/trocam a refeição se precisar.
async function preferencias(ctx: Awaited<ReturnType<typeof contexto>>, familia: boolean) {
  if (!familia) return preferenciasDe([ctx.avaliacao?.respostas ?? {}]);
  const { data } = await ctx.supabase.from("avaliacoes").select("user_id, dependente_id, respostas, criado_em").order("criado_em", { ascending: false });
  const ultimas = new Map<string, Respostas>();
  for (const a of data ?? []) {
    const k = a.user_id ?? a.dependente_id;
    if (!ultimas.has(k)) ultimas.set(k, a.respostas as Respostas);
  }
  return preferenciasDe([...ultimas.values()]);
}

export async function gerar(form: FormData) {
  const ctx = await contexto();
  const periodo = String(form.get("periodo"));
  const tipo = periodo === "dia" || periodo === "mes" ? periodo : "semana";
  const momentos = form.getAll("momentos").filter(momentoValido);
  const familia = form.get("familia") === "on" && ctx.perfil.tipo === "eu" && !!ctx.familiaId;
  const inicio = DATA.test(String(form.get("inicio"))) ? new Date(String(form.get("inicio")) + "T12:00:00") : hojeEmSaoPaulo();
  const datas = datasDoPeriodo(inicio, tipo);
  const dono = familia ? { familia_id: ctx.familiaId, user_id: null, dependente_id: null } : { ...ctx.donoPerfil, familia_id: null };
  const { refeicoes, semOpcao } = gerarCardapio(await carregarCandidatas(ctx.supabase), await preferencias(ctx, familia), datas, momentos);
  // Regerar substitui só o que foi gerado e ainda não foi feito; refeições manuais ficam.
  let del = ctx.supabase.from("refeicoes").delete().eq("origem", "gerado").is("feita_em", null)
    .gte("data", datas[0]).lte("data", datas[datas.length - 1]).in("momento", momentos);
  del = familia ? del.eq("familia_id", ctx.familiaId!) : del.eq(ctx.filtroPerfil[0], ctx.filtroPerfil[1]);
  await del;
  if (refeicoes.length) {
    await ctx.supabase.from("refeicoes").insert(refeicoes.map((r) => ({
      ...dono, data: r.data, momento: r.momento, horario: MOMENTOS[r.momento].horario, receita_id: r.receitaId,
      porcoes: r.porcoes, origem: "gerado", criado_por: ctx.user.id,
    })));
  }
  fim();
  redirect(`/alimentacao?inicio=${datas[0]}${semOpcao.length ? `&sem=${semOpcao.join(",")}` : ""}`);
}

export async function adicionar(form: FormData) {
  const ctx = await contexto();
  const data = String(form.get("data"));
  const momento = form.get("momento");
  const receita = String(form.get("receita") || "") || null;
  const descricao = String(form.get("descricao") ?? "").trim().slice(0, 200) || null;
  if (!DATA.test(data) || !momentoValido(momento) || (!receita && !descricao)) return;
  const familia = form.get("familia") === "on" && ctx.perfil.tipo === "eu" && !!ctx.familiaId;
  const horario = /^\d{2}:\d{2}$/.test(String(form.get("horario"))) ? String(form.get("horario")) : MOMENTOS[momento].horario;
  await ctx.supabase.from("refeicoes").insert({
    ...(familia ? { familia_id: ctx.familiaId } : ctx.donoPerfil),
    data, momento, horario, receita_id: receita, descricao, porcoes: receita ? 1 : null, origem: "manual", criado_por: ctx.user.id,
  });
  fim();
}

// Atualizações simples (a RLS garante que só mexo no que é meu/da minha família).
export async function atualizar(form: FormData) {
  const ctx = await contexto();
  const id = String(form.get("id"));
  const acao = String(form.get("acao"));
  const q = ctx.supabase.from("refeicoes");
  if (acao === "feita") await q.update({ feita_em: new Date().toISOString() }).eq("id", id);
  else if (acao === "desfazer") await q.update({ feita_em: null }).eq("id", id);
  else if (acao === "remover") await q.delete().eq("id", id);
  else if (acao === "trocar" && form.get("receita")) await q.update({ receita_id: String(form.get("receita")) }).eq("id", id);
  else if (acao === "porcoes") {
    const p = Number(String(form.get("porcoes")).replace(",", "."));
    if (p > 0 && p <= 50) await q.update({ porcoes: p }).eq("id", id);
  } else if (acao === "horario" && /^\d{2}:\d{2}$/.test(String(form.get("horario")))) await q.update({ horario: String(form.get("horario")) }).eq("id", id);
  fim();
}
