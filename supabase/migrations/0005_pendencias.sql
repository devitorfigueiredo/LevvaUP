-- E2 / pendências da E1: limite de tentativas persistente, helpers das policies fora da API,
-- dependente órfão sem acesso automático (admin assume por ação explícita, auditada).

-- 1. Limite de tentativas (cadastro/login). Só o servidor (service_role) usa; RLS sem policies.
create table public.tentativas_acesso (
  chave text not null check (char_length(chave) between 1 and 200),
  criado_em timestamptz not null default now()
);
create index tentativas_acesso_chave_idx on public.tentativas_acesso (chave, criado_em);
create index tentativas_acesso_criado_idx on public.tentativas_acesso (criado_em);
alter table public.tentativas_acesso enable row level security;
revoke all on public.tentativas_acesso from public, anon, authenticated;

-- true = permitido (e registrado); false = estourou o limite na janela.
create function public.registrar_tentativa(p_chave text, p_max int, p_janela_s int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_n int;
begin
  if coalesce(char_length(p_chave), 0) not between 1 and 200
     or coalesce(p_max, 0) < 1 or coalesce(p_janela_s, 0) not between 1 and 86400 then
    raise exception 'Parâmetros inválidos' using errcode = '22023';
  end if;
  -- Serializa chamadas da mesma chave: duas requisições simultâneas não passam juntas do limite.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_chave, 0));
  -- Nenhuma janela passa de 1 dia: linhas mais velhas de qualquer chave podem sair.
  delete from public.tentativas_acesso t where t.criado_em <= now() - interval '1 day';
  delete from public.tentativas_acesso t
    where t.chave = p_chave and t.criado_em <= now() - pg_catalog.make_interval(secs => p_janela_s);
  select count(*) into v_n from public.tentativas_acesso t where t.chave = p_chave;
  if v_n >= p_max then return false; end if;
  insert into public.tentativas_acesso (chave) values (p_chave);
  return true;
end $$;

revoke execute on function public.registrar_tentativa(text, int, int) from public, anon, authenticated;
grant execute on function public.registrar_tentativa(text, int, int) to service_role;

-- 2. Helpers das policies no schema privado (não exposto pela API; só usage+execute para authenticated).
create schema privado;
revoke all on schema privado from public;
grant usage on schema privado to authenticated;

create function privado.minha_familia() returns uuid
language sql stable security definer set search_path = '' as $$
  select m.familia_id from public.membros m where m.user_id = auth.uid()
$$;

create function privado.sou_admin_da(f uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.membros m
    where m.familia_id = sou_admin_da.f and m.user_id = auth.uid() and m.papel = 'admin'
  )
$$;

-- Responsável E ainda membro da família do dependente.
create function privado.sou_responsavel(d uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.dependente_responsaveis r
    join public.dependentes dep on dep.id = r.dependente_id
    where r.dependente_id = sou_responsavel.d
      and r.user_id = auth.uid()
      and dep.familia_id = privado.minha_familia()
  )
$$;

revoke execute on function privado.minha_familia(), privado.sou_admin_da(uuid), privado.sou_responsavel(uuid)
  from public, anon;
grant execute on function privado.minha_familia(), privado.sou_admin_da(uuid), privado.sou_responsavel(uuid)
  to authenticated;

-- Policies passam a usar privado.* (mesma lógica de 0003).
alter policy "membro vê a família" on public.familias
  using (id = (select privado.minha_familia()));
alter policy "admin renomeia" on public.familias
  using (privado.sou_admin_da(id)) with check (privado.sou_admin_da(id));
alter policy "vê membros da própria família" on public.membros
  using (familia_id = (select privado.minha_familia()));
alter policy "admin vê convites" on public.convites
  using (privado.sou_admin_da(familia_id));
alter policy "admin cancela convite" on public.convites
  using (privado.sou_admin_da(familia_id));
alter policy "responsável vê" on public.dependentes
  using (privado.sou_responsavel(id));
alter policy "responsável altera" on public.dependentes
  using (privado.sou_responsavel(id)) with check (privado.sou_responsavel(id));
