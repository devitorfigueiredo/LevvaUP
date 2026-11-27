# DATABASE — Vida em Família

Supabase (Postgres 17). Migrações em `supabase/migrations/`; 0001–0004 aplicadas no projeto de teste, 0005 em diante aplicadas pelo controlador após revisão.

| Migração | Conteúdo |
|---|---|
| `0001_fase1.sql` | Tabelas, RLS, gatilhos, bucket `avatars` |
| `0002_nome_limite.sql` | `check (char_length(nome) <= 120)` em `profiles` |
| `0003_familia.sql` | Família, membros, convites, dependentes, RPCs e RLS |
| `0004_dependentes_data.sql` | Gatilho: nascimento de dependente não pode ser futuro |
| `0005_pendencias.sql` | `tentativas_acesso` + `registrar_tentativa`; helpers das policies no schema `privado`; órfão sem repasse automático; `dependentes_sem_responsavel`, `assumir_dependente`; revoke de `rls_auto_enable` para anon |

## Tabelas
### profiles — uma linha por conta (criada por gatilho no cadastro)
| Coluna | Tipo | Regra |
|---|---|---|
| id | uuid PK | → auth.users, apaga junto |
| nome | text not null | ≤ 120 |
| foto_path | text | sempre `{id}/avatar.webp` |
| nascimento | date | 18+ conferido no app |
| altura_cm | int | 50–260 |
| peso_kg | numeric(5,1) | 20–400, opcional |
| objetivo | text | manutencao, condicionamento, forca, mobilidade, habitos, sono, perda_peso_moderada |
| termos_versao | text | precisa ser a versão atual (`2026-11-25`) |
| aceite_termos_em | timestamptz | |
| criado_em / atualizado_em | timestamptz | `atualizado_em` por gatilho |

RLS: dono lê e altera a própria linha. Sem insert/delete pelo usuário. Membro da mesma família lê a linha **só** se o dono ligou `membros.compartilha_perfil` (policy "família lê perfil compartilhado"); ser admin da família não dá acesso.

### user_roles
`user_id`, `papel` ('admin'). RLS: usuário só vê o próprio papel; ninguém grava pelo app. Ser admin não dá acesso a `profiles`.

### audit_events
`id`, `user_id` (sem FK, sobrevive à exclusão), `tipo` ('cadastro', 'exportacao', 'exclusao', 'assumiu_dependente'), `criado_em`. Só servidor. Sem dados clínicos.

### familias
`id`, `nome` (1–80), `criado_por`, `criado_em`. RLS: membro lê; admin altera só `nome`. Criação só por `criar_familia`.

### membros
`familia_id`, `user_id` (**unique**: uma família por conta), `papel` ('admin' | 'adulto'), `compartilha_perfil` (padrão false), `entrou_em`. RLS: lê quem é da mesma família. Escrita só por RPC.

### convites
`id`, `familia_id`, `email` (minúsculo, sem espaços), `papel`, `token_hash` (SHA-256 hex, unique; o token só existe no link), `criado_por`, `criado_em`, `expira_em` (padrão +7 dias), `aceito_em`, `aceito_por`. RLS: admin da família lê e apaga (cancela). Criação/aceite só por RPC.

### dependentes
`id`, `familia_id`, `nome` (1–120), `nascimento`, `criado_por`, `criado_em`, `atualizado_em` (gatilho). Sem login. RLS: só responsáveis (ainda membros da família) leem, alteram `nome`/`nascimento` e apagam. Criação só por `criar_dependente`.

### dependente_responsaveis
`dependente_id`, `user_id` (PK composta). RLS: responsável do dependente lê. Escrita só por RPC.

### tentativas_acesso (0005)
`chave` (SHA-256 de `cadastro:IP` ou `login:IP:e-mail`; nada em claro), `criado_em`. RLS ligada sem policies; sem grant para anon/authenticated. Só `registrar_tentativa(p_chave, p_max, p_janela_s)` (execute **só `service_role`**) mexe nela: trava a chave (advisory lock), apaga vencidos da chave e linhas com mais de 1 dia, conta e, se abaixo do limite, insere e devolve `true`.

