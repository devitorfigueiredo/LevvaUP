import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { gerarToken, hashToken } from "@/lib/convite";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SERVICE = process.env.SUPABASE_SERVICE_KEY!;

describe.skipIf(!SERVICE || !URL_ || !ANON)("RLS: duas contas não enxergam os dados uma da outra", () => {
  let admin: SupabaseClient; // criado no beforeAll: o corpo do describe roda mesmo quando pulado
  const run = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const senha = `Tmp-${run}-Aa1!`;
  const emailA = `rls-a-${run}@example.com`;
  const emailB = `rls-b-${run}@example.com`;
  let idA = "", idB = "";
  let a: SupabaseClient, b: SupabaseClient;
  const arquivos: string[] = [];
  const webp = () => new Blob([new Uint8Array([0x52, 0x49, 0x46, 0x46])], { type: "image/webp" });

  async function entrar(email: string) {
    const c = createClient(URL_, ANON, { auth: { persistSession: false } });
    const { error } = await c.auth.signInWithPassword({ email, password: senha });
    if (error) throw error;
    return c;
  }

  beforeAll(async () => {
    admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });
    const ca = await admin.auth.admin.createUser({ email: emailA, password: senha, email_confirm: true, user_metadata: { nome: "A" } });
    const cb = await admin.auth.admin.createUser({ email: emailB, password: senha, email_confirm: true, user_metadata: { nome: "B" } });
    idA = ca.data.user?.id ?? "";
    idB = cb.data.user?.id ?? "";
    if (ca.error || cb.error) throw ca.error ?? cb.error;
    idA = ca.data.user?.id ?? "";
    idB = cb.data.user?.id ?? "";
    const rol = await admin.from("user_roles").insert({ user_id: idB, papel: "admin" });
    if (rol.error) throw rol.error;
    a = await entrar(emailA);
    b = await entrar(emailB);
    // B envia a própria foto (caminho entra na limpeza antes de qualquer asserção).
    arquivos.push(`${idB}/avatar.webp`);
    const up = await b.storage.from("avatars").upload(`${idB}/avatar.webp`, webp(), { contentType: "image/webp" });
    expect(up.error).toBeNull();
  });

  afterAll(async () => {
    if (arquivos.length) await admin.storage.from("avatars").remove(arquivos);
    if (idA) await admin.auth.admin.deleteUser(idA);
    if (idB) await admin.auth.admin.deleteUser(idB);
  });

  it("o trigger cria o perfil de A", async () => {
    const { data, error } = await a.from("profiles").select("*").eq("id", idA);
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it("A não lê nem altera o perfil de B", async () => {
    const lido = await a.from("profiles").select("*").eq("id", idB);
    expect(lido.error).toBeNull();
    expect(lido.data).toHaveLength(0);
    const alt = await a.from("profiles").update({ nome: "hackeado" }).eq("id", idB).select();
    expect(alt.error).toBeNull();
    expect(alt.data).toHaveLength(0);
    const { data, error } = await admin.from("profiles").select("nome").eq("id", idB).single();
    expect(error).toBeNull();
    expect(data?.nome).toBe("B");
  });

  it("user_roles: B lê o próprio papel (controle); A não vê o de B nem insere", async () => {
    const proprio = await b.from("user_roles").select("*").eq("user_id", idB);
    expect(proprio.error).toBeNull();
    expect(proprio.data).toHaveLength(1);
    const lido = await a.from("user_roles").select("*").eq("user_id", idB);
    expect(lido.error).toBeNull();
    expect(lido.data).toHaveLength(0);
    const ins = await a.from("user_roles").insert({ user_id: idA, papel: "admin" });
    expect(ins.error).not.toBeNull();
  });

  it("A não lê audit_events", async () => {
    const { data, error } = await a.from("audit_events").select("*");
    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  });

  it("registrar_tentativa: servidor 5 ok e 6ª recusada; anon e logado não executam nem leem a tabela", async () => {
    const chave = `teste-${run}`;
    try {
      for (let i = 0; i < 5; i++) expect((await admin.rpc("registrar_tentativa", { p_chave: chave, p_max: 5, p_janela_s: 600 })).data).toBe(true);
      expect((await admin.rpc("registrar_tentativa", { p_chave: chave, p_max: 5, p_janela_s: 600 })).data).toBe(false);
      const anon = createClient(URL_, ANON, { auth: { persistSession: false } });
      for (const c of [anon, a]) {
        expect((await c.rpc("registrar_tentativa", { p_chave: `x-${run}`, p_max: 5, p_janela_s: 600 })).error).not.toBeNull();
        expect((await c.from("tentativas_acesso").select("*")).error).not.toBeNull();
      }
    } finally {
      await admin.from("tentativas_acesso").delete().in("chave", [chave, `x-${run}`]);
    }
  });

  it("helpers das policies não estão no schema public", async () => {
    for (const [fn, args] of [["minha_familia", {}], ["sou_admin_da", { f: idA }], ["sou_responsavel", { d: idA }]] as const)
      expect((await a.rpc(fn, args)).error, fn).not.toBeNull();
  });

  it("fotos: A não escreve nem lê na pasta de B, mas escreve na própria", async () => {
    const naB = await a.storage.from("avatars").upload(`${idB}/x.webp`, webp(), { contentType: "image/webp" });
    expect(naB.error).not.toBeNull();
    const baixa = await a.storage.from("avatars").download(`${idB}/avatar.webp`);
    expect(baixa.error).not.toBeNull();
    arquivos.push(`${idA}/avatar.webp`);
    const naA = await a.storage.from("avatars").upload(`${idA}/avatar.webp`, webp(), { contentType: "image/webp" });
    expect(naA.error).toBeNull();
  });
});

