import { NextResponse } from "next/server";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function GET() {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ erro: "Não autenticado" }, { status: 401, headers: { "Cache-Control": "no-store" } });

  const { data: perfil, error: ePerfil } = await supabase.from("profiles").select("id, nome, foto_path, nascimento, altura_cm, peso_kg, objetivo, termos_versao, aceite_termos_em, criado_em, atualizado_em").eq("id", user.id).maybeSingle();
  if (ePerfil) return NextResponse.json({ erro: "Não foi possível exportar agora." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  const admin = clienteAdmin();
  const { data: eventos } = await admin.from("audit_events").select("tipo, criado_em")
    .eq("user_id", user.id).order("criado_em", { ascending: true });
  await admin.from("audit_events").insert({ user_id: user.id, tipo: "exportacao" });

  const corpo = {
    exportado_em: new Date().toISOString(),
    conta: { email: user.email ?? null, criado_em: user.created_at, provedores: user.app_metadata?.providers ?? [], metadados: user.user_metadata },
    perfil,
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
