-- E2: banco de conteúdo (alimentos, receitas, exercícios, mídia, artigos) com papel `conteudo`,
-- fluxo rascunho → revisao → publicado → arquivado, versões por gatilho e bucket `conteudo`.
-- Logados leem só `publicado` (tabelas de referência: tudo); só o papel `conteudo` lê o resto e grava.

-- 1. Papel de administrador de conteúdo (separado do admin da família). Concedido por SQL:
--    insert into public.user_roles (user_id, papel) values ('<uuid>', 'conteudo');
do $$
declare r record;
begin
  for r in
    select c.conname from pg_catalog.pg_constraint c
    where c.conrelid = 'public.user_roles'::regclass and c.contype = 'c'
      and pg_catalog.pg_get_constraintdef(c.oid) like '%papel%'
  loop
    execute pg_catalog.format('alter table public.user_roles drop constraint %I', r.conname);
  end loop;
end $$;
alter table public.user_roles add constraint user_roles_papel_check check (papel in ('admin', 'conteudo'));

create function privado.sou_conteudo() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles r where r.user_id = auth.uid() and r.papel = 'conteudo')
$$;
revoke execute on function privado.sou_conteudo() from public, anon;
grant execute on function privado.sou_conteudo() to authenticated;

-- 2. Tabelas de referência (sem status: todo logado lê).
create table public.fontes (
  id uuid primary key default gen_random_uuid(),
  sigla text not null unique check (char_length(sigla) between 1 and 20),
  nome text not null check (char_length(nome) between 1 and 300),
  url text,
  licenca text,
  observacao text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.categorias (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('alimento', 'receita', 'exercicio', 'midia', 'artigo')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nome text not null check (char_length(nome) between 1 and 80),
  ordem int not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (tipo, slug)
);

create table public.grupos_musculares (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (char_length(nome) between 1 and 80),
  ordem int not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.equipamentos (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (char_length(nome) between 1 and 80),
  ordem int not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- 3. Conteúdo com fluxo de revisão. Colunas de status/revisão entram pelo laço do item 4.
create table public.midias (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('imagem', 'video', 'animacao')),
  caminho text not null unique check (char_length(caminho) between 1 and 300), -- objeto no bucket `conteudo`
  descricao_alt text not null check (char_length(descricao_alt) between 1 and 300),
  origem text,
  licenca text,
  credito text,
  categoria_id uuid references public.categorias (id) on delete set null
);

-- Valores por 100 g de parte comestível; null = indisponível. Traços (Tr) gravados como 0 e listados em `tracos`.
create table public.alimentos (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 200),
  categoria_id uuid not null references public.categorias (id),
  fonte_id uuid references public.fontes (id),
  fonte_ref text,                             -- código na fonte (TACO: número do alimento)
  estado text,
  preparo text,
  porcao_ref_g numeric not null default 100 check (porcao_ref_g > 0),
  energia_kcal numeric check (energia_kcal >= 0),
  proteina_g numeric check (proteina_g >= 0),
  lipidio_g numeric check (lipidio_g >= 0),
  carboidrato_g numeric,                      -- sem check: a TACO calcula por diferença e traz 4 valores negativos
  fibra_g numeric check (fibra_g >= 0),
  sodio_mg numeric check (sodio_mg >= 0),
  outros_nutrientes jsonb not null default '{}' check (jsonb_typeof(outros_nutrientes) = 'object'),
  tracos text[] not null default '{}',
  descricao text,
  conservacao text,
  unidade_comercial text,
  alergenicos text[],                         -- null = indisponível
  midia_id uuid references public.midias (id) on delete set null,
  unique (fonte_id, fonte_ref)
);

create table public.substituicoes (
  id uuid primary key default gen_random_uuid(),
  alimento_id uuid not null references public.alimentos (id) on delete cascade,
  substituto_id uuid not null references public.alimentos (id) on delete cascade,
  observacao text,
  check (alimento_id <> substituto_id),
  unique (alimento_id, substituto_id)
);

create table public.receitas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 1 and 200),
  categoria_id uuid references public.categorias (id) on delete set null,
  descricao text,
  porcoes int not null check (porcoes between 1 and 100),
  tempo_preparo_min int check (tempo_preparo_min between 0 and 1440),
  modo_preparo text[],
  midia_id uuid references public.midias (id) on delete set null
);

