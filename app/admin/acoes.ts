"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { bloqueioStatus } from "@/lib/editores";
import { importarCsv, importarJson, podeMudarStatus, STATUS, type Importacao, type Status } from "@/lib/conteudo";
import {
  CATEGORIAS_MIDIA, MAX_IMPORTACAO, lerForm, linhasValidas, paraBanco, porSlug, type ConfigPainel,
} from "@/lib/painel";
import { clienteServidor } from "@/lib/supabase/servidor";
import { mapasRef } from "./dados";

export type EstadoForm = { erro?: string; erros?: Record<string, string>; ok?: string };
export type RelatorioImportacao = { erro?: string; inseridos?: number; recusados?: { linha: string; erros: string[] }[] };

async function contexto(slug: string): Promise<{ cfg: ConfigPainel; supabase: Awaited<ReturnType<typeof clienteServidor>> } | null> {
  const cfg = porSlug(slug);
  if (!cfg) return null;
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  return { cfg, supabase }; // a RLS (papel `conteudo`) é a guarda de verdade
}

const voltar = (slug: string, id: string, chave: "msg" | "erro", texto: string): never =>
  redirect(`/admin/${slug}/${id}?${chave}=${encodeURIComponent(texto.slice(0, 300))}`);

export async function salvar(slug: string, id: string | null, _: EstadoForm, fd: FormData): Promise<EstadoForm> {
  const c = await contexto(slug);
  if (!c || !c.cfg.editar) return { erro: "Entidade não encontrada." };
  const { cfg, supabase } = c;
  const { valor, erros } = lerForm(cfg.campos, fd);
  if (Object.keys(erros).length) return { erros, erro: "Corrija os campos destacados." };
  if (id === null) {
    const { data, error } = await supabase.from(cfg.tabela).insert(valor).select("id").single();
    if (error || !data) return { erro: `Não foi possível criar: ${error?.message ?? "sem resposta"}` };
    revalidatePath("/admin", "layout");
    return voltar(slug, data.id, "msg", "Criado como rascunho.");
  }
  let antes: string | null = null;
  if (cfg.status) {
    const r = await supabase.from(cfg.tabela).select("status").eq("id", id).single();
    if (r.error) return { erro: `Não foi possível ler o item: ${r.error.message}` };
    antes = r.data.status;
  }
  const { data, error } = await supabase.from(cfg.tabela).update(valor).eq("id", id).select(cfg.status ? "status" : "id").single();
  if (error || !data) return { erro: `Não foi possível salvar: ${error?.message ?? "item não encontrado"}` };
  revalidatePath("/admin", "layout");
  const depois = (data as unknown as { status?: string }).status;
  if (antes === "publicado" && depois === "revisao") {
    return { ok: "Salvo. Este item estava publicado e voltou para revisão: precisa ser publicado de novo." };
  }
  return { ok: "Salvo." };
}

export async function mudarStatus(slug: string, id: string, para: string): Promise<void> {
  const c = await contexto(slug);
  if (!c || !c.cfg.status || !(STATUS as readonly string[]).includes(para)) return voltar(slug, id, "erro", "Ação inválida.");
  const { cfg, supabase } = c;
  const r = await supabase.from(cfg.tabela).select("*").eq("id", id).single();
  if (r.error) return voltar(slug, id, "erro", `Não foi possível ler o item: ${r.error.message}`);
  const de = r.data.status as Status;
  if (!podeMudarStatus(de, para as Status)) return voltar(slug, id, "erro", "Essa mudança de status não é permitida.");
  const bloqueio = bloqueioStatus(cfg.tabela, de, para as Status, r.data as Record<string, never>);
  if (bloqueio) return voltar(slug, id, "erro", bloqueio);
  const u = await supabase.from(cfg.tabela).update({ status: para }).eq("id", id).eq("status", de).select("id");
  if (u.error) return voltar(slug, id, "erro", `Não foi possível mudar o status: ${u.error.message}`);
  if (!u.data?.length) return voltar(slug, id, "erro", "O status mudou enquanto você olhava. Recarregue a página.");
  revalidatePath("/admin", "layout");
  return voltar(slug, id, "msg", "Status atualizado.");
}

