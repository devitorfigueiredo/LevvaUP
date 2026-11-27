-- Editores de receitas e exercícios: colunas que o painel preenche e a 0006 não tinha. Todas opcionais (null = não informado).
alter table public.receitas
  add column conservacao text,
  add column congela text check (congela in ('sim', 'nao')),
  add column custo_porcao numeric check (custo_porcao >= 0),
  add column substituicoes text,
  add column alergenicos text[];              -- null = não informado; [] = revisado, sem alergênicos

alter table public.exercicios
  add column nivel text check (nivel in ('iniciante', 'intermediario', 'avancado')),
  add column fonte_id uuid references public.fontes (id) on delete set null;

-- Exercício só fica publicado com a revisão profissional feita (o painel também checa, mas o banco é a garantia).
alter table public.exercicios
  add constraint exercicio_publicado_revisado check (status <> 'publicado' or revisao_profissional = 'revisado');
