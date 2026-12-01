import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { gerarToken, hashToken } from "@/lib/convite";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SERVICE = process.env.SUPABASE_SERVICE_KEY!;

// Requer 0006 e 0007 aplicadas. Casos encadeados: compartilham estado.
describe.skipIf(!SERVICE || !URL_ || !ANON)("RLS: banco de conteúdo e papel `conteudo`", () => {
  let admin: SupabaseClient;
  const run = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const senha = `Tmp-${run}-Aa1!`;
  const emailU = `cont-u-${run}@example.com`; // usuário comum
  const emailC = `cont-c-${run}@example.com`; // administrador de conteúdo
  let idU = "", idC = "", categoria = "";
  let u: SupabaseClient, c: SupabaseClient;
  const alimentos: string[] = [];
  const arquivos: string[] = [];
  const receitas: string[] = [];
  const exercicios: string[] = [];
  let rascunho = "", publicado = "", familia = "", dependente = "";
  const png = () => new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: "image/png" });

  async function entrar(email: string) {
    const s = createClient(URL_, ANON, { auth: { persistSession: false } });
    const { error } = await s.auth.signInWithPassword({ email, password: senha });
    if (error) throw error;
    return s;
  }

  async function criarAlimento(cliente: SupabaseClient, campos: Record<string, unknown>) {
    const r = await cliente.from("alimentos").insert({ nome: `teste ${run}`, categoria_id: categoria, ...campos }).select("id").single();
    if (r.data) alimentos.push(r.data.id);
    return r;
  }

  beforeAll(async () => {
    admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });
    const cu = await admin.auth.admin.createUser({ email: emailU, password: senha, email_confirm: true, user_metadata: { nome: "U" } });
    const cc = await admin.auth.admin.createUser({ email: emailC, password: senha, email_confirm: true, user_metadata: { nome: "C" } });
    idU = cu.data.user?.id ?? "";
    idC = cc.data.user?.id ?? "";
    if (cu.error || cc.error) throw cu.error ?? cc.error;
    const rol = await admin.from("user_roles").insert({ user_id: idC, papel: "conteudo" });
    if (rol.error) throw rol.error;
    const cat = await admin.from("categorias").select("id").eq("tipo", "alimento").eq("slug", "frutas").single();
    if (cat.error) throw cat.error;
    categoria = cat.data.id;
    const r1 = await criarAlimento(admin, { nome: `rascunho ${run}` });
    const r2 = await criarAlimento(admin, { nome: `publicado ${run}`, status: "revisao" });
    if (r1.error || r2.error) throw r1.error ?? r2.error;
    rascunho = r1.data!.id;
    publicado = r2.data!.id;
    const pub = await admin.from("alimentos").update({ status: "publicado" }).eq("id", publicado);
    if (pub.error) throw pub.error;
    u = await entrar(emailU);
    c = await entrar(emailC);
    // Dados de saúde/família de U, criados pela sessão de U (base dos casos de isolamento).
    const fam = await u.rpc("criar_familia", { p_nome: `Família ${run}` });
    if (fam.error) throw fam.error;
    familia = fam.data;
    const dep = await u.rpc("criar_dependente", { p_nome: "Dependente", p_nascimento: "2018-05-01" });
    if (dep.error) throw dep.error;
    dependente = dep.data;
    const conv = await u.rpc("criar_convite", {
      p_email: `cont-x-${run}@example.com`, p_papel: "adulto", p_token_hash: await hashToken(gerarToken()),
    });
    if (conv.error) throw conv.error;
  });

  afterAll(async () => {
    if (arquivos.length) await admin.storage.from("conteudo").remove(arquivos);
    if (exercicios.length) {
      await admin.from("exercicios").delete().in("id", exercicios);
      await admin.from("conteudo_versoes").delete().in("registro_id", exercicios);
    }
    if (receitas.length) {
      await admin.from("receitas").delete().in("id", receitas); // itens saem em cascata
      await admin.from("conteudo_versoes").delete().in("registro_id", receitas);
    }
    if (alimentos.length) {
      await admin.from("alimentos").delete().in("id", alimentos);
      await admin.from("conteudo_versoes").delete().in("registro_id", alimentos);
    }
    if (idU) await admin.auth.admin.deleteUser(idU);
    if (idC) await admin.auth.admin.deleteUser(idC);
  });

  it("TACO importada: 597 alimentos em revisão, invisíveis ao usuário comum", async () => {
    const taco = await admin.from("fontes").select("id").eq("sigla", "TACO").single();
    expect(taco.error).toBeNull();
    const total = await admin.from("alimentos").select("id", { count: "exact", head: true }).eq("fonte_id", taco.data!.id);
    expect(total.count).toBe(597);
    // no teste, 1 alimento foi publicado de propósito para validar o fluxo; nenhum em rascunho/arquivado
    const revisao = await admin.from("alimentos").select("id", { count: "exact", head: true })
      .eq("fonte_id", taco.data!.id).in("status", ["revisao", "publicado"]);
    expect(revisao.count).toBe(597);
    const arroz = await admin.from("alimentos").select("energia_kcal, tracos, outros_nutrientes")
      .eq("fonte_id", taco.data!.id).eq("fonte_ref", "3").single();
    expect(Number(arroz.data?.energia_kcal)).toBe(128.2585);
    expect(arroz.data?.outros_nutrientes.vitamina_c_mg).toBeNull();
    const visto = await u.from("alimentos").select("id", { count: "exact", head: true }).eq("fonte_id", taco.data!.id);
    const publicados = await admin.from("alimentos").select("id", { count: "exact", head: true })
      .eq("fonte_id", taco.data!.id).eq("status", "publicado");
    expect(visto.count).toBe(publicados.count); // usuário comum vê só os publicados
  });

  it("usuário comum lê só publicado e não grava, altera nem apaga", async () => {
    const lido = await u.from("alimentos").select("id").in("id", [rascunho, publicado]);
    expect(lido.error).toBeNull();
    expect(lido.data?.map((x) => x.id)).toEqual([publicado]);
    const ins = await u.from("alimentos").insert({ nome: `invasor ${run}`, categoria_id: categoria });
    expect(ins.error).not.toBeNull();
    const alt = await u.from("alimentos").update({ nome: "hackeado" }).eq("id", publicado).select();
    expect(alt.data ?? []).toHaveLength(0);
    const del = await u.from("alimentos").delete().eq("id", publicado).select();
    expect(del.data ?? []).toHaveLength(0);
    const ainda = await admin.from("alimentos").select("nome").eq("id", publicado).single();
    expect(ainda.data?.nome).toBe(`publicado ${run}`);
    const versoes = await admin.from("conteudo_versoes").select("id").eq("registro_id", publicado);
    expect(versoes.data?.length).toBeGreaterThan(0); // controle: as versões existem
    expect((await u.from("conteudo_versoes").select("id").eq("registro_id", publicado)).data ?? []).toHaveLength(0);
    expect((await u.from("conteudo_versoes").select("id").limit(1)).data ?? []).toHaveLength(0);
    expect((await u.from("categorias").insert({ tipo: "alimento", slug: `x-${Date.now()}`, nome: "X" })).error).not.toBeNull();
  });

  it("anon não lê conteúdo nenhum", async () => {
    const anon = createClient(URL_, ANON, { auth: { persistSession: false } });
    const r = await anon.from("alimentos").select("id").eq("id", publicado);
    expect(r.data ?? []).toHaveLength(0);
  });

  it("conteúdo grava, lê rascunho e cada gravação cria versão com autor", async () => {
    expect((await c.from("alimentos").select("id").eq("id", rascunho)).data).toHaveLength(1);
    const novo = await criarAlimento(c, { energia_kcal: 10 });
    expect(novo.error).toBeNull();
    const id = novo.data!.id;
    expect((await c.from("alimentos").update({ energia_kcal: 11 }).eq("id", id)).error).toBeNull();
    const v = await c.from("conteudo_versoes").select("autor, dados").eq("tabela", "alimentos").eq("registro_id", id).order("id");
    expect(v.error).toBeNull();
    expect(v.data?.map((x) => Number(x.dados.energia_kcal))).toEqual([10, 11]);
    expect(v.data?.every((x) => x.autor === idC)).toBe(true);
  });

  it("publicar só a partir de revisão; registra quem e quando; Demonstração nunca publica", async () => {
    const id = (await criarAlimento(c, {})).data!.id;
    expect((await c.from("alimentos").update({ status: "publicado" }).eq("id", id)).error).not.toBeNull();
    expect((await criarAlimento(c, { status: "publicado" })).error).not.toBeNull();
    expect((await c.from("alimentos").update({ status: "revisao" }).eq("id", id)).error).toBeNull();
    const pub = await c.from("alimentos").update({ status: "publicado" }).eq("id", id).select("revisado_por, publicado_em").single();
    expect(pub.error).toBeNull();
    expect(pub.data?.revisado_por).toBe(idC);
    expect(pub.data?.publicado_em).not.toBeNull();
    const demo = (await criarAlimento(c, { status: "revisao", demonstracao: true })).data!.id;
    expect((await c.from("alimentos").update({ status: "publicado" }).eq("id", demo)).error).not.toBeNull();
  });

  it("exercício só publica com revisão profissional 'revisado' (0008)", async () => {
    const e = await c.from("exercicios").insert({ nome: `ex ${run}`, status: "revisao" }).select("id").single();
    expect(e.error).toBeNull();
    const id = e.data!.id;
    exercicios.push(id);
    expect((await c.from("exercicios").update({ status: "publicado" }).eq("id", id)).error).not.toBeNull();
    expect((await c.from("exercicios").update({ status: "publicado", revisao_profissional: "revisado" }).eq("id", id)).error).toBeNull();
  });

  it("conteúdo não lê perfil, família, membros, dependentes nem convites de U; U lê (controle)", async () => {
    const consultas: [string, (cl: SupabaseClient) => PromiseLike<{ data: unknown[] | null }>][] = [
      ["profiles", (cl) => cl.from("profiles").select("id").eq("id", idU)],
      ["familias", (cl) => cl.from("familias").select("id").eq("id", familia)],
      ["membros", (cl) => cl.from("membros").select("user_id").eq("familia_id", familia)],
      ["dependentes", (cl) => cl.from("dependentes").select("id").eq("id", dependente)],
      ["dependente_responsaveis", (cl) => cl.from("dependente_responsaveis").select("user_id").eq("dependente_id", dependente)],
      ["convites", (cl) => cl.from("convites").select("id").eq("familia_id", familia)],
    ];
    for (const [t, q] of consultas) {
      expect((await q(u)).data?.length ?? 0, `U lê ${t}`).toBeGreaterThan(0);
      expect((await q(c)).data ?? [], `C lê ${t}`).toHaveLength(0);
    }
    expect((await c.from("profiles").select("id").eq("id", idC)).data).toHaveLength(1); // o próprio
  });

  it("auditoria não se forja: revisado_por/publicado_em ignorados no insert e no update", async () => {
    const r = await criarAlimento(c, { revisado_por: idU, revisado_em: "2020-01-01T00:00:00Z", publicado_em: "2020-01-01T00:00:00Z" });
    expect(r.error).toBeNull();
    const id = r.data!.id;
    const lido = await c.from("alimentos").select("revisado_por, revisado_em, publicado_em").eq("id", id).single();
    expect(lido.data).toEqual({ revisado_por: null, revisado_em: null, publicado_em: null });
    await c.from("alimentos").update({ revisado_por: idU, publicado_em: "2020-01-01T00:00:00Z" }).eq("id", id);
    const depois = await c.from("alimentos").select("revisado_por, publicado_em").eq("id", id).single();
    expect(depois.data).toEqual({ revisado_por: null, publicado_em: null });
    await c.from("alimentos").update({ status: "revisao" }).eq("id", id);
    const pub = await c.from("alimentos").update({ status: "publicado" }).eq("id", id).select("publicado_em").single();
    await c.from("alimentos").update({ revisado_por: idU, publicado_em: "2020-01-01T00:00:00Z" }).eq("id", id);
    const final = await c.from("alimentos").select("status, revisado_por, publicado_em").eq("id", id).single();
    expect(final.data).toEqual({ status: "publicado", revisado_por: idC, publicado_em: pub.data?.publicado_em });
  });

  it("editar conteúdo publicado volta para revisão e sai da lista pública; arquivar publicado é permitido", async () => {
    const id = (await criarAlimento(c, { status: "revisao", energia_kcal: 10 })).data!.id;
    expect((await c.from("alimentos").update({ status: "publicado" }).eq("id", id)).error).toBeNull();
    expect((await u.from("alimentos").select("id").eq("id", id)).data).toHaveLength(1);
    const ed = await c.from("alimentos").update({ energia_kcal: 12 }).eq("id", id).select("status, publicado_em").single();
    expect(ed.error).toBeNull();
    expect(ed.data).toEqual({ status: "revisao", publicado_em: null });
    expect((await u.from("alimentos").select("id").eq("id", id)).data ?? []).toHaveLength(0);
    expect((await c.from("alimentos").update({ status: "publicado" }).eq("id", id)).error).toBeNull();
    const arq = await c.from("alimentos").update({ status: "arquivado" }).eq("id", id).select("status").single();
    expect(arq.data?.status).toBe("arquivado");
  });

  it("itens de receita só aparecem ao usuário comum depois que a receita é publicada", async () => {
    const rec = await admin.from("receitas").insert({ titulo: `receita ${run}`, porcoes: 2 }).select("id").single();
    expect(rec.error).toBeNull();
    receitas.push(rec.data!.id);
    const item = await admin.from("receita_itens").insert({ receita_id: rec.data!.id, alimento_id: publicado, gramas: 150 });
    expect(item.error).toBeNull();
    expect((await u.from("receita_itens").select("id").eq("receita_id", rec.data!.id)).data ?? []).toHaveLength(0);
    expect((await c.from("receita_itens").select("id").eq("receita_id", rec.data!.id)).data).toHaveLength(1);
    await admin.from("receitas").update({ status: "revisao" }).eq("id", rec.data!.id);
    expect((await admin.from("receitas").update({ status: "publicado" }).eq("id", rec.data!.id)).error).toBeNull();
    expect((await u.from("receita_itens").select("id").eq("receita_id", rec.data!.id)).data).toHaveLength(1);
  });

  it("bucket conteudo: comum e anon não enviam; conteúdo envia", async () => {
    const anon = createClient(URL_, ANON, { auth: { persistSession: false } });
    for (const s of [u, anon]) {
      const r = await s.storage.from("conteudo").upload(`teste/${run}-x.png`, png(), { contentType: "image/png" });
      expect(r.error).not.toBeNull();
    }
    arquivos.push(`teste/${run}.png`);
    const ok = await c.storage.from("conteudo").upload(`teste/${run}.png`, png(), { contentType: "image/png" });
    expect(ok.error).toBeNull();
    const apaga = await u.storage.from("conteudo").remove([`teste/${run}.png`]);
    expect(apaga.data ?? []).toHaveLength(0);
  });
});