alter policy "responsável apaga" on public.dependentes
  using (privado.sou_responsavel(id));
alter policy "responsável vê responsáveis" on public.dependente_responsaveis
  using (privado.sou_responsavel(dependente_id));
alter policy "família lê perfil compartilhado" on public.profiles
  using (exists (
    select 1 from public.membros m
    where m.user_id = profiles.id and m.compartilha_perfil and m.familia_id = (select privado.minha_familia())
  ));

-- RPCs que chamavam os helpers públicos (corpos iguais a 0003, só o schema muda). Grants são mantidos.
create or replace function public.membros_da_familia()
returns table (user_id uuid, nome text, papel text, compartilha_perfil boolean)
language sql stable security definer set search_path = '' as $$
  select m.user_id, p.nome, m.papel, m.compartilha_perfil
  from public.membros m
  join public.profiles p on p.id = m.user_id
  where m.familia_id = privado.minha_familia()
  order by m.entrou_em, m.user_id
$$;

create or replace function public.criar_convite(p_email text, p_papel text, p_token_hash text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_familia uuid := privado.minha_familia();
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_id uuid;
begin
  if v_familia is null or not privado.sou_admin_da(v_familia) then
    raise exception 'Só o administrador da família pode convidar' using errcode = '42501';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254 then
    raise exception 'E-mail inválido' using errcode = '22023';
  end if;
  if coalesce(p_papel, '') not in ('admin', 'adulto') then
    raise exception 'Papel inválido' using errcode = '22023';
  end if;
  if coalesce(p_token_hash, '') !~ '^[0-9a-f]{64}$' then
    raise exception 'Token inválido' using errcode = '22023';
  end if;
  insert into public.convites (familia_id, email, papel, token_hash, criado_por)
    values (v_familia, v_email, p_papel, p_token_hash, v_uid)
    returning id into v_id;
  return v_id;
end $$;

create or replace function public.remover_membro(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_familia uuid := privado.minha_familia();
begin
  if v_familia is null then
    raise exception 'Só o administrador da família pode remover membros' using errcode = '42501';
  end if;
  perform 1 from public.familias f where f.id = v_familia for update;
  -- Rechecagem depois da trava: o papel pode ter mudado enquanto esperava.
  if not privado.sou_admin_da(v_familia) then
    raise exception 'Só o administrador da família pode remover membros' using errcode = '42501';
  end if;
  if p_user = v_uid then raise exception 'Para sair, use "Sair da família"' using errcode = 'P0001'; end if;
  delete from public.membros m where m.familia_id = v_familia and m.user_id = p_user;
  if not found then raise exception 'Membro não encontrado' using errcode = 'P0001'; end if;
end $$;

-- O gatilho membro_saiu promove admin ou apaga a família vazia; dependentes órfãos ficam sem responsável.
create or replace function public.sair_da_familia() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_familia uuid := privado.minha_familia();
begin
  if v_familia is null then raise exception 'Você não está em uma família' using errcode = 'P0001'; end if;
  -- Mesma ordem de trava que remover_membro (família, depois membro): evita deadlock entre os dois.
  perform 1 from public.familias f where f.id = v_familia for update;
  delete from public.membros m where m.user_id = auth.uid() and m.familia_id = v_familia;
  if not found then raise exception 'Você não está em uma família' using errcode = 'P0001'; end if;
end $$;

create or replace function public.criar_dependente(p_nome text, p_nascimento date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_familia uuid := privado.minha_familia();
  v_nome text := btrim(coalesce(p_nome, ''));
  v_id uuid;
begin
  if v_familia is null then raise exception 'Você não está em uma família' using errcode = 'P0001'; end if;
  if char_length(v_nome) not between 1 and 120 then
    raise exception 'O nome deve ter de 1 a 120 caracteres' using errcode = '22023';
  end if;
  if p_nascimento is null or p_nascimento > current_date then
    raise exception 'Data de nascimento inválida' using errcode = '22023';
  end if;
  insert into public.dependentes (familia_id, nome, nascimento, criado_por)
    values (v_familia, v_nome, p_nascimento, v_uid) returning id into v_id;
  insert into public.dependente_responsaveis (dependente_id, user_id) values (v_id, v_uid);
  return v_id;
end $$;

create or replace function public.adicionar_responsavel(p_dependente uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.sou_responsavel(p_dependente) then
    raise exception 'Só um responsável pode adicionar outro' using errcode = '42501';
  end if;
  if not exists (select 1 from public.membros m where m.user_id = p_user and m.familia_id = privado.minha_familia()) then
    raise exception 'A pessoa precisa ser da família' using errcode = 'P0001';
  end if;
  insert into public.dependente_responsaveis (dependente_id, user_id) values (p_dependente, p_user)
    on conflict do nothing;
end $$;

-- Sem dependências restantes: o drop falha (e a migração inteira volta) se alguma policy ainda usar os públicos.
drop function public.sou_responsavel(uuid);
drop function public.sou_admin_da(uuid);
drop function public.minha_familia();

-- 3. Saída de membro: ninguém recebe dependente órfão automaticamente (o bloco de repasse aos admins saiu).
create or replace function public.membro_saiu() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Trava a família: saídas simultâneas não deixam a família sem admin.
  perform 1 from public.familias f where f.id = old.familia_id for update;
  if not found then return null; end if; -- família já apagada (cascade de familias → membros)
  delete from public.dependente_responsaveis r using public.dependentes dep
    where dep.id = r.dependente_id and dep.familia_id = old.familia_id and r.user_id = old.user_id;
  if not exists (select 1 from public.membros m where m.familia_id = old.familia_id) then
    delete from public.familias f where f.id = old.familia_id; -- cascade: dependentes e convites
    return null;
  end if;
  if not exists (select 1 from public.membros m where m.familia_id = old.familia_id and m.papel = 'admin') then
    update public.membros m set papel = 'admin'
      where m.familia_id = old.familia_id
        and m.user_id = (select m2.user_id from public.membros m2 where m2.familia_id = old.familia_id
                         order by m2.entrou_em, m2.user_id limit 1);
  end if;
  return null;
end $$;

-- Admin vê só id e nome dos órfãos da própria família (nunca nascimento); não-admin recebe lista vazia.
create function public.dependentes_sem_responsavel() returns table (id uuid, nome text)
language sql stable security definer set search_path = '' as $$
  select dep.id, dep.nome
  from public.dependentes dep
  where dep.familia_id = privado.minha_familia()
    and privado.sou_admin_da(dep.familia_id)
    and not exists (select 1 from public.dependente_responsaveis r where r.dependente_id = dep.id)
  order by dep.nome, dep.id
$$;

create function public.assumir_dependente(p_dependente uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_familia uuid := privado.minha_familia();
begin
  if v_familia is null then
    raise exception 'Só o administrador da família pode assumir a responsabilidade' using errcode = '42501';
  end if;
  -- Mesma trava de membro_saiu: dois admins assumindo juntos não viram dois responsáveis por engano.
  perform 1 from public.familias f where f.id = v_familia for update;
  if not privado.sou_admin_da(v_familia) then
    raise exception 'Só o administrador da família pode assumir a responsabilidade' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.dependentes dep
    where dep.id = p_dependente and dep.familia_id = v_familia
      and not exists (select 1 from public.dependente_responsaveis r where r.dependente_id = dep.id)
  ) then
    raise exception 'Dependente não encontrado ou já tem responsável' using errcode = 'P0001';
  end if;
  insert into public.dependente_responsaveis (dependente_id, user_id) values (p_dependente, v_uid);
  insert into public.audit_events (user_id, tipo) values (v_uid, 'assumiu_dependente');
end $$;

revoke execute on function public.dependentes_sem_responsavel(), public.assumir_dependente(uuid) from public, anon;
grant execute on function public.dependentes_sem_responsavel(), public.assumir_dependente(uuid) to authenticated;

-- 4. Função do Supabase (pode não existir neste projeto).
do $$
begin
  if exists (
    select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'rls_auto_enable' and p.pronargs = 0
  ) then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon';
  end if;
end $$;
