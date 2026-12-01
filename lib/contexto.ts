import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { avaliar, faixaDaIdade, type Respostas, type Resultado } from "@/lib/avaliacao";
import { hojeEmSaoPaulo, idadeEm } from "@/lib/idade";
import { COOKIE_PERFIL, resolverPerfil, type PerfilSelecionado } from "@/lib/perfilSelecionado";
import { clienteServidor } from "@/lib/supabase/servidor";

// Contexto comum das telas da E3: usuário, perfil escolhido (eu/dependente), casa (família ou conta) e avaliação.
export async function contexto() {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const [{ data: p }, { data: deps }, { data: membro }, jar] = await Promise.all([
    supabase.from("profiles").select("nome, nascimento, altura_cm, peso_kg").eq("id", user.id).maybeSingle(),
    supabase.from("dependentes").select("id, nome, nascimento").order("nome"),
    supabase.from("membros").select("familia_id").eq("user_id", user.id).maybeSingle(),
    cookies(),
  ]);
  const dependentes = (deps ?? []) as { id: string; nome: string; nascimento: string }[];
  const perfil: PerfilSelecionado = resolverPerfil(jar.get(COOKIE_PERFIL)?.value, dependentes);
  const nascimento = perfil.tipo === "eu" ? p?.nascimento : dependentes.find((d) => d.id === perfil.id)?.nascimento;
  const idade = nascimento ? idadeEm(nascimento, hojeEmSaoPaulo()) : 30;
  // Colunas de dono para tabelas de perfil e de casa (o banco confere de novo pela RLS).
  const donoPerfil = perfil.tipo === "eu" ? { user_id: user.id, dependente_id: null } : { user_id: null, dependente_id: perfil.id };
  const familiaId = (membro?.familia_id as string | undefined) ?? null;
  const donoCasa = familiaId ? { familia_id: familiaId, user_id: null } : { familia_id: null, user_id: user.id };
  const filtroPerfil = perfil.tipo === "eu" ? (["user_id", user.id] as const) : (["dependente_id", perfil.id] as const);
  const filtroCasa = familiaId ? (["familia_id", familiaId] as const) : (["user_id", user.id] as const);

  const { data: av } = await supabase.from("avaliacoes").select("respostas, criado_em").eq(filtroPerfil[0], filtroPerfil[1])
    .order("criado_em", { ascending: false }).limit(1).maybeSingle();
  const respostas = (av?.respostas ?? {}) as Respostas;
  const resultado: Resultado = avaliar(respostas, idade);
  const nomePerfil = perfil.tipo === "eu" ? (p?.nome ?? "") : perfil.nome;
  return {
    supabase, user, perfil, nomePerfil, dependentes, idade, faixa: faixaDaIdade(idade), perfilProprio: p,
    donoPerfil, donoCasa, filtroPerfil, filtroCasa, familiaId,
    avaliacao: av ? { respostas, em: av.criado_em as string } : null, resultado,
  };
}
export type Contexto = Awaited<ReturnType<typeof contexto>>;
