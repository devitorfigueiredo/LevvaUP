"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { contexto } from "@/lib/contexto";
import { isoData } from "@/lib/compras";
import { hojeEmSaoPaulo } from "@/lib/idade";
import { ATIVIDADES_MET, DIVISOES, exerciciosPermitidos, prescricaoInicial, type Divisao } from "@/lib/treino";
import { carregarExercicios, equipamentosDaAvaliacao } from "@/lib/treinoDados";

const n = (v: FormDataEntryValue | null) => { const s = String(v ?? "").trim(); if (!s) return null; const x = Number(s.replace(",", ".")); return Number.isFinite(x) ? x : NaN; };
const inteiro = (v: FormDataEntryValue | null, min: number, max: number) => { const x = n(v); return x !== null && !Number.isNaN(x) && x >= min && x <= max ? Math.round(x) : null; };
const fim = () => revalidatePath("/", "layout");

// Monta um treino com a biblioteca, respeitando avaliação (intensidade, dor, equipamentos) e divisão.
export async function criarTreino(form: FormData) {
  const ctx = await contexto();
  const divisao = (String(form.get("divisao")) in DIVISOES ? String(form.get("divisao")) : "full") as Divisao;
  const local = ["casa", "academia", "ar_livre"].includes(String(form.get("local"))) ? String(form.get("local")) : "casa";
  const r = ctx.resultado;
  if (r.bloqueios.includes("exercicio")) return;
  const equipamentos = local === "academia" ? ["Halteres", "Barra", "Máquina", "Polia/cabo", "Kettlebell", "Colchonete", "Bola suíça", "Elástico", "Caneleiras", "Degrau", "Bastão", "Cadeira", "Parede"]
    : equipamentosDaAvaliacao(ctx.avaliacao?.respostas.equipamentos);
  const escolhidos = exerciciosPermitidos(await carregarExercicios(ctx.supabase), { divisao, equipamentos, regioesComDor: r.regioesComDor, intensidade: r.intensidadeMax }).slice(0, 8);
  const nome = String(form.get("nome") ?? "").trim().slice(0, 80) || `Treino ${DIVISOES[divisao].rotulo.split(" ·")[0]}`;
  const { data: t } = await ctx.supabase.from("treinos").insert({ ...ctx.donoPerfil, nome, local, divisao }).select("id").single();
  if (!t) return;
  const p = prescricaoInicial(r.intensidadeMax);
  if (escolhidos.length) await ctx.supabase.from("treino_exercicios").insert(escolhidos.map((e, ordem) => ({ treino_id: t.id, exercicio_id: e.id, ordem, ...p })));
  redirect(`/movimento/treino/${t.id}`);
}

export async function editarExercicio(form: FormData) {
  const ctx = await contexto();
  const id = String(form.get("id"));
  const acao = String(form.get("acao"));
  if (acao === "remover") await ctx.supabase.from("treino_exercicios").delete().eq("id", id);
  else if (acao === "substituir" && form.get("exercicio")) await ctx.supabase.from("treino_exercicios").update({ exercicio_id: String(form.get("exercicio")) }).eq("id", id);
  else if (acao === "salvar") {
    const carga = n(form.get("carga"));
    await ctx.supabase.from("treino_exercicios").update({
      series: inteiro(form.get("series"), 1, 10) ?? 3, repeticoes: inteiro(form.get("repeticoes"), 1, 100) ?? 10,
      intervalo_s: inteiro(form.get("intervalo"), 0, 600) ?? 60, carga_kg: carga === null || Number.isNaN(carga) || carga < 0 ? null : carga,
    }).eq("id", id);
  }
  fim();
}

export async function adicionarExercicio(form: FormData) {
  const ctx = await contexto();
  const treino = String(form.get("treino"));
  const exercicio = String(form.get("exercicio") || "");
  if (!exercicio) return;
  const p = prescricaoInicial(ctx.resultado.intensidadeMax);
  await ctx.supabase.from("treino_exercicios").insert({ treino_id: treino, exercicio_id: exercicio, ordem: 99, ...p });
  fim();
}

export async function apagarTreino(form: FormData) {
  const ctx = await contexto();
  await ctx.supabase.from("treinos").delete().eq("id", String(form.get("treino")));
  redirect("/movimento");
}

// Registro de sessão: séries feitas (repetições e carga), esforço e desconforto.
export async function registrarSessao(form: FormData) {
  const ctx = await contexto();
  const treino = String(form.get("treino"));
  const { data: s } = await ctx.supabase.from("sessoes_treino").insert({
    ...ctx.donoPerfil, treino_id: treino, data: isoData(hojeEmSaoPaulo()),
    duracao_min: inteiro(form.get("duracao"), 1, 600), esforco: inteiro(form.get("esforco"), 1, 10),
    desconforto: inteiro(form.get("desconforto"), 0, 10), desconforto_local: String(form.get("desconforto_local") ?? "").trim().slice(0, 80) || null,
    observacao: String(form.get("observacao") ?? "").trim().slice(0, 300) || null,
  }).select("id").single();
  if (!s) return;
  const series: { sessao_id: string; exercicio_id: string; serie: number; repeticoes: number; carga_kg: number | null }[] = [];
  for (const [k, v] of form.entries()) {
    const m = /^r:([0-9a-f-]{36}):(\d{1,2})$/.exec(k);
    if (!m) continue;
    const reps = inteiro(v, 0, 200);
    if (reps === null) continue;
    const carga = n(form.get(`c:${m[1]}:${m[2]}`));
    series.push({ sessao_id: s.id, exercicio_id: m[1], serie: Number(m[2]), repeticoes: reps, carga_kg: carga === null || Number.isNaN(carga) || carga < 0 ? null : carga });
  }
  if (series.length) await ctx.supabase.from("sessao_series").insert(series);
  fim();
  redirect(`/movimento/treino/${treino}?registrado=1`);
}

export async function registrarAtividade(form: FormData) {
  const ctx = await contexto();
  const tipo = String(form.get("tipo"));
  const duracao = inteiro(form.get("duracao"), 1, 1440);
  const data = /^\d{4}-\d{2}-\d{2}$/.test(String(form.get("data"))) ? String(form.get("data")) : isoData(hojeEmSaoPaulo());
  if (!(tipo in ATIVIDADES_MET) || !duracao) return;
  const dist = n(form.get("distancia"));
  await ctx.supabase.from("atividades").insert({
    ...ctx.donoPerfil, tipo, data, duracao_min: duracao,
    horario: /^\d{2}:\d{2}$/.test(String(form.get("horario"))) ? String(form.get("horario")) : null,
    distancia_km: dist && dist > 0 && dist <= 500 ? dist : null, intensidade: inteiro(form.get("intensidade"), 1, 10),
    observacao: String(form.get("observacao") ?? "").trim().slice(0, 300) || null,
  });
  fim();
}

export async function apagarAtividade(form: FormData) {
  const ctx = await contexto();
  await ctx.supabase.from("atividades").delete().eq("id", String(form.get("id")));
  fim();
}
