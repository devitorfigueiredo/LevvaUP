# Etapa 01 — Família, cadastro sem CPF e segurança — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Steps use `- [ ]`.

**Goal:** Remover CPF, criar família/convites/dependentes com privacidade por RLS, endurecer login/redirects, e deixar testes de segurança prontos para rodar no Supabase real.

**Architecture:** Mesma base (Next.js 15 + Supabase). Escrita sensível da família via RPCs `security definer` com `search_path=''`; leitura sob RLS. Regras puras em `lib/` com Vitest. Integração em `tests/rls.test.ts` (pula sem chaves).

**Tech Stack:** next 15, react 19, @supabase/ssr, @supabase/supabase-js, vitest. Sem novas dependências.

**Spec:** `docs/superpowers/specs/2026-11-25-etapa01-familia-design.md`

## Global Constraints
- Tudo em português (textos, rotas, nomes de domínio).
- Preservar funcionalidades e testes existentes (exceto os de CPF, removidos).
- Contas só 18+. Senha: mín. 8, ≥1 maiúscula, ≥1 minúscula, ≥1 especial.
- Admin familiar **não** lê `profiles` de outro adulto; só com `compartilha_perfil = true` do dono.
- Dependentes: só responsáveis leem/editam.
- RLS em toda tabela nova; funções `security definer` com `set search_path = ''`, nomes qualificados, `revoke execute ... from public, anon` e `grant execute ... to authenticated` nas RPCs.
- Token de convite: 32 bytes aleatórios (base64url) no link; banco guarda só SHA-256 hex.
- Migrações 0001/0002 ainda não aplicadas: podem ser editadas; família vai em `0003_familia.sql`.
- Sem `await` no topo de arquivos de servidor. Manter fins de linha LF.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus
1. Conta com e-mail diferente do convite tenta aceitar → recusado.
2. Convite expirado ou já usado → recusado; reuso do link não cria segundo vínculo.
3. Admin sai sendo o único admin com outros membros → outro vira admin; família não fica sem admin.
4. Exclusão de conta de quem está numa família → sai antes; família vazia é apagada com dependentes.
5. Usuário já em família aceita convite de outra → recusado (uma família por conta).

---

### Task 1: Remover CPF, limitar tentativas de login, redirects pela URL do site

**Files:** Modify `supabase/migrations/0001_fase1.sql` (remover `identities_private` e grants/policies dela), `app/criar-conta/{acoes.ts,form.tsx}`, `lib/cadastro.ts`, `app/entrar/acoes.ts`, `app/(app)/mais/conta/acoes.ts` (nada de identities), `app/api/exportar/route.ts` (idem), `app/privacidade/page.tsx`, `middleware.ts`, `app/auth/callback/route.ts`, `app/sair/route.ts`, `.env.example`, `tests/cadastro.test.ts`, `tests/rls.test.ts` (tirar casos de identities_private). Delete `lib/cpf.ts`, `tests/cpf.test.ts`. Create `lib/url.ts`.

**Interfaces:**
- Produces: `DadosCadastro = { nome; email; nascimento; senha; aceite }` (sem cpf); `baseDoSite(reqUrl: string): string` em `lib/url.ts` → `process.env.NEXT_PUBLIC_SITE_URL` sem barra final, senão a origem de `reqUrl`.

- [ ] Testes: `validarCadastro` sem cpf (todos os casos atuais menos CPF); `tests/url.test.ts`: com env `https://levvaup.com.br/` → `https://levvaup.com.br`; sem env → origem do reqUrl. RED → GREEN.
- [ ] `criarConta`: sem CPF; mantém limite por IP (5/10 min), signUp com metadados, mensagem genérica para e-mail existente, auditoria `cadastro`.
- [ ] `entrar`: `permitir("login:" + ip + ":" + email.toLowerCase(), Date.now(), 10, 600_000)` antes do signIn; excedido → "Muitas tentativas. Tente novamente em alguns minutos."
- [ ] Redirects do middleware, callback e /sair usam `baseDoSite(req.url)`; callback mantém checagem de mesma origem contra essa base.
- [ ] Privacidade: remover menções a CPF; dizer que a identificação é interna.
- [ ] `grep -rni cpf app lib tests supabase` → nenhuma ocorrência (exceto nenhuma). `npx vitest run`, `npx tsc --noEmit`, `npm run build`. Atualizar docs/STATUS.md. Commit `feat: cadastro sem CPF, limite de login e redirects pela URL do site`.

### Task 2: Banco da família (migração, RPCs, RLS) e testes de integração

**Files:** Create `supabase/migrations/0003_familia.sql`, `lib/convite.ts`, `tests/convite.test.ts`. Modify `tests/rls.test.ts`, `lib/perfil.ts` (tipos `Familia`, `Membro`, `Dependente`), `docs/DATABASE.md`.

