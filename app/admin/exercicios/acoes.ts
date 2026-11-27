"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { diffLigacoes } from "@/lib/editores";
import { clienteServidor } from "@/lib/supabase/servidor";
import { devolverParaRevisao } from "../dados";

const UUID = /^[0-9a-f-]{36}$/i;
type Cliente = Awaited<ReturnType<typeof clienteServidor>>;
const voltar = (id: string, chave: "msg" | "erro", texto: string): never => {
  revalidatePath("/admin", "layout");
  return redirect(`/admin/exercicios/${id}?${chave}=${encodeURIComponent(texto.slice(0, 300))}#ligacoes`);
};

// Sincroniza uma tabela de ligação: insere o que falta primeiro, depois remove o que sobrou (nada se perde se a inserção falhar).
async function sincronizar(
  supabase: Cliente, tabela: string, coluna: string, id: string, desejado: string[], extra: (v: string) => Record<string, unknown> = () => ({}),
): Promise<string | null> {
  const atual = await supabase.from(tabela).select(coluna).eq("exercicio_id", id);
  if (atual.error) return atual.error.message;
  const ids = (atual.data as unknown as Record<string, string>[]).map((r) => r[coluna]);
  const { adicionar, remover } = diffLigacoes(ids, desejado);
  if (adicionar.length) {
    const r = await supabase.from(tabela).insert(adicionar.map((v) => ({ exercicio_id: id, [coluna]: v, ...extra(v) })));
    if (r.error) return r.error.message;
  }
  if (remover.length) {
    const r = await supabase.from(tabela).delete().eq("exercicio_id", id).in(coluna, remover);
    if (r.error) return r.error.message;
  }
  return null;
}

export async function salvarLigacoes(id: string, fd: FormData): Promise<void> {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  if (!UUID.test(id)) redirect("/admin/exercicios");
  const ids = (k: string) => [...new Set(fd.getAll(k).map(String))];
  const principal = String(fd.get("grupo_principal") ?? "");
  const secundarios = ids("grupo").filter((g) => g !== principal);
  const grupos = principal ? [principal, ...secundarios] : secundarios;
  const equipamentos = ids("equipamento");
  const alternativas = ids("alternativa").filter((a) => a !== id);
  if ([...grupos, ...equipamentos, ...alternativas].some((x) => !UUID.test(x))) return voltar(id, "erro", "Seleção inválida.");

  // Zera a marca de principal antes: o grupo principal pode mudar sem sair da lista.
  const marca = await supabase.from("exercicio_grupos").update({ principal: false }).eq("exercicio_id", id).eq("principal", true);
  if (marca.error) return voltar(id, "erro", `Não foi possível salvar: ${marca.error.message}`);
  const falhas = [
    await sincronizar(supabase, "exercicio_grupos", "grupo_id", id, grupos, (g) => ({ principal: g === principal })),
    await sincronizar(supabase, "exercicio_equipamentos", "equipamento_id", id, equipamentos),
    await sincronizar(supabase, "exercicio_alternativas", "alternativa_id", id, alternativas),
  ].filter(Boolean);
  if (falhas.length) return voltar(id, "erro", `Não foi possível salvar tudo: ${falhas[0]}`);
  if (principal) {
    const p = await supabase.from("exercicio_grupos").update({ principal: true }).eq("exercicio_id", id).eq("grupo_id", principal);
    if (p.error) return voltar(id, "erro", `Não foi possível marcar o principal: ${p.error.message}`);
  }
  await devolverParaRevisao(supabase, "exercicios", id);
  return voltar(id, "msg", "Ligações salvas.");
}
