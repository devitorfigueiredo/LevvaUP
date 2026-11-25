-- Fase 1: perfis, identidade privada, papéis, auditoria, RLS e bucket de fotos.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  foto_path text,
  nascimento date,
  altura_cm int check (altura_cm between 50 and 260),
  peso_kg numeric(5,1) check (peso_kg between 20 and 400),
  objetivo text check (objetivo in ('manutencao','condicionamento','forca','mobilidade','habitos','sono','perda_peso_moderada')),
  termos_versao text,
  aceite_termos_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.identities_private (
  id uuid primary key references auth.users (id) on delete cascade,
  cpf_hash text unique not null
);

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  papel text not null check (papel in ('admin')),
  primary key (user_id, papel)
);

-- Sem FK: o registro sobrevive à exclusão da conta.
create table public.audit_events (
  id bigserial primary key,
  user_id uuid,
  tipo text not null,
  criado_em timestamptz not null default now()
);

alter table public.profiles enable row level security;
create policy "dono lê" on public.profiles for select using (auth.uid() = id);
create policy "dono altera" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
-- Sem policy de insert/delete: só o trigger insere; a exclusão vem do cascade.

grant select, update on public.profiles to authenticated;
grant select on public.user_roles to authenticated;

alter table public.identities_private enable row level security;  -- sem policies: só service role
alter table public.user_roles enable row level security;
create policy "vê o próprio papel" on public.user_roles for select using (auth.uid() = user_id);
alter table public.audit_events enable row level security;        -- sem policies

-- Cria o perfil no cadastro. Metadado inválido nunca pode derrubar o signup.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_nasc date;
  v_termos text := nullif(meta ->> 'termos_versao', '');
begin
  begin
    if meta ->> 'nascimento' ~ '^\d{4}-\d{2}-\d{2}$' then
      v_nasc := (meta ->> 'nascimento')::date;
    end if;
  exception when others then
    v_nasc := null;
  end;

  insert into public.profiles (id, nome, nascimento, termos_versao, aceite_termos_em)
  values (
    new.id,
    -- left(...,120): respeita o check nome_tamanho (0002) sem derrubar o signup com nome longo do Google
    left(coalesce(nullif(meta ->> 'nome', ''), nullif(meta ->> 'full_name', ''), split_part(coalesce(new.email, ''), '@', 1)), 120),
    v_nasc,
    v_termos,
    case when v_termos is not null then now() end
  );
  return new;
end $$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.set_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

create trigger profiles_atualizado_em before update on public.profiles
  for each row execute function public.set_atualizado_em();

-- Bucket privado de fotos: 2 MB, só webp, pasta = id do dono.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('avatars', 'avatars', false, 2097152, array['image/webp']);

create policy "avatar do dono" on storage.objects for all
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