create table public.receita_itens (
  id uuid primary key default gen_random_uuid(),
  receita_id uuid not null references public.receitas (id) on delete cascade,
  alimento_id uuid not null references public.alimentos (id),
  gramas numeric not null check (gramas > 0),
  medida_caseira text,
  ordem int not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index receita_itens_receita_idx on public.receita_itens (receita_id, ordem);

create table public.exercicios (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 200),
  categoria_id uuid references public.categorias (id) on delete set null,
  descricao text,
  posicao_inicial text,
  posicao_final text,
  sequencia text[],
  orientacoes text[],
  erros_comuns text[],
  precaucoes text[],
  midia_inicio_id uuid references public.midias (id) on delete set null,
  midia_fim_id uuid references public.midias (id) on delete set null,
  midia_animacao_id uuid references public.midias (id) on delete set null,
  midia_video_id uuid references public.midias (id) on delete set null,
  revisao_profissional text not null default 'pendente' check (revisao_profissional in ('pendente', 'revisado'))
);

-- Ligações do exercício (sem versão própria: restaurar um exercício não restaura as ligações).
create table public.exercicio_grupos (
  exercicio_id uuid not null references public.exercicios (id) on delete cascade,
  grupo_id uuid not null references public.grupos_musculares (id) on delete cascade,
  principal boolean not null default false,
  primary key (exercicio_id, grupo_id)
);
create table public.exercicio_equipamentos (
  exercicio_id uuid not null references public.exercicios (id) on delete cascade,
  equipamento_id uuid not null references public.equipamentos (id) on delete cascade,
  primary key (exercicio_id, equipamento_id)
);
create table public.exercicio_alternativas (
  exercicio_id uuid not null references public.exercicios (id) on delete cascade,
  alternativa_id uuid not null references public.exercicios (id) on delete cascade,
  primary key (exercicio_id, alternativa_id),
  check (exercicio_id <> alternativa_id)
);

create table public.artigos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 1 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  resumo text,
  corpo text,
  categoria_id uuid references public.categorias (id) on delete set null,
  fonte_id uuid references public.fontes (id) on delete set null,
  midia_id uuid references public.midias (id) on delete set null
);

-- Retrato de cada gravação (insert/update) das tabelas de conteúdo; só o papel `conteudo` lê.
create table public.conteudo_versoes (
  id bigserial primary key,
  tabela text not null,
  registro_id uuid not null,
  dados jsonb not null,
  autor uuid,                                -- null = migração/servidor
  criado_em timestamptz not null default now()
);
create index conteudo_versoes_registro_idx on public.conteudo_versoes (tabela, registro_id, criado_em desc);

-- 4. Gatilhos.
-- Colunas de auditoria (revisado_por/em, publicado_em, criado_em) só o gatilho escreve: no insert nascem
-- vazias, no update voltam ao valor antigo (exceto revisado_por indo a null: `on delete set null` de auth.users).
-- Publicar só a partir de `revisao` (nunca pula a revisão, nem no insert); ao publicar registra quem e quando.
-- Editar o conteúdo de um item publicado o devolve a `revisao` (sai da lista pública até nova publicação).
create function privado.conteudo_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.status = 'publicado' then
      raise exception 'Só conteúdo em revisão pode ser publicado' using errcode = '23514';
    end if;
    new.revisado_por := null;
    new.revisado_em := null;
    new.publicado_em := null;
    new.criado_em := now();
  else
    new.revisado_em := old.revisado_em;
    new.publicado_em := old.publicado_em;
    new.criado_em := old.criado_em;
    if new.revisado_por is not null then new.revisado_por := old.revisado_por; end if;
    if new.status = 'publicado' and old.status <> 'publicado' then
      if old.status <> 'revisao' then
        raise exception 'Só conteúdo em revisão pode ser publicado' using errcode = '23514';
      end if;
      new.publicado_em := now();
      new.revisado_em := now();
      new.revisado_por := auth.uid();
    elsif new.status = 'publicado' and old.status = 'publicado'
          and (pg_catalog.to_jsonb(new) - 'atualizado_em' - 'revisado_por')
              <> (pg_catalog.to_jsonb(old) - 'atualizado_em' - 'revisado_por') then
      new.status := 'revisao';
      new.publicado_em := null;
    end if;
  end if;
  new.atualizado_em := now();
  return new;
end $$;

