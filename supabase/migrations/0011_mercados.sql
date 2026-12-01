-- E3 · M11 — Supermercados, preços e orçamento (base usada também por estoque e compras).
-- Tudo pertence à "casa": família (familia_id) ou conta sozinha (user_id). Preços são sempre manuais/da compra.
-- Quantidades em unidade-base: g, ml ou un (o app converte kg/l/dúzia na entrada).

create table public.mercados (
  id uuid primary key default gen_random_uuid(),
  familia_id uuid references public.familias (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 80),
  tipo text not null default 'mercado' check (tipo in ('mercado', 'feira', 'atacado', 'fornecedor', 'online', 'outro')),
  bairro text check (char_length(bairro) <= 80),
  criado_em timestamptz not null default now(),
  check (num_nonnulls(familia_id, user_id) = 1)
);

create table public.precos (
  id uuid primary key default gen_random_uuid(),
  familia_id uuid references public.familias (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  mercado_id uuid references public.mercados (id) on delete set null,
  chave text not null check (char_length(chave) between 1 and 120),   -- produto normalizado (lib/compras.ts)
  nome text not null check (char_length(nome) between 1 and 120),
  categoria text not null default 'outros',
  preco numeric not null check (preco >= 0 and preco < 100000),        -- valor pago pela embalagem
  quantidade numeric not null check (quantidade > 0),                  -- conteúdo da embalagem, unidade-base
  unidade text not null check (unidade in ('g', 'ml', 'un')),
  data date not null,                                                  -- data do preço (nunca exibido como oferta atual)
  origem text not null default 'manual' check (origem in ('manual', 'compra')),
  lista_item_id uuid,                                                  -- preenchido pela confirmação de compra
  criado_por uuid default auth.uid() references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  check (num_nonnulls(familia_id, user_id) = 1)
);
create index precos_chave_idx on public.precos (familia_id, user_id, chave, data desc);
create unique index precos_item_compra_uq on public.precos (lista_item_id) where lista_item_id is not null;

create table public.orcamentos (
  id uuid primary key default gen_random_uuid(),
  familia_id uuid references public.familias (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('semanal', 'mensal')),
  inicio date not null,
  valor numeric not null check (valor >= 0 and valor < 1000000),
  check (num_nonnulls(familia_id, user_id) = 1)
);
create unique index orcamentos_fam_uq on public.orcamentos (familia_id, tipo, inicio) where familia_id is not null;
create unique index orcamentos_user_uq on public.orcamentos (user_id, tipo, inicio) where user_id is not null;

alter table public.mercados enable row level security;
alter table public.precos enable row level security;
alter table public.orcamentos enable row level security;
create policy "casa" on public.mercados for all to authenticated
  using (privado.posso_casa(familia_id, user_id)) with check (privado.posso_casa(familia_id, user_id));
create policy "casa" on public.precos for all to authenticated
  using (privado.posso_casa(familia_id, user_id)) with check (privado.posso_casa(familia_id, user_id) and origem = 'manual' and lista_item_id is null);
create policy "casa" on public.orcamentos for all to authenticated
  using (privado.posso_casa(familia_id, user_id)) with check (privado.posso_casa(familia_id, user_id));

revoke all on public.mercados, public.precos, public.orcamentos from anon, authenticated;
grant select, insert, delete, update (nome, tipo, bairro) on public.mercados to authenticated;
grant select, insert, delete, update (mercado_id, nome, categoria, preco, quantidade, unidade, data) on public.precos to authenticated;
grant select, insert, delete, update (valor) on public.orcamentos to authenticated;