## Funções da família (security definer, `search_path=''`, execute só para `authenticated`)
- Auxiliares das policies (schema `privado`, fora da API desde a 0005; usage+execute só para `authenticated`): `privado.minha_familia()`, `privado.sou_admin_da(f)`, `privado.sou_responsavel(d)` (responsável **e** membro da família do dependente). Leem `membros` sem RLS, o que evita recursão.
- As RPCs abaixo continuam chamáveis por qualquer logado (intencional): cada uma confere papel e família por dentro.
- `criar_familia(p_nome)`: nome 1–80; falha se já estiver em família; quem cria vira admin.
- `membros_da_familia()`: `user_id, nome, papel, compartilha_perfil` da própria família.
- `criar_convite(p_email, p_papel, p_token_hash)`: só admin; e-mail normalizado; papel admin|adulto; vale 7 dias.
- `aceitar_convite(p_token)`: recebe o token cru e calcula o SHA-256 no banco; e-mail **confirmado** em `auth.users` igual ao do convite, não usado, não expirado, conta sem família; trava a linha (aceite único).
- `remover_membro(p_user)`: trava a família, confere de novo que é admin; não a si; membro da mesma família. O resto fica com o gatilho `membro_saiu`.
- `sair_da_familia()`: trava a família e apaga o próprio vínculo; o resto fica com o gatilho `membro_saiu`.
- `definir_compartilhamento(p_compartilha)`: liga/desliga o compartilhamento do próprio perfil.
- `criar_dependente(p_nome, p_nascimento)`: nome 1–120, nascimento não futuro; quem cria vira responsável.
- `adicionar_responsavel(p_dependente, p_user)`: chamador responsável; alvo da mesma família.
- `dependentes_sem_responsavel()` (0005): só para admin; `id, nome` (nunca nascimento) dos dependentes da própria família sem nenhum responsável. Não-admin recebe lista vazia.
- `assumir_dependente(p_dependente)` (0005): só admin, só órfão da própria família; trava a família, vira responsável e grava `audit_events` `assumiu_dependente`.

Gatilho `membro_saiu` (after delete em `membros`, security definer; vale para RPCs e para exclusão da conta via cascade de `auth.users`): trava a família (se ela já foi apagada, não faz nada); tira as responsabilidades de quem saiu; família vazia → apagada (dependentes e convites juntos); sem admin → o membro mais antigo vira admin. Desde a 0005 **ninguém** herda dependente órfão: ele fica sem responsável (invisível a todos) até um admin assumir por `assumir_dependente`.

## Gatilhos
- `handle_new_user` (após insert em auth.users, security definer, `search_path=''`): cria `profiles` a partir dos metadados (nome ≤120, nascimento só se data válida, aceite só se vier versão dos termos). Nunca derruba o cadastro.
- `set_atualizado_em`: atualiza a data ao alterar perfil ou dependente.
- `dependentes` (0004): recusa data de nascimento no futuro, inclusive em edição direta.

## Storage
Bucket `avatars` privado, 2 MB, só `image/webp`. Policy: cada conta lê/grava só a pasta `{auth.uid()}/`. Exibição por link assinado (1 h).

## Prova de isolamento
`tests/rls.test.ts` cria duas contas e confere que A não lê/altera dados nem fotos de B. Um segundo bloco prova o isolamento entre famílias, o compartilhamento de perfil, dependentes só para responsáveis e as recusas de convite (outro e-mail, expirado, reuso, já em família), a remoção pelo admin, a promoção de admin, os dependentes órfãos que não passam a ninguém (admin vê só o nome, assume e fica auditado), e a família apagada quando o último membro exclui a conta. Roda sozinho quando houver chaves no `.env.local`.
