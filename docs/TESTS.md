# TESTS

Evidências de aceite, por fase. Cada teste: data, o que foi verificado, resultado.

## Fase 1

- 2026-11-25 Tarefa 3: `tests/perfil.test.ts` passa (6 testes; suíte: 27 passed, 6 skipped). `tests/rls.test.ts` PENDENTE: pulado até existir projeto Supabase com chaves no `.env.local`; migração `supabase/migrations/0001_fase1.sql` ainda não aplicada.
- 2026-11-25 Tarefa 5: `tests/cadastro.test.ts` passa (7 testes; suíte: 37 passed, 6 skipped). `npm run build` ok; /criar-conta, /entrar, /recuperar-senha respondem 200 no dev. Verificações manuais, todas pendente: projeto Supabase: criar conta, confirmar e-mail, entrar, sair (POST /sair), recuperar senha (link → /nova-senha), mesmo CPF em outro e-mail → "CPF já cadastrado", e-mail já usado → mensagem genérica.
- 2026-11-25 Tarefa 6: `tests/completar-perfil.test.ts` passa (5 testes). Verificações manuais, todas pendente: projeto Supabase + credenciais Google: entrar com conta Google nova → completar perfil → /hoje; menor de 18 → "É preciso ter 18 anos ou mais" e nada gravado; Google com o mesmo e-mail de conta criada por e-mail → mesma conta (mesmo `id`); botão Sair na tela de completar perfil.