-- Security definer: grava em conteudo_versoes, que não tem policy de escrita. auth.uid() null não falha.
create function privado.registrar_versao() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.conteudo_versoes (tabela, registro_id, dados, autor)
    values (tg_table_name, new.id, pg_catalog.to_jsonb(new), auth.uid());
  return null;
end $$;

revoke execute on function privado.conteudo_status(), privado.registrar_versao() from public, anon, authenticated;

do $$
declare t text;
begin
  -- Conteúdo com fluxo: colunas de revisão, selo Demonstração (nunca publicado), RLS por status.
  foreach t in array array['midias', 'alimentos', 'substituicoes', 'receitas', 'exercicios', 'artigos'] loop
    execute pg_catalog.format($f$
      alter table public.%1$I
        add column status text not null default 'rascunho' check (status in ('rascunho', 'revisao', 'publicado', 'arquivado')),
        add column demonstracao boolean not null default false,
        add column revisado_por uuid references auth.users (id) on delete set null,
        add column revisado_em timestamptz,
        add column publicado_em timestamptz,
        add column criado_em timestamptz not null default now(),
        add column atualizado_em timestamptz not null default now(),
        add constraint %1$s_demonstracao_nao_publica check (not (demonstracao and status = 'publicado'));
      create index %1$s_status_idx on public.%1$I (status);
      create trigger %1$s_status before insert or update on public.%1$I
        for each row execute function privado.conteudo_status();
      create policy "logado lê publicado" on public.%1$I for select to authenticated
        using (status = 'publicado');
    $f$, t);
  end loop;

  -- Referência: todo logado lê.
  foreach t in array array['fontes', 'categorias', 'grupos_musculares', 'equipamentos'] loop
    execute pg_catalog.format($f$
      create trigger %1$s_atualizado_em before update on public.%1$I
        for each row execute function public.set_atualizado_em();
      create policy "logado lê" on public.%1$I for select to authenticated using (true);
    $f$, t);
  end loop;
  create trigger receita_itens_atualizado_em before update on public.receita_itens
    for each row execute function public.set_atualizado_em();

  -- Versões em toda tabela de conteúdo com id.
  foreach t in array array['fontes', 'categorias', 'grupos_musculares', 'equipamentos', 'midias', 'alimentos',
                           'substituicoes', 'receitas', 'receita_itens', 'exercicios', 'artigos'] loop
    execute pg_catalog.format(
      'create trigger %1$s_versao after insert or update on public.%1$I
         for each row execute function privado.registrar_versao()', t);
  end loop;

  -- RLS, grants e escrita só do papel `conteudo` (que também lê tudo, inclusive rascunhos).
  foreach t in array array['fontes', 'categorias', 'grupos_musculares', 'equipamentos', 'midias', 'alimentos',
                           'substituicoes', 'receitas', 'receita_itens', 'exercicios', 'exercicio_grupos',
                           'exercicio_equipamentos', 'exercicio_alternativas', 'artigos'] loop
    execute pg_catalog.format($f$
      alter table public.%1$I enable row level security;
      revoke all on public.%1$I from public, anon, authenticated;
      grant select, insert, update, delete on public.%1$I to authenticated;
      create policy "conteúdo gerencia" on public.%1$I for all to authenticated
        using ((select privado.sou_conteudo())) with check ((select privado.sou_conteudo()));
    $f$, t);
  end loop;
end $$;

-- Filhos visíveis quando o pai é visível (a subconsulta passa pela RLS do pai).
create policy "logado lê itens de receita visível" on public.receita_itens for select to authenticated
  using (exists (select 1 from public.receitas r where r.id = receita_id));
create policy "logado lê ligações de exercício visível" on public.exercicio_grupos for select to authenticated
  using (exists (select 1 from public.exercicios e where e.id = exercicio_id));
create policy "logado lê ligações de exercício visível" on public.exercicio_equipamentos for select to authenticated
  using (exists (select 1 from public.exercicios e where e.id = exercicio_id));
create policy "logado lê alternativas visíveis" on public.exercicio_alternativas for select to authenticated
  using (exists (select 1 from public.exercicios e where e.id = exercicio_id)
         and exists (select 1 from public.exercicios e where e.id = alternativa_id));

alter table public.conteudo_versoes enable row level security;
revoke all on public.conteudo_versoes from public, anon, authenticated;
grant select on public.conteudo_versoes to authenticated;
create policy "conteúdo lê versões" on public.conteudo_versoes for select to authenticated
  using ((select privado.sou_conteudo()));

-- 5. Bucket de mídia: leitura pública por URL (inclusive de mídia em rascunho: nada sensível pode ir para lá);
--    envio, troca e remoção só pelo papel `conteudo`.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('conteudo', 'conteudo', true, 5242880,
          array['image/webp', 'image/jpeg', 'image/png', 'image/gif', 'video/mp4', 'video/webm']);

create policy "conteúdo lê mídia" on storage.objects for select to authenticated
  using (bucket_id = 'conteudo' and (select privado.sou_conteudo()));
create policy "conteúdo envia mídia" on storage.objects for insert to authenticated
  with check (bucket_id = 'conteudo' and (select privado.sou_conteudo()));
create policy "conteúdo troca mídia" on storage.objects for update to authenticated
  using (bucket_id = 'conteudo' and (select privado.sou_conteudo()))
  with check (bucket_id = 'conteudo' and (select privado.sou_conteudo()));
create policy "conteúdo remove mídia" on storage.objects for delete to authenticated
  using (bucket_id = 'conteudo' and (select privado.sou_conteudo()));

-- 6. Dados de referência.
insert into public.fontes (sigla, nome, url, licenca) values
  ('TACO', 'TACO — Tabela Brasileira de Composição de Alimentos, 4ª edição revisada e ampliada. NEPA/UNICAMP, 2011.',
   'https://www.nepa.unicamp.br/publicacoes/tabela-taco-excel/',
   'Publicação gratuita do NEPA/UNICAMP; uso com citação da fonte.'),
  ('TBCA', 'TBCA — Tabela Brasileira de Composição de Alimentos. USP/FoRC.',
   'https://www.tbca.net.br/',
   'Consulta pública gratuita; uso conforme os termos do site, com citação da fonte. Ainda não importada.'),
  ('USDA', 'USDA FoodData Central. U.S. Department of Agriculture, Agricultural Research Service.',
   'https://fdc.nal.usda.gov/',
   'Domínio público (CC0 1.0). Ainda não importada.');

-- Alimentos: 16 categorias do comando + 3 para cobrir a TACO inteira (suínas, açucarados, preparações).
-- Receitas e exercícios: 10 categorias cada, nomes do comando.
insert into public.categorias (tipo, slug, nome, ordem) values
  ('alimento', 'cereais', 'Cereais e derivados', 1),
  ('alimento', 'leguminosas', 'Leguminosas', 2),
  ('alimento', 'tuberculos', 'Tubérculos e raízes', 3),
  ('alimento', 'verduras', 'Verduras', 4),
  ('alimento', 'legumes', 'Legumes', 5),
  ('alimento', 'frutas', 'Frutas', 6),
  ('alimento', 'carnes-bovinas', 'Carnes bovinas', 7),
  ('alimento', 'aves', 'Aves', 8),
  ('alimento', 'pescados', 'Pescados e frutos do mar', 9),
  ('alimento', 'ovos', 'Ovos', 10),
  ('alimento', 'leite', 'Leite e derivados', 11),
  ('alimento', 'oleaginosas', 'Oleaginosas e sementes', 12),
  ('alimento', 'gorduras', 'Gorduras e óleos', 13),
  ('alimento', 'bebidas', 'Bebidas', 14),
  ('alimento', 'temperos', 'Temperos', 15),
  ('alimento', 'industrializados', 'Produtos industrializados', 16),
  ('alimento', 'carnes-suinas', 'Carnes suínas e outras', 17),
  ('alimento', 'doces', 'Doces e açucarados', 18),
  ('alimento', 'preparacoes', 'Preparações', 19),
  ('receita', 'cafe-da-manha', 'Café da manhã', 1),
  ('receita', 'almoco', 'Almoço', 2),
  ('receita', 'jantar', 'Jantar', 3),
  ('receita', 'lanches', 'Lanches', 4),
  ('receita', 'sobremesas', 'Sobremesas', 5),
  ('receita', 'rapidas', 'Receitas rápidas', 6),
  ('receita', 'economicas', 'Receitas econômicas', 7),
  ('receita', 'vegetarianas', 'Receitas vegetarianas', 8),
  ('receita', 'veganas', 'Receitas veganas', 9),
  ('receita', 'familiares', 'Receitas familiares', 10),
  ('exercicio', 'musculacao', 'Musculação', 1),
  ('exercicio', 'halteres', 'Exercícios com halteres', 2),
  ('exercicio', 'maquinas', 'Exercícios em máquinas', 3),
  ('exercicio', 'elasticos', 'Exercícios com elásticos', 4),
  ('exercicio', 'peso-corporal', 'Exercícios com peso corporal', 5),
  ('exercicio', 'em-casa', 'Treinamento em casa', 6),
  ('exercicio', 'mobilidade', 'Mobilidade', 7),
  ('exercicio', 'equilibrio', 'Equilíbrio', 8),
  ('exercicio', 'alongamentos', 'Alongamentos', 9),
  ('exercicio', 'baixo-impacto', 'Atividades de baixo impacto', 10);

insert into public.grupos_musculares (nome, ordem) values
  ('Peitoral', 1), ('Dorsais', 2), ('Trapézio', 3), ('Ombros', 4), ('Bíceps', 5), ('Tríceps', 6),
  ('Antebraços', 7), ('Abdômen', 8), ('Oblíquos', 9), ('Lombar', 10), ('Glúteos', 11), ('Quadríceps', 12),
  ('Posteriores da coxa', 13), ('Adutores', 14), ('Abdutores', 15), ('Panturrilhas', 16);

insert into public.equipamentos (nome, ordem) values
  ('Peso do corpo', 1), ('Colchonete', 2), ('Cadeira', 3), ('Parede', 4), ('Degrau', 5), ('Halteres', 6),
  ('Caneleiras', 7), ('Elástico', 8), ('Bola suíça', 9), ('Bastão', 10), ('Kettlebell', 11), ('Barra', 12),
  ('Máquina', 13), ('Polia/cabo', 14);

-- Exemplos de estrutura: Demonstração, rascunho, sem ingredientes, valores nem orientações (nada inventado).
insert into public.receitas (titulo, porcoes, descricao, demonstracao) values
  ('Arroz com feijão', 4, 'Demonstração: exemplo de estrutura, sem ingredientes nem valores.', true),
  ('Omelete de legumes', 2, 'Demonstração: exemplo de estrutura, sem ingredientes nem valores.', true),
  ('Salada de folhas com tomate', 2, 'Demonstração: exemplo de estrutura, sem ingredientes nem valores.', true),
  ('Frango grelhado com legumes', 4, 'Demonstração: exemplo de estrutura, sem ingredientes nem valores.', true),
  ('Sopa de legumes', 6, 'Demonstração: exemplo de estrutura, sem ingredientes nem valores.', true),
  ('Peixe assado com batatas', 4, 'Demonstração: exemplo de estrutura, sem ingredientes nem valores.', true),
  ('Vitamina de banana', 2, 'Demonstração: exemplo de estrutura, sem ingredientes nem valores.', true),
  ('Purê de abóbora', 4, 'Demonstração: exemplo de estrutura, sem ingredientes nem valores.', true),
  ('Carne moída com abobrinha', 4, 'Demonstração: exemplo de estrutura, sem ingredientes nem valores.', true),
  ('Salada de frutas', 4, 'Demonstração: exemplo de estrutura, sem ingredientes nem valores.', true);

insert into public.exercicios (nome, descricao, demonstracao) values
  ('Agachamento livre', 'Demonstração: exemplo de estrutura, sem orientações (aguarda revisão profissional).', true),
  ('Flexão de braço na parede', 'Demonstração: exemplo de estrutura, sem orientações (aguarda revisão profissional).', true),
  ('Prancha abdominal', 'Demonstração: exemplo de estrutura, sem orientações (aguarda revisão profissional).', true),
  ('Ponte de glúteos', 'Demonstração: exemplo de estrutura, sem orientações (aguarda revisão profissional).', true),
  ('Elevação de panturrilha', 'Demonstração: exemplo de estrutura, sem orientações (aguarda revisão profissional).', true),
  ('Remada com elástico', 'Demonstração: exemplo de estrutura, sem orientações (aguarda revisão profissional).', true),
  ('Afundo', 'Demonstração: exemplo de estrutura, sem orientações (aguarda revisão profissional).', true),
  ('Alongamento de posteriores da coxa', 'Demonstração: exemplo de estrutura, sem orientações (aguarda revisão profissional).', true),
  ('Mobilidade de ombros com bastão', 'Demonstração: exemplo de estrutura, sem orientações (aguarda revisão profissional).', true),
  ('Marcha estacionária', 'Demonstração: exemplo de estrutura, sem orientações (aguarda revisão profissional).', true);
