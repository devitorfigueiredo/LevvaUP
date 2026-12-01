-- E3 · M10 — Lista inteligente de compras.
-- Lista individual (user_id) ou familiar (familia_id). Um produto aparece UMA vez por lista e unidade:
-- a parte manual (qtd_manual) e a parte do cardápio (qtd_cardapio) ficam separadas, então regerar
-- pelo cardápio nunca apaga nem altera o que foi adicionado à mão. Itens não carregam dado de saúde.

create table public.listas_compras (
  id uuid primary key default gen_random_uuid(),
  familia_id uuid references public.familias (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 80),
  tipo text not null default 'personalizada' check (tipo in ('semanal', 'mensal', 'personalizada')),
  inicio date,
  fim date,
  status text not null default 'aberta' check (status in ('aberta', 'concluida')),
  origem_id uuid references public.listas_compras (id) on delete set null,   -- reaproveitada de
  criado_por uuid default auth.uid() references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  check (num_nonnulls(familia_id, user_id) = 1),
  check (fim is null or inicio is null or fim >= inicio)
);
create index listas_casa_idx on public.listas_compras (familia_id, user_id, criado_em desc);

create table public.lista_itens (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references public.listas_compras (id) on delete cascade,
  chave text not null check (char_length(chave) between 1 and 120),
  nome text not null check (char_length(nome) between 1 and 120),
  alimento_id uuid references public.alimentos (id) on delete set null,
  categoria text not null default 'outros' check (categoria in
    ('carnes', 'peixes', 'hortifruti', 'laticinios', 'mercearia', 'bebidas', 'congelados',
     'suplementos', 'higiene', 'limpeza', 'domesticos', 'outros')),
  unidade text not null check (unidade in ('g', 'ml', 'un')),
  qtd_manual numeric not null default 0 check (qtd_manual >= 0),
  qtd_cardapio numeric not null default 0 check (qtd_cardapio >= 0),
  qtd_estoque numeric not null default 0 check (qtd_estoque >= 0),    -- descontado do estoque na geração
  comprado boolean not null default false,
  qtd_comprada numeric check (qtd_comprada > 0),
  preco_pago numeric check (preco_pago >= 0),
  mercado_id uuid references public.mercados (id) on delete set null,
  estoque_em timestamptz,                                              -- estoque atualizado (uma vez só)
  criado_em timestamptz not null default now(),
  unique (lista_id, chave, unidade)
);

alter table public.listas_compras enable row level security;
alter table public.lista_itens enable row level security;
create policy "casa" on public.listas_compras for all to authenticated
  using (privado.posso_casa(familia_id, user_id)) with check (privado.posso_casa(familia_id, user_id));
create policy "itens da lista" on public.lista_itens for all to authenticated
  using (exists (select 1 from public.listas_compras l where l.id = lista_id))
  with check (exists (select 1 from public.listas_compras l where l.id = lista_id));

revoke all on public.listas_compras, public.lista_itens from anon, authenticated;
grant select, insert, delete, update (nome, tipo, inicio, fim, status) on public.listas_compras to authenticated;
-- estoque_em fora: só a confirmação de compra marca.
grant select, insert (lista_id, chave, nome, alimento_id, categoria, unidade, qtd_manual, qtd_cardapio, qtd_estoque),
  delete, update (nome, categoria, qtd_manual, qtd_cardapio, qtd_estoque, comprado, qtd_comprada, preco_pago, mercado_id)
  on public.lista_itens to authenticated;

-- Confirma a compra de um item: registra quantidade e preço pagos, grava o preço no histórico e
-- dá entrada no estoque. Idempotente: a segunda chamada não soma de novo.
create function public.confirmar_compra(p_item uuid, p_qtd numeric, p_preco numeric, p_mercado uuid,
  p_local text default 'despensa', p_validade date default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  it public.lista_itens%rowtype;
  l public.listas_compras%rowtype;
  v_estoque uuid;
  v_saldo numeric;
begin
  select * into it from public.lista_itens where id = p_item for update;
  if not found then raise exception 'Item não encontrado' using errcode = '42501'; end if;
  select * into l from public.listas_compras where id = it.lista_id;
  if not privado.posso_casa(l.familia_id, l.user_id) then raise exception 'Item não encontrado' using errcode = '42501'; end if;
  if it.estoque_em is not null then
    select e.id into v_estoque from public.estoque_itens e
      where e.chave = it.chave and e.unidade = it.unidade
        and e.familia_id is not distinct from l.familia_id and e.user_id is not distinct from l.user_id
      order by e.criado_em limit 1;
    return v_estoque;  -- já confirmado: nada muda
  end if;
  if p_qtd is null or p_qtd <= 0 or p_qtd > 1000000 then raise exception 'Quantidade inválida' using errcode = '22023'; end if;
  if p_preco is not null and (p_preco < 0 or p_preco >= 100000) then raise exception 'Preço inválido' using errcode = '22023'; end if;
  if coalesce(p_local, '') not in ('geladeira', 'freezer', 'despensa') then raise exception 'Local inválido' using errcode = '22023'; end if;
  if p_mercado is not null and not exists (
    select 1 from public.mercados m where m.id = p_mercado
      and m.familia_id is not distinct from l.familia_id and m.user_id is not distinct from l.user_id) then
    raise exception 'Mercado inválido' using errcode = '22023';
  end if;

  -- Mesmo produto, unidade e local na mesma casa: soma no item existente (sem duplicar).
  select e.id into v_estoque from public.estoque_itens e
    where e.chave = it.chave and e.unidade = it.unidade and e.local = p_local
      and e.familia_id is not distinct from l.familia_id and e.user_id is not distinct from l.user_id
    order by e.criado_em limit 1 for update;
  if v_estoque is null then
    insert into public.estoque_itens (familia_id, user_id, chave, nome, alimento_id, categoria, quantidade, unidade,
      local, comprado_em, validade, preco_pago, mercado_id)
    values (l.familia_id, l.user_id, it.chave, it.nome, it.alimento_id, it.categoria, p_qtd, it.unidade,
      p_local, current_date, p_validade, p_preco, p_mercado)
    returning id into v_estoque;   -- o gatilho registra a entrada
    update public.estoque_movimentos set motivo = 'compra', lista_item_id = it.id where item_id = v_estoque;
  else
    update public.estoque_itens set quantidade = quantidade + p_qtd, comprado_em = current_date,
      validade = coalesce(p_validade, validade), preco_pago = coalesce(p_preco, preco_pago),
      mercado_id = coalesce(p_mercado, mercado_id)
      where id = v_estoque returning quantidade into v_saldo;
    insert into public.estoque_movimentos (item_id, tipo, quantidade, saldo_apos, motivo, lista_item_id)
      values (v_estoque, 'entrada', p_qtd, v_saldo, 'compra', it.id);
  end if;

  if p_preco is not null then
    insert into public.precos (familia_id, user_id, mercado_id, chave, nome, categoria, preco, quantidade, unidade, data, origem, lista_item_id)
      values (l.familia_id, l.user_id, p_mercado, it.chave, it.nome, it.categoria, p_preco, p_qtd, it.unidade, current_date, 'compra', it.id);
  end if;
  update public.lista_itens set comprado = true, qtd_comprada = p_qtd, preco_pago = p_preco,
    mercado_id = p_mercado, estoque_em = now() where id = it.id;
  return v_estoque;
end $$;

revoke execute on function public.confirmar_compra(uuid, numeric, numeric, uuid, text, date) from public, anon;
grant execute on function public.confirmar_compra(uuid, numeric, numeric, uuid, text, date) to authenticated;
