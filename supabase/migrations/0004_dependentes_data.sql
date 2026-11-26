-- Data de nascimento de dependente não pode estar no futuro (vale também para escrita direta).
create function public.dependentes_valida_data() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.nascimento > current_date then
    raise exception 'Data de nascimento inválida' using errcode = '22023';
  end if;
  return new;
end $$;

create trigger dependentes_valida_data before insert or update on public.dependentes
  for each row execute function public.dependentes_valida_data();
