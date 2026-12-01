import { NextResponse } from "next/server";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function GET() {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ erro: "Não autenticado" }, { status: 401, headers: { "Cache-Control": "no-store" } });

  const { data: perfil, error: ePerfil } = await supabase.from("profiles").select("id, nome, foto_path, nascimento, altura_cm, peso_kg, objetivo, termos_versao, aceite_termos_em, criado_em, atualizado_em").eq("id", user.id).maybeSingle();
  if (ePerfil) return NextResponse.json({ erro: "Não foi possível exportar agora." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  const erroExport = () => NextResponse.json({ erro: "Não foi possível exportar agora." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  // Família e dependentes sob minha responsabilidade: leitura com a sessão do usuário (RLS).
  const { data: membro, error: eMembro } = await supabase.from("membros").select("familia_id, papel, compartilha_perfil").eq("user_id", user.id).maybeSingle();
  if (eMembro) return erroExport();
  let familia: { nome: string; papel: string; compartilha_perfil: boolean } | null = null;
  if (membro) {
    const { data: f, error: eFam } = await supabase.from("familias").select("nome").eq("id", membro.familia_id).maybeSingle();
    if (eFam || !f) return erroExport();
    familia = { nome: f.nome, papel: membro.papel, compartilha_perfil: membro.compartilha_perfil };
  }
  const { data: dependentes, error: eDep } = await supabase.from("dependentes").select("nome, nascimento").order("nome");
  if (eDep) return erroExport();
  // E3: dados pessoais meus e dos dependentes sob minha responsabilidade (RLS decide o que volta).
  const pessoais: Record<string, unknown[]> = {};
  for (const t of ["avaliacoes", "refeicoes", "treinos", "sessoes_treino", "atividades"]) {
    const { data, error } = await supabase.from(t).select("*");
    if (error) return erroExport();
    pessoais[t] = data ?? [];
  }
  const admin = clienteAdmin();
  const { data: eventos } = await admin.from("audit_events").select("tipo, criado_em")
    .eq("user_id", user.id).order("criado_em", { ascending: true });
  await admin.from("audit_events").insert({ user_id: user.id, tipo: "exportacao" });

  const corpo = {
    exportado_em: new Date().toISOString(),
    conta: { email: user.email ?? null, criado_em: user.created_at, provedores: user.app_metadata?.providers ?? [], metadados: user.user_metadata },
    perfil,
    familia,
    dependentes: dependentes ?? [],
    ...pessoais,
    eventos: eventos ?? [],
  };
  return new NextResponse(JSON.stringify(corpo, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="meus-dados-vida-em-familia.json"',
      "Cache-Control": "no-store",
    },
  });
}
