-- E3 · M09 — Geladeira, freezer e despensa. Estoque da casa (família ou conta sozinha).
-- A quantidade só muda por movimento (RPC movimentar_estoque / confirmar_compra): todo saldo tem histórico.

create table public.estoque_itens (
  id uuid primary key default gen_random_uuid(),
  familia_id uuid references public.familias (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  chave text not null check (char_length(chave) between 1 and 120),
  nome text not null check (char_length(nome) between 1 and 120),
  alimento_id uuid references public.alimentos (id) on delete set null,
  categoria text not null default 'outros',
  quantidade numeric not null default 0 check (quantidade >= 0),
  unidade text not null check (unidade in ('g', 'ml', 'un')),
  local text not null default 'despensa' check (local in ('geladeira', 'freezer', 'despensa')),
  comprado_em date,
  aberto_em date,
  validade date,
  preco_pago numeric check (preco_pago >= 0),
  mercado_id uuid references public.mercados (id) on delete set null,
  lote text check (char_length(lote) <= 40),
  estoque_minimo numeric check (estoque_minimo >= 0),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (num_nonnulls(familia_id, user_id) = 1)
);
create index estoque_casa_idx on public.estoque_itens (familia_id, user_id, chave);
create trigger estoque_atualizado_em before update on public.estoque_itens
  for each row execute function public.set_atualizado_em();

create table public.estoque_movimentos (
  id bigserial primary key,
  item_id uuid not null references public.estoque_itens (id) on delete cascade,
  tipo text not null check (tipo in ('entrada', 'saida', 'ajuste')),
  quantidade numeric not null,         -- entrada/saída: quanto; ajuste: novo saldo
  saldo_apos numeric not null check (saldo_apos >= 0),
  motivo text check (char_length(motivo) <= 120),
  lista_item_id uuid,
  criado_por uuid default auth.uid(),
  criado_em timestamptz not null default now()
);
create index estoque_mov_item_idx on public.estoque_movimentos (item_id, criado_em desc);

alter table public.estoque_itens enable row level security;
alter table public.estoque_movimentos enable row level security;
create policy "casa" on public.estoque_itens for all to authenticated
  using (privado.posso_casa(familia_id, user_id)) with check (privado.posso_casa(familia_id, user_id));
create policy "casa lê movimentos" on public.estoque_movimentos for select to authenticated
  using (exists (select 1 from public.estoque_itens i where i.id = item_id));

revoke all on public.estoque_itens, public.estoque_movimentos from anon, authenticated;
grant select, insert, delete on public.estoque_itens to authenticated;
-- quantidade fora da lista: só por movimento.
grant update (nome, categoria, local, comprado_em, aberto_em, validade, preco_pago, mercado_id, lote, estoque_minimo)
  on public.estoque_itens to authenticated;
grant select on public.estoque_movimentos to authenticated;

-- Entrada inicial registrada como movimento.
create function privado.estoque_entrada_inicial() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.estoque_movimentos (item_id, tipo, quantidade, saldo_apos, motivo)
    values (new.id, 'entrada', new.quantidade, new.quantidade, 'cadastro');
  return new;
end $$;
create trigger estoque_entrada_inicial after insert on public.estoque_itens
  for each row execute function privado.estoque_entrada_inicial();

create function public.movimentar_estoque(p_item uuid, p_tipo text, p_qtd numeric, p_motivo text default null)
returns numeric
language plpgsql security definer set search_path = '' as $$
declare
  v public.estoque_itens%rowtype;
  v_saldo numeric;
begin
  select * into v from public.estoque_itens where id = p_item for update;
  if not found or not privado.posso_casa(v.familia_id, v.user_id) then
    raise exception 'Item não encontrado' using errcode = '42501';
  end if;
  if p_qtd is null or p_qtd < 0 or p_qtd > 1000000 then raise exception 'Quantidade inválida' using errcode = '22023'; end if;
  v_saldo := case p_tipo
    when 'entrada' then v.quantidade + p_qtd
    when 'saida' then v.quantidade - p_qtd
    when 'ajuste' then p_qtd
    else null end;
  if v_saldo is null then raise exception 'Tipo inválido' using errcode = '22023'; end if;
  if v_saldo < 0 then raise exception 'Saída maior que o estoque' using errcode = '22023'; end if;
  update public.estoque_itens set quantidade = v_saldo where id = p_item;
  insert into public.estoque_movimentos (item_id, tipo, quantidade, saldo_apos, motivo)
    values (p_item, p_tipo, p_qtd, v_saldo, left(btrim(coalesce(p_motivo, '')), 120));
  return v_saldo;
end $$;

revoke execute on function public.movimentar_estoque(uuid, text, numeric, text) from public, anon;
grant execute on function public.movimentar_estoque(uuid, text, numeric, text) to authenticated;
revoke execute on function privado.estoque_entrada_inicial() from public, anon, authenticated;
