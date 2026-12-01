-- E3 · M05 — Avaliação individual + funções de acesso usadas por toda a E3.
-- "Perfil" = a própria conta (user_id) OU um dependente sob minha responsabilidade (dependente_id).
-- "Casa"   = a minha família (familia_id) OU, para quem usa sozinho, a própria conta (user_id).

create function privado.posso_perfil(u uuid, d uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (d is null and u is not null and u = auth.uid())
      or (u is null and d is not null and privado.sou_responsavel(d))
$$;

create function privado.posso_casa(f uuid, u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (u is null and f is not null and f = privado.minha_familia())
      or (f is null and u is not null and u = auth.uid())
$$;

revoke execute on function privado.posso_perfil(uuid, uuid), privado.posso_casa(uuid, uuid) from public, anon;
grant execute on function privado.posso_perfil(uuid, uuid), privado.posso_casa(uuid, uuid) to authenticated;

-- Histórico: cada envio é uma linha nova. Só as respostas são guardadas; bloqueios e alertas são
-- recalculados no app a cada leitura (lib/avaliacao.ts), então não há como "forjar" um bloqueio pelo banco.
create table public.avaliacoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  dependente_id uuid references public.dependentes (id) on delete cascade,
  respostas jsonb not null check (jsonb_typeof(respostas) = 'object' and pg_column_size(respostas) < 16384),
  criado_por uuid default auth.uid() references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  check ((user_id is null) <> (dependente_id is null))
);
create index avaliacoes_user_idx on public.avaliacoes (user_id, criado_em desc);
create index avaliacoes_dep_idx on public.avaliacoes (dependente_id, criado_em desc);

alter table public.avaliacoes enable row level security;
create policy "perfil lê" on public.avaliacoes for select to authenticated
  using (privado.posso_perfil(user_id, dependente_id));
create policy "perfil grava" on public.avaliacoes for insert to authenticated
  with check (privado.posso_perfil(user_id, dependente_id) and criado_por = auth.uid());
create policy "perfil apaga" on public.avaliacoes for delete to authenticated
  using (privado.posso_perfil(user_id, dependente_id));

revoke all on public.avaliacoes from anon, authenticated;
grant select, insert, delete on public.avaliacoes to authenticated;
