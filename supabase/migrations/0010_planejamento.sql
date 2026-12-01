-- E3 · M08 — Planejamento alimentar. Cada linha é uma refeição planejada de um perfil (conta ou dependente)
-- ou uma refeição compartilhada da família (familia_id). Registrar "feita" = feita_em preenchido.

create table public.refeicoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  dependente_id uuid references public.dependentes (id) on delete cascade,
  familia_id uuid references public.familias (id) on delete cascade,
  data date not null,
  momento text not null check (momento in ('cafe', 'lanche_manha', 'almoco', 'lanche_tarde', 'jantar', 'ceia', 'sobremesa')),
  horario time,
  receita_id uuid references public.receitas (id) on delete set null,
  alimento_id uuid references public.alimentos (id) on delete set null,
  descricao text check (char_length(descricao) <= 200),        -- refeição personalizada (texto livre)
  porcoes numeric check (porcoes > 0 and porcoes <= 50),        -- para receita
  gramas numeric check (gramas > 0 and gramas <= 5000),         -- para alimento
  origem text not null default 'manual' check (origem in ('manual', 'gerado')),
  feita_em timestamptz,
  observacao text check (char_length(observacao) <= 300),
  criado_por uuid default auth.uid() references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (num_nonnulls(user_id, dependente_id, familia_id) = 1),
  check (num_nonnulls(receita_id, alimento_id, descricao) >= 1)
);
create index refeicoes_user_idx on public.refeicoes (user_id, data);
create index refeicoes_dep_idx on public.refeicoes (dependente_id, data);
create index refeicoes_fam_idx on public.refeicoes (familia_id, data);
create trigger refeicoes_atualizado_em before update on public.refeicoes
  for each row execute function public.set_atualizado_em();

alter table public.refeicoes enable row level security;
-- Perfil: dono/responsável. Família: qualquer membro (refeição comum não carrega dado de saúde).
create policy "dono ou família" on public.refeicoes for all to authenticated
  using (case when familia_id is not null then privado.posso_casa(familia_id, null)
              else privado.posso_perfil(user_id, dependente_id) end)
  with check (case when familia_id is not null then privado.posso_casa(familia_id, null)
                   else privado.posso_perfil(user_id, dependente_id) end);

revoke all on public.refeicoes from anon, authenticated;
grant select, insert, delete on public.refeicoes to authenticated;
grant update (data, momento, horario, receita_id, alimento_id, descricao, porcoes, gramas, feita_em, observacao)
  on public.refeicoes to authenticated;
