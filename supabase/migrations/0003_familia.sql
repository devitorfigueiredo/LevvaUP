-- Etapa 01: família, convites e dependentes. Escrita só por RPC (security definer); leitura por RLS.

create table public.familias (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 80),
  criado_por uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now()
);

-- user_id unique: uma conta pertence a no máximo uma família.
create table public.membros (
  familia_id uuid not null references public.familias (id) on delete cascade,
  user_id uuid not null unique references auth.users (id) on delete cascade,
  papel text not null check (papel in ('admin', 'adulto')),
  compartilha_perfil boolean not null default false,
  entrou_em timestamptz not null default now(),
  primary key (familia_id, user_id)
);

-- Token só como SHA-256 hex; o token em si vive apenas no link.
create table public.convites (
  id uuid primary key default gen_random_uuid(),
  familia_id uuid not null references public.familias (id) on delete cascade,
  email text not null check (email = lower(btrim(email)) and char_length(email) between 3 and 254),
  papel text not null check (papel in ('admin', 'adulto')),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  criado_por uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '7 days',
  aceito_em timestamptz,
  aceito_por uuid references auth.users (id) on delete set null
);
create index convites_familia_idx on public.convites (familia_id);

create table public.dependentes (
  id uuid primary key default gen_random_uuid(),
  familia_id uuid not null references public.familias (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  nascimento date not null,
  criado_por uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index dependentes_familia_idx on public.dependentes (familia_id);

create trigger dependentes_atualizado_em before update on public.dependentes
  for each row execute function public.set_atualizado_em();

create table public.dependente_responsaveis (
  dependente_id uuid not null references public.dependentes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (dependente_id, user_id)
);
create index dependente_responsaveis_user_idx on public.dependente_responsaveis (user_id);

-- Funções auxiliares das policies. Security definer: leem membros sem passar pela RLS (evita recursão).
create function public.minha_familia() returns uuid
language sql stable security definer set search_path = '' as $$
  select m.familia_id from public.membros m where m.user_id = auth.uid()
$$;

create function public.sou_admin_da(f uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.membros m
    where m.familia_id = sou_admin_da.f and m.user_id = auth.uid() and m.papel = 'admin'
  )
$$;

-- Responsável E ainda membro da família do dependente.
create function public.sou_responsavel(d uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.dependente_responsaveis r
    join public.dependentes dep on dep.id = r.dependente_id
    where r.dependente_id = sou_responsavel.d
      and r.user_id = auth.uid()
      and dep.familia_id = public.minha_familia()
  )
$$;

-- RLS
alter table public.familias enable row level security;
alter table public.membros enable row level security;
alter table public.convites enable row level security;
alter table public.dependentes enable row level security;
alter table public.dependente_responsaveis enable row level security;

create policy "membro vê a família" on public.familias for select to authenticated
  using (id = (select public.minha_familia()));
create policy "admin renomeia" on public.familias for update to authenticated
  using (public.sou_admin_da(id)) with check (public.sou_admin_da(id));

create policy "vê membros da própria família" on public.membros for select to authenticated
  using (familia_id = (select public.minha_familia()));

create policy "admin vê convites" on public.convites for select to authenticated
  using (public.sou_admin_da(familia_id));
create policy "admin cancela convite" on public.convites for delete to authenticated
  using (public.sou_admin_da(familia_id));

create policy "responsável vê" on public.dependentes for select to authenticated
  using (public.sou_responsavel(id));
create policy "responsável altera" on public.dependentes for update to authenticated
  using (public.sou_responsavel(id)) with check (public.sou_responsavel(id));
create policy "responsável apaga" on public.dependentes for delete to authenticated
  using (public.sou_responsavel(id));

create policy "responsável vê responsáveis" on public.dependente_responsaveis for select to authenticated
  using (public.sou_responsavel(dependente_id));

-- Perfil de outro adulto só com compartilhamento ligado pelo dono (a subconsulta passa pela RLS de membros).
create policy "família lê perfil compartilhado" on public.profiles for select to authenticated
  using (exists (
    select 1 from public.membros m
    where m.user_id = profiles.id and m.compartilha_perfil and m.familia_id = (select public.minha_familia())
  ));

-- Grants explícitos (o Supabase dá tudo a anon/authenticated por padrão). Sem insert direto.
revoke all on public.familias, public.membros, public.convites, public.dependentes, public.dependente_responsaveis
  from anon, authenticated;
grant select, update (nome) on public.familias to authenticated;
grant select on public.membros to authenticated;
grant select, delete on public.convites to authenticated;
grant select, update (nome, nascimento), delete on public.dependentes to authenticated;
grant select on public.dependente_responsaveis to authenticated;

-- RPCs
create function public.criar_familia(p_nome text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_nome text := btrim(coalesce(p_nome, ''));
  v_id uuid;
begin
  if v_uid is null then raise exception 'Não autenticado' using errcode = '42501'; end if;
  if char_length(v_nome) not between 1 and 80 then
    raise exception 'O nome da família deve ter de 1 a 80 caracteres' using errcode = '22023';
  end if;
  if exists (select 1 from public.membros m where m.user_id = v_uid) then
    raise exception 'Você já está em uma família' using errcode = 'P0001';
  end if;
  insert into public.familias (nome, criado_por) values (v_nome, v_uid) returning id into v_id;
  insert into public.membros (familia_id, user_id, papel) values (v_id, v_uid, 'admin');
  return v_id;
end $$;

-- Só nome e papel (e se compartilha); perfil completo segue a RLS de profiles.
create function public.membros_da_familia()
returns table (user_id uuid, nome text, papel text, compartilha_perfil boolean)
language sql stable security definer set search_path = '' as $$
  select m.user_id, p.nome, m.papel, m.compartilha_perfil
  from public.membros m
  join public.profiles p on p.id = m.user_id
  where m.familia_id = public.minha_familia()
  order by m.entrou_em, m.user_id
$$;

create function public.criar_convite(p_email text, p_papel text, p_token_hash text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_familia uuid := public.minha_familia();
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_id uuid;
begin
  if v_familia is null or not public.sou_admin_da(v_familia) then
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

-- Recebe o token cru e calcula o hash aqui; e-mail vem de auth.users (confirmado), não do JWT.
create function public.aceitar_convite(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_conv public.convites%rowtype;
begin
  if v_uid is null then raise exception 'Não autenticado' using errcode = '42501'; end if;
  select lower(btrim(u.email)) into v_email from auth.users u
    where u.id = v_uid and u.email_confirmed_at is not null;
  if v_email is null then raise exception 'Confirme seu e-mail antes de aceitar o convite' using errcode = '42501'; end if;
  -- for update: dois aceites simultâneos do mesmo link não criam dois vínculos.
  select * into v_conv from public.convites c
    where c.token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
    for update;
  if not found then raise exception 'Convite inválido' using errcode = 'P0001'; end if;
  if v_conv.email <> v_email then raise exception 'Este convite é para outro e-mail' using errcode = '42501'; end if;
  if v_conv.aceito_em is not null then raise exception 'Este convite já foi usado' using errcode = 'P0001'; end if;
  if v_conv.expira_em <= now() then raise exception 'Este convite expirou' using errcode = 'P0001'; end if;
  if exists (select 1 from public.membros m where m.user_id = v_uid) then
    raise exception 'Você já está em uma família' using errcode = 'P0001';
  end if;
  insert into public.membros (familia_id, user_id, papel) values (v_conv.familia_id, v_uid, v_conv.papel);
  update public.convites c set aceito_em = now(), aceito_por = v_uid where c.id = v_conv.id;
  return v_conv.familia_id;
end $$;

create function public.remover_membro(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_familia uuid := public.minha_familia();
begin
  if v_familia is null then
    raise exception 'Só o administrador da família pode remover membros' using errcode = '42501';
  end if;
  perform 1 from public.familias f where f.id = v_familia for update;
  -- Rechecagem depois da trava: o papel pode ter mudado enquanto esperava.
  if not public.sou_admin_da(v_familia) then
    raise exception 'Só o administrador da família pode remover membros' using errcode = '42501';
  end if;
  if p_user = v_uid then raise exception 'Para sair, use "Sair da família"' using errcode = 'P0001'; end if;
  delete from public.membros m where m.familia_id = v_familia and m.user_id = p_user;
  if not found then raise exception 'Membro não encontrado' using errcode = 'P0001'; end if;
end $$;

-- O gatilho membro_saiu promove admin, repassa dependentes órfãos ou apaga a família vazia.
create function public.sair_da_familia() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_familia uuid := public.minha_familia();
begin
  if v_familia is null then raise exception 'Você não está em uma família' using errcode = 'P0001'; end if;
  -- Mesma ordem de trava que remover_membro (família, depois membro): evita deadlock entre os dois.
  perform 1 from public.familias f where f.id = v_familia for update;
  delete from public.membros m where m.user_id = auth.uid() and m.familia_id = v_familia;
  if not found then raise exception 'Você não está em uma família' using errcode = 'P0001'; end if;
end $$;

-- Roda em toda saída: RPCs e exclusão da conta (cascade de auth.users → membros).
create function public.membro_saiu() returns trigger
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
  -- Dependente sem responsável passa aos admins (depois da promoção acima).
  insert into public.dependente_responsaveis (dependente_id, user_id)
    select dep.id, m.user_id
    from public.dependentes dep
    join public.membros m on m.familia_id = dep.familia_id and m.papel = 'admin'
    where dep.familia_id = old.familia_id
      and not exists (select 1 from public.dependente_responsaveis r where r.dependente_id = dep.id)
    on conflict do nothing;
  return null;
end $$;

revoke execute on function public.membro_saiu() from public, anon, authenticated;

create trigger membros_saida after delete on public.membros
  for each row execute function public.membro_saiu();

create function public.definir_compartilhamento(p_compartilha boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.membros m set compartilha_perfil = coalesce(p_compartilha, false) where m.user_id = auth.uid();
  if not found then raise exception 'Você não está em uma família' using errcode = 'P0001'; end if;
end $$;

create function public.criar_dependente(p_nome text, p_nascimento date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_familia uuid := public.minha_familia();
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

create function public.adicionar_responsavel(p_dependente uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_responsavel(p_dependente) then
    raise exception 'Só um responsável pode adicionar outro' using errcode = '42501';
  end if;
  if not exists (select 1 from public.membros m where m.user_id = p_user and m.familia_id = public.minha_familia()) then
    raise exception 'A pessoa precisa ser da família' using errcode = 'P0001';
  end if;
  insert into public.dependente_responsaveis (dependente_id, user_id) values (p_dependente, p_user)
    on conflict do nothing;
end $$;

revoke execute on function
  public.minha_familia(), public.sou_admin_da(uuid), public.sou_responsavel(uuid),
  public.criar_familia(text), public.membros_da_familia(), public.criar_convite(text, text, text),
  public.aceitar_convite(text), public.remover_membro(uuid), public.sair_da_familia(),
  public.definir_compartilhamento(boolean), public.criar_dependente(text, date),
  public.adicionar_responsavel(uuid, uuid)
  from public, anon;
grant execute on function
  public.minha_familia(), public.sou_admin_da(uuid), public.sou_responsavel(uuid),
  public.criar_familia(text), public.membros_da_familia(), public.criar_convite(text, text, text),
  public.aceitar_convite(text), public.remover_membro(uuid), public.sair_da_familia(),
  public.definir_compartilhamento(boolean), public.criar_dependente(text, date),
  public.adicionar_responsavel(uuid, uuid)
  to authenticated;