// Restaura só os campos editáveis do retrato; nunca id, status nem colunas de auditoria.
export async function restaurarVersao(slug: string, id: string, versao: number): Promise<void> {
  const c = await contexto(slug);
  if (!c || !c.cfg.editar) return voltar(slug, id, "erro", "Ação inválida.");
  const { cfg, supabase } = c;
  const v = await supabase.from("conteudo_versoes").select("dados").eq("id", versao).eq("tabela", cfg.tabela).eq("registro_id", id).single();
  if (v.error) return voltar(slug, id, "erro", `Versão não encontrada: ${v.error.message}`);
  const dados = v.data.dados as Record<string, unknown>;
  const payload = Object.fromEntries(cfg.campos.filter((f) => f.col in dados).map((f) => [f.col, dados[f.col]]));
  const u = await supabase.from(cfg.tabela).update(payload).eq("id", id).select("id");
  if (u.error) return voltar(slug, id, "erro", `Não foi possível restaurar: ${u.error.message}`);
  if (!u.data?.length) return voltar(slug, id, "erro", "Item não encontrado.");
  revalidatePath("/admin", "layout");
  return voltar(slug, id, "msg", cfg.status ? "Versão restaurada. Se o item estava publicado, voltou para revisão." : "Versão restaurada.");
}

export async function importar(slug: string, formato: "csv" | "json", texto: string): Promise<RelatorioImportacao> {
  const c = await contexto(slug);
  if (!c) return { erro: "Entidade não encontrada." };
  const { cfg, supabase } = c;
  if (texto.length > 8_000_000) return { erro: "Arquivo grande demais." };
  let imp: Importacao;
  try {
    imp = formato === "csv" ? importarCsv(cfg.entidade, texto) : importarJson(cfg.entidade, texto);
  } catch (e) {
    return { erro: `Arquivo inválido: ${(e as Error).message}` };
  }
  const total = imp.validos.length + imp.recusados.length;
  if (total > MAX_IMPORTACAO) return { erro: `O arquivo tem ${total} registros; o limite é ${MAX_IMPORTACAO} por importação.` };
  const mapas = await mapasRef(supabase, cfg.tipoCategoria);
  if ("erro" in mapas) return { erro: mapas.erro };

  const recusados = imp.recusados.map((r) => ({ linha: String(r.linha), erros: r.erros }));
  const numeros = linhasValidas(total, imp.recusados.map((r) => r.linha), formato === "csv" ? 2 : 1);
  const linhas: { n: string; linha: Record<string, unknown> }[] = [];
  imp.validos.forEach((v, i) => {
    const r = paraBanco(cfg, v, mapas.imp);
    const n = String(numeros[i] ?? `válido ${i + 1}`);
    if (r.ok) linhas.push({ n, linha: r.linha });
    else recusados.push({ linha: n, erros: [r.erro] });
  });

  let inseridos = 0;
  for (let i = 0; i < linhas.length; i += 200) {
    const lote = linhas.slice(i, i + 200);
    const { error } = await supabase.from(cfg.tabela).insert(lote.map((l) => l.linha));
    if (!error) { inseridos += lote.length; continue; }
    // Lote recusado inteiro pelo banco: tenta um a um para dizer qual linha falhou.
    for (const l of lote) {
      const r = await supabase.from(cfg.tabela).insert(l.linha);
      if (r.error) recusados.push({ linha: l.n, erros: [r.error.message] });
      else inseridos++;
    }
  }
  recusados.sort((a, b) => (Number(a.linha) || 1e9) - (Number(b.linha) || 1e9));
  revalidatePath("/admin", "layout");
  return { inseridos, recusados };
}

export async function criarCategoriasMidia(): Promise<void> {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const { error } = await supabase.from("categorias").upsert(
    CATEGORIAS_MIDIA.map(([slug, nome], i) => ({ tipo: "midia", slug, nome, ordem: i + 1 })),
    { onConflict: "tipo,slug", ignoreDuplicates: true },
  );
  if (error) redirect(`/admin/midias?erro=${encodeURIComponent("Não foi possível criar as categorias: " + error.message)}`);
  revalidatePath("/admin", "layout");
  redirect("/admin/midias");
}
