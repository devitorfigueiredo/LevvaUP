alter table public.profiles add constraint nome_tamanho check (char_length(nome) <= 120);
