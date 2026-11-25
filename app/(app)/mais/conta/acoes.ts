"use server";
import { redirect } from "next/navigation";
import type { Estado } from "@/lib/cadastro";
import { confirmacaoValida } from "@/lib/conta";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

const FALHA = "Não foi possível excluir a conta. Nada foi apagado por completo; tente novamente.";

export async function excluirConta(_: Estado, form: FormData): Promise<Estado> {
  if (!confirmacaoValida(String(form.get("confirmacao") ?? ""))) {
    return { erros: { confirmacao: "Digite EXCLUIR para confirmar" } };
  }
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  const admin = clienteAdmin();
  const bucket = admin.storage.from("avatars");
  const { data: itens, error: eLista } = await bucket.list(user.id);
  if (eLista) return { erros: { geral: FALHA } };
  if (itens.length) {
    const { error: eRemove } = await bucket.remove(itens.map((i) => `${user.id}/${i.name}`));
    if (eRemove) return { erros: { geral: FALHA } };
  }
  await admin.from("audit_events").insert({ user_id: user.id, tipo: "exclusao" });
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { erros: { geral: FALHA } };

  try { await supabase.auth.signOut(); } catch {}
  redirect("/?conta=excluida");
}