**Interfaces:**
- Produces SQL: tabelas da spec; funções `minha_familia() returns uuid`, `sou_admin_da(f uuid) returns bool`, `sou_responsavel(d uuid) returns bool`; RPCs `criar_familia(p_nome text) returns uuid`, `membros_da_familia() returns table(user_id uuid, nome text, papel text, compartilha_perfil bool)`, `criar_convite(p_email text, p_papel text, p_token_hash text) returns uuid`, `aceitar_convite(p_token_hash text) returns uuid`, `remover_membro(p_user uuid) returns void`, `sair_da_familia() returns void`, `definir_compartilhamento(p_compartilha bool) returns void`, `criar_dependente(p_nome text, p_nascimento date) returns uuid`, `adicionar_responsavel(p_dependente uuid, p_user uuid) returns void`.
- RLS: `familias` select se membro; update nome se admin; `membros` select da própria família; `convites` select/delete se admin da família; `dependentes` select/update/delete se responsável; `dependente_responsaveis` select se responsável do dependente. Nenhum insert direto em tabelas da família (só RPC). `profiles`: nova policy de select para membro da mesma família quando o dono tem `compartilha_perfil`.
- Regras nas RPCs: nomes validados (família 1–80, dependente 1–120); `criar_familia` falha se já em família; `criar_convite` só admin, e-mail normalizado (lower/trim), papel `admin|adulto`, expira em 7 dias; `aceitar_convite` exige e-mail do JWT igual, não expirado, não aceito, usuário sem família; `remover_membro` só admin, não a si; `sair_da_familia` promove o membro mais antigo se ficar sem admin e apaga a família se vazia; `adicionar_responsavel` exige que o chamador seja responsável e o alvo seja da mesma família.
- `lib/convite.ts`: `gerarToken(): string` (32 bytes `crypto.getRandomValues`, base64url), `hashToken(t: string): Promise<string>` (SHA-256 hex via `crypto.subtle`), `linkDoConvite(base: string, token: string): string` → `${base}/convite/${token}`.

- [ ] `tests/convite.test.ts`: token com 43 caracteres base64url e diferente a cada chamada; hash de "abc" = `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`; link montado. RED → GREEN.
- [ ] `tests/rls.test.ts` (pula sem chaves), com contas criadas via admin (`email_confirm: true`) e sessões anon (sem service key) para: os 6 casos existentes de isolamento (perfil, update, user_roles, insert user_roles, foto alheia upload/download, foto própria ok); família F1 (admin A, adulto B) e F2 (admin C): C não vê F1, membros, convites nem dependentes de F1; A (admin) não lê perfil de B com compartilhamento desligado e lê depois que B liga; dependente criado por A: B não vê até virar responsável; convite para outro e-mail recusado; convite expirado (forçar `expira_em` via admin) recusado; reuso recusado; usuário em família não aceita outro convite; admin sozinho saindo com B na família → B vira admin; exportar/excluir ficam para o teste manual. `afterAll` apaga contas e objetos.
- [ ] Self-check do SQL por leitura (aplicação real será feita pelo controlador). `npx vitest run`, `npx tsc --noEmit`. Commit `feat: família, convites e dependentes no banco com RLS`.

### Task 3: Telas de família, convite, dependentes; exportar e excluir com família

**Files:** Create `app/(app)/mais/familia/{page.tsx,acoes.ts,componentes.tsx}`, `app/convite/[token]/{page.tsx,acoes.ts}`. Modify `app/(app)/mais/page.tsx` (link "Família"), `lib/rotas.ts` + `tests/rotas.test.ts` (`/convite/...` público), `app/(app)/mais/conta/acoes.ts` (chamar `sair_da_familia` antes de excluir, se em família), `app/api/exportar/route.ts` (incluir família: nome, meu papel, compartilha; dependentes sob minha responsabilidade), `docs/TESTS.md`.

**Interfaces:** Consumes RPCs da Task 2 e `gerarToken/hashToken/linkDoConvite`, `baseDoSite`.

- [ ] `tests/rotas.test.ts`: `/convite/abc` anônimo → null; logado incompleto → null.
- [ ] Família: sem família → formulário "Criar família"; com família → lista de membros (nome, papel, "você"), interruptor "Compartilhar meu perfil com a família" (explica que o padrão é privado), dependentes de que sou responsável (adicionar com nome e nascimento; adicionar outro responsável escolhendo um membro), e "Sair da família" com aviso quando for o último membro (dependentes serão apagados). Admin vê ainda: convidar (e-mail + papel) → mostra o link uma vez, com botões "Copiar" e "Enviar pelo WhatsApp" (`https://wa.me/?text=` + mensagem com link), convites pendentes (cancelar), remover membro.
- [ ] Convite: anônimo → "Entre ou crie sua conta com o e-mail convidado e abra este link de novo", com links; logado → botão "Aceitar convite" → `aceitar_convite(hash)` → `/mais/familia`; erro → mensagem genérica "Convite inválido, expirado ou para outro e-mail."
- [ ] Todas as ações: `getUser()`, erros checados, mensagens em português, `redirect` fora de try/catch, `revalidatePath("/mais/familia")`.
- [ ] `npx vitest run`, `npx tsc --noEmit`, `npm run build`; dev: `/convite/x` 200 anônimo; `/mais/familia` anônimo → 307 /entrar. Commit `feat: telas de família, convites e dependentes`.