// Os casos abaixo são encadeados e compartilham estado: uma falha se propaga para os seguintes.
describe.skipIf(!SERVICE || !URL_ || !ANON)("RLS: famílias, compartilhamento, dependentes e convites", () => {
  let admin: SupabaseClient;
  const run = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const senha = `Tmp-${run}-Aa1!`;
  const email = (x: string) => `fam-${x}-${run}@example.com`;
  const ids: Record<string, string> = {};
  const familias: string[] = [];
  const s: Record<string, SupabaseClient> = {};
  let f1 = "", f2 = "", dep = "";

  async function entrar(e: string) {
    const c = createClient(URL_, ANON, { auth: { persistSession: false } });
    const { error } = await c.auth.signInWithPassword({ email: e, password: senha });
    if (error) throw error;
    return c;
  }

  // Cria convite como `quem` e devolve o token cru (só o hash vai ao banco).
  async function convidar(quem: SupabaseClient, para: string, papel = "adulto") {
    const token = gerarToken();
    const { error } = await quem.rpc("criar_convite", { p_email: para, p_papel: papel, p_token_hash: await hashToken(token) });
    if (error) throw error;
    return token;
  }
  const aceitar = (quem: SupabaseClient, token: string) => quem.rpc("aceitar_convite", { p_token: token });
  async function entrarNaFamilia(quem: string, dono: string) {
    const r = await aceitar(s[quem], await convidar(s[dono], email(quem)));
    if (r.error) throw r.error;
  }
  const papeis = async (f: string) =>
    (await admin.from("membros").select("user_id, papel").eq("familia_id", f).order("entrou_em")).data;
  async function apagarConta(x: string) {
    const r = await admin.auth.admin.deleteUser(ids[x]);
    expect(r.error).toBeNull();
    delete ids[x];
  }

  beforeAll(async () => {
    admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });
    for (const x of ["a", "b", "c", "d", "e"]) {
      const r = await admin.auth.admin.createUser({
        email: email(x), password: senha, email_confirm: true,
        user_metadata: { nome: x.toUpperCase(), nascimento: "1990-01-01", termos_versao: "2026-11-25" },
      });
      if (r.data.user) ids[x] = r.data.user.id;
      if (r.error) throw r.error;
    }
    for (const x of ["a", "b", "c", "d", "e"]) s[x] = await entrar(email(x));

    const r1 = await s.a.rpc("criar_familia", { p_nome: "F1" });
    if (r1.data) familias.push((f1 = r1.data));
    if (r1.error) throw r1.error;
    await entrarNaFamilia("b", "a");
    const r2 = await s.c.rpc("criar_familia", { p_nome: "F2" });
    if (r2.data) familias.push((f2 = r2.data));
    if (r2.error) throw r2.error;
    const rd = await s.a.rpc("criar_dependente", { p_nome: "Filho", p_nascimento: "2018-05-01" });
    if (rd.error) throw rd.error;
    dep = rd.data;
  });

  afterAll(async () => {
    if (familias.length) await admin.from("familias").delete().in("id", familias);
    for (const id of Object.values(ids)) await admin.auth.admin.deleteUser(id);
  });

  it("C (F2) não vê família, membros, convites nem dependentes de F1; A vê (controle)", async () => {
    for (const [tabela, coluna] of [["familias", "id"], ["membros", "familia_id"], ["convites", "familia_id"], ["dependentes", "familia_id"]]) {
      const deC = await s.c.from(tabela).select("*").eq(coluna, f1);
      expect(deC.error).toBeNull();
      expect(deC.data, tabela).toHaveLength(0);
      const deA = await s.a.from(tabela).select("*").eq(coluna, f1);
      expect(deA.data?.length, tabela).toBeGreaterThan(0);
    }
    const resp = await s.c.from("dependente_responsaveis").select("*").eq("dependente_id", dep);
    expect(resp.data).toHaveLength(0);
    const m = await s.c.rpc("membros_da_familia");
    expect(m.data?.map((x: { user_id: string }) => x.user_id)).toEqual([ids.c]);
    const ins = await s.c.from("membros").insert({ familia_id: f1, user_id: ids.c, papel: "adulto" });
    expect(ins.error).not.toBeNull();
  });

  it("admin A só lê o perfil de B enquanto B mantém o compartilhamento ligado", async () => {
    const membros = await s.a.rpc("membros_da_familia");
    expect(membros.data).toContainEqual({ user_id: ids.b, nome: "B", papel: "adulto", compartilha_perfil: false });
    const antes = await s.a.from("profiles").select("id").eq("id", ids.b);
    expect(antes.error).toBeNull();
    expect(antes.data).toHaveLength(0);
    expect((await s.b.rpc("definir_compartilhamento", { p_compartilha: true })).error).toBeNull();
    expect((await s.a.from("profiles").select("id").eq("id", ids.b)).data).toHaveLength(1);
    expect((await s.c.from("profiles").select("id").eq("id", ids.b)).data).toHaveLength(0);
    expect((await s.b.rpc("definir_compartilhamento", { p_compartilha: false })).error).toBeNull();
    expect((await s.a.from("profiles").select("id").eq("id", ids.b)).data).toHaveLength(0);
  });

  it("dependente: B só vê depois de virar responsável; C de outra família não pode", async () => {
    expect((await s.b.from("dependentes").select("id").eq("id", dep)).data).toHaveLength(0);
    expect((await s.b.from("dependentes").update({ nome: "x" }).eq("id", dep).select()).data).toHaveLength(0);
    expect((await s.a.rpc("adicionar_responsavel", { p_dependente: dep, p_user: ids.c })).error?.message)
      .toMatch(/^A pessoa precisa ser da família$/);
    expect((await s.b.rpc("adicionar_responsavel", { p_dependente: dep, p_user: ids.b })).error?.message)
      .toMatch(/^Só um responsável pode adicionar outro$/);
    expect((await s.a.rpc("adicionar_responsavel", { p_dependente: dep, p_user: ids.b })).error).toBeNull();
    expect((await s.b.from("dependentes").select("id").eq("id", dep)).data).toHaveLength(1);
    expect((await s.c.from("dependentes").select("id").eq("id", dep)).data).toHaveLength(0);
  });

  it("convite para outro e-mail é recusado", async () => {
    const t = await convidar(s.a, `outro-${run}@example.com`);
    expect((await aceitar(s.d, t)).error?.message).toMatch(/^Este convite é para outro e-mail$/);
  });

  it("convite expirado é recusado", async () => {
    const t = await convidar(s.a, email("d"));
    const exp = await admin.from("convites").update({ expira_em: new Date(Date.now() - 60_000).toISOString() })
      .eq("token_hash", await hashToken(t)).select();
    expect(exp.error).toBeNull();
    expect(exp.data).toHaveLength(1);
    expect((await aceitar(s.d, t)).error?.message).toMatch(/^Este convite expirou$/);
  });

  it("reuso do link é recusado mesmo depois de sair da família", async () => {
    const t = await convidar(s.a, email("d"));
    const ok = await aceitar(s.d, t);
    expect(ok.error).toBeNull();
    expect(ok.data).toBe(f1);
    expect((await s.d.rpc("sair_da_familia")).error).toBeNull();
    expect((await aceitar(s.d, t)).error?.message).toMatch(/^Este convite já foi usado$/);
    expect((await admin.from("membros").select("*").eq("user_id", ids.d)).data).toHaveLength(0);
  });

  it("quem já está em família não aceita convite de outra", async () => {
    const t = await convidar(s.c, email("b"));
    expect((await aceitar(s.b, t)).error?.message).toMatch(/^Você já está em uma família$/);
    const m = await admin.from("membros").select("familia_id").eq("user_id", ids.b).single();
    expect(m.data?.familia_id).toBe(f1);
  });

  it("admin remove um adulto, que deixa de ver a família; adulto não remove ninguém", async () => {
    await entrarNaFamilia("d", "a");
    expect((await s.d.rpc("remover_membro", { p_user: ids.b })).error?.message)
      .toMatch(/^Só o administrador da família pode remover membros$/);
    expect((await s.a.rpc("remover_membro", { p_user: ids.d })).error).toBeNull();
    expect((await s.d.from("familias").select("id").eq("id", f1)).data).toHaveLength(0);
    expect((await s.d.rpc("membros_da_familia")).data).toHaveLength(0);
  });

  const orfaos = async (quem: string) => (await s[quem].rpc("dependentes_sem_responsavel")).data;
  const veDep = async (quem: string, id: string) => (await s[quem].from("dependentes").select("id").eq("id", id)).data?.length;

  it("órfão não passa ao admin: admin vê só o nome até assumir; assumir é auditado; outros não assumem", async () => {
    const r = await s.b.rpc("criar_dependente", { p_nome: "Sobrinho", p_nascimento: "2015-03-10" });
    expect(r.error).toBeNull();
    const depB: string = r.data;
    expect((await s.b.rpc("sair_da_familia")).error).toBeNull();
    expect(await veDep("a", depB)).toBe(0);
    expect(await orfaos("a")).toEqual([{ id: depB, nome: "Sobrinho" }]); // sem nascimento
    expect(await orfaos("c")).toEqual([]);
    expect((await s.c.rpc("assumir_dependente", { p_dependente: depB })).error?.message)
      .toMatch(/^Dependente não encontrado ou já tem responsável$/);
    await entrarNaFamilia("b", "a"); // B volta como adulto: não vê órfãos nem assume
    expect(await orfaos("b")).toEqual([]);
    expect((await s.b.rpc("assumir_dependente", { p_dependente: depB })).error?.message)
      .toMatch(/^Só o administrador da família pode assumir a responsabilidade$/);
    expect(await veDep("b", depB)).toBe(0);

    expect((await s.a.rpc("assumir_dependente", { p_dependente: depB })).error).toBeNull();
    expect(await veDep("a", depB)).toBe(1);
    expect(await orfaos("a")).toEqual([]);
    const aud = await admin.from("audit_events").select("tipo").eq("user_id", ids.a).eq("tipo", "assumiu_dependente");
    expect(aud.data).toHaveLength(1);
    expect((await s.a.rpc("assumir_dependente", { p_dependente: depB })).error?.message)
      .toMatch(/^Dependente não encontrado ou já tem responsável$/);
  });

  it("admin único sai com B na família: B vira admin, mas os dependentes ficam sem responsável", async () => {
    expect((await s.a.rpc("sair_da_familia")).error).toBeNull();
    expect(await papeis(f1)).toEqual([{ user_id: ids.b, papel: "admin" }]);
    // Sobrinho (A assumiu) e Filho (B perdeu a responsabilidade ao sair) ficam órfãos; B só vê os nomes.
    expect((await s.b.from("dependentes").select("id").eq("familia_id", f1)).data).toHaveLength(0);
    expect(await orfaos("b")).toHaveLength(2);
  });

  it("excluir a conta do admin único promove o outro membro; excluir o último apaga a família", async () => {
    await entrarNaFamilia("e", "c");
    const r = await s.c.rpc("criar_dependente", { p_nome: "Neto", p_nascimento: "2020-01-01" });
    expect(r.error).toBeNull();
    await apagarConta("c");
    expect(await papeis(f2)).toEqual([{ user_id: ids.e, papel: "admin" }]);
    expect(await veDep("e", r.data)).toBe(0);
    expect(await orfaos("e")).toEqual([{ id: r.data, nome: "Neto" }]);
    await apagarConta("e");
    expect((await admin.from("familias").select("id").eq("id", f2)).data).toHaveLength(0);
    expect((await admin.from("dependentes").select("id").eq("id", r.data)).data).toHaveLength(0);
  });
});
