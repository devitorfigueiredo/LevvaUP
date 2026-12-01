-- E3 · M13/M14/M15 — Treinos (musculação), registro de sessões, atividades físicas e categorias de mobilidade.
-- Dados pessoais: perfil (conta ou dependente sob responsabilidade). Exercícios vêm da biblioteca (E2).

create table public.treinos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  dependente_id uuid references public.dependentes (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 80),
  local text not null default 'casa' check (local in ('casa', 'academia', 'ar_livre')),
  divisao text not null default 'full' check (divisao in ('full', 'A', 'B', 'C')),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  check ((user_id is null) <> (dependente_id is null))
);

create table public.treino_exercicios (
  id uuid primary key default gen_random_uuid(),
  treino_id uuid not null references public.treinos (id) on delete cascade,
  exercicio_id uuid not null references public.exercicios (id),
  ordem int not null default 0,
  series int not null default 3 check (series between 1 and 10),
  repeticoes int not null default 10 check (repeticoes between 1 and 100),
  carga_kg numeric check (carga_kg >= 0 and carga_kg <= 500),
  intervalo_s int not null default 60 check (intervalo_s between 0 and 600)
);
create index treino_exercicios_idx on public.treino_exercicios (treino_id, ordem);

create table public.sessoes_treino (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  dependente_id uuid references public.dependentes (id) on delete cascade,
  treino_id uuid references public.treinos (id) on delete set null,
  data date not null,
  duracao_min int check (duracao_min between 1 and 600),
  esforco int check (esforco between 1 and 10),          -- percepção de esforço (0–10)
  desconforto int check (desconforto between 0 and 10),
  desconforto_local text check (char_length(desconforto_local) <= 80),
  observacao text check (char_length(observacao) <= 300),
  criado_em timestamptz not null default now(),
  check ((user_id is null) <> (dependente_id is null))
);
create index sessoes_user_idx on public.sessoes_treino (user_id, data desc);
create index sessoes_dep_idx on public.sessoes_treino (dependente_id, data desc);

create table public.sessao_series (
  id bigserial primary key,
  sessao_id uuid not null references public.sessoes_treino (id) on delete cascade,
  exercicio_id uuid not null references public.exercicios (id),
  serie int not null check (serie between 1 and 20),
  repeticoes int not null check (repeticoes between 0 and 200),
  carga_kg numeric check (carga_kg >= 0 and carga_kg <= 500),
  unique (sessao_id, exercicio_id, serie)
);

create table public.atividades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  dependente_id uuid references public.dependentes (id) on delete cascade,
  tipo text not null check (tipo in ('caminhada', 'corrida', 'mtb', 'ergometrica', 'futebol', 'natacao', 'danca', 'recreativo', 'ar_livre', 'outro')),
  data date not null,
  horario time,
  duracao_min int not null check (duracao_min between 1 and 1440),
  distancia_km numeric check (distancia_km > 0 and distancia_km <= 500),
  intensidade int check (intensidade between 1 and 10),
  observacao text check (char_length(observacao) <= 300),
  criado_em timestamptz not null default now(),
  check ((user_id is null) <> (dependente_id is null))
);
create index atividades_user_idx on public.atividades (user_id, data desc);
create index atividades_dep_idx on public.atividades (dependente_id, data desc);

alter table public.treinos enable row level security;
alter table public.treino_exercicios enable row level security;
alter table public.sessoes_treino enable row level security;
alter table public.sessao_series enable row level security;
alter table public.atividades enable row level security;

create policy "perfil" on public.treinos for all to authenticated
  using (privado.posso_perfil(user_id, dependente_id)) with check (privado.posso_perfil(user_id, dependente_id));
create policy "perfil" on public.sessoes_treino for all to authenticated
  using (privado.posso_perfil(user_id, dependente_id)) with check (privado.posso_perfil(user_id, dependente_id));
create policy "perfil" on public.atividades for all to authenticated
  using (privado.posso_perfil(user_id, dependente_id)) with check (privado.posso_perfil(user_id, dependente_id));
create policy "do treino" on public.treino_exercicios for all to authenticated
  using (exists (select 1 from public.treinos t where t.id = treino_id))
  with check (exists (select 1 from public.treinos t where t.id = treino_id));
create policy "da sessão" on public.sessao_series for all to authenticated
  using (exists (select 1 from public.sessoes_treino s where s.id = sessao_id))
  with check (exists (select 1 from public.sessoes_treino s where s.id = sessao_id));

revoke all on public.treinos, public.treino_exercicios, public.sessoes_treino, public.sessao_series, public.atividades
  from anon, authenticated;
grant select, insert, delete, update (nome, local, divisao, ativo) on public.treinos to authenticated;
grant select, insert, delete, update (ordem, series, repeticoes, carga_kg, intervalo_s, exercicio_id) on public.treino_exercicios to authenticated;
grant select, insert, delete, update (duracao_min, esforco, desconforto, desconforto_local, observacao) on public.sessoes_treino to authenticated;
grant select, insert, delete, update (repeticoes, carga_kg) on public.sessao_series to authenticated;
grant select, insert, delete, update (tipo, data, horario, duracao_min, distancia_km, intensidade, observacao) on public.atividades to authenticated;
grant usage on sequence public.sessao_series_id_seq to authenticated;

-- M15: categorias da biblioteca de mobilidade (conteúdo é escrito e revisado por profissional no painel).
insert into public.categorias (tipo, slug, nome, ordem) values
  ('exercicio', 'mobilidade-matinal', 'Mobilidade matinal', 20),
  ('exercicio', 'pausas-trabalho', 'Pausas durante o trabalho', 21),
  ('exercicio', 'baixo-impacto', 'Movimentos de baixo impacto', 22),
  ('exercicio', 'equilibrio', 'Equilíbrio', 23),
  ('exercicio', 'mobilidade-quadril', 'Mobilidade de quadril', 24),
  ('exercicio', 'mobilidade-ombros', 'Mobilidade de ombros', 25),
  ('exercicio', 'estabilidade', 'Estabilidade corporal', 26),
  ('exercicio', 'posicoes-dormir', 'Posições confortáveis para dormir', 27),
  ('exercicio', 'ergonomia', 'Ergonomia no trabalho', 28),
  ('exercicio', 'recuperacao', 'Recuperação após atividades', 29)
on conflict (tipo, slug) do nothing;
