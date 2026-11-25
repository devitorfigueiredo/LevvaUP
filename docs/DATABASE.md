# DATABASE — Vida em Família

Supabase (Postgres 17). Migrações em `supabase/migrations/`, **ainda não aplicadas** (projeto Supabase a criar).

| Migração | Conteúdo |
|---|---|
| `0001_fase1.sql` | Tabelas, RLS, gatilhos, bucket `avatars` |
| `0002_nome_limite.sql` | `check (char_length(nome) <= 120)` em `profiles` |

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

RLS: dono lê e altera a própria linha. Sem insert/delete pelo usuário.

### identities_private
`id` uuid PK → auth.users (apaga junto), `cpf_hash` text unique. RLS ligada **sem** policies: só o servidor (chave service) acessa.

### user_roles
`user_id`, `papel` ('admin'). RLS: usuário só vê o próprio papel; ninguém grava pelo app. Ser admin não dá acesso a `profiles`.

### audit_events
`id`, `user_id` (sem FK, sobrevive à exclusão), `tipo` ('cadastro', 'exportacao', 'exclusao'), `criado_em`. Só servidor. Sem dados clínicos nem CPF.

## Gatilhos
- `handle_new_user` (após insert em auth.users, security definer, `search_path=''`): cria `profiles` a partir dos metadados (nome ≤120, nascimento só se data válida, aceite só se vier versão dos termos). Nunca derruba o cadastro.
- `set_atualizado_em`: atualiza a data ao alterar perfil.

## Storage
Bucket `avatars` privado, 2 MB, só `image/webp`. Policy: cada conta lê/grava só a pasta `{auth.uid()}/`. Exibição por link assinado (1 h).

## Prova de isolamento
`tests/rls.test.ts` cria duas contas e confere que A não lê/altera dados nem fotos de B. Roda sozinho quando houver chaves no `.env.local`.
