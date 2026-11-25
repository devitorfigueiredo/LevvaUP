# TESTS

Evidências de aceite, por fase. Cada teste: data, o que foi verificado, resultado.

## Fase 1

- 2026-11-25 Tarefa 3: `tests/perfil.test.ts` passa (6 testes; suíte: 27 passed, 6 skipped). `tests/rls.test.ts` PENDENTE: pulado até existir projeto Supabase com chaves no `.env.local`; migração `supabase/migrations/0001_fase1.sql` ainda não aplicada.
- 2026-11-25 Tarefa 5: `tests/cadastro.test.ts` passa (7 testes; suíte: 37 passed, 6 skipped). `npm run build` ok; /criar-conta, /entrar, /recuperar-senha respondem 200 no dev. Verificações manuais, todas pendente: projeto Supabase: criar conta, confirmar e-mail, entrar, sair (POST /sair), recuperar senha (link → /nova-senha), mesmo CPF em outro e-mail → "CPF já cadastrado", e-mail já usado → mensagem genérica.
- 2026-11-25 Tarefa 6: `tests/completar-perfil.test.ts` passa (5 testes). Verificações manuais, todas pendente: projeto Supabase + credenciais Google: entrar com conta Google nova → completar perfil → /hoje; menor de 18 → "É preciso ter 18 anos ou mais" e nada gravado; Google com o mesmo e-mail de conta criada por e-mail → mesma conta (mesmo `id`); botão Sair na tela de completar perfil.
- 2026-11-25 Tarefa 7: `tests/validar-perfil.test.ts` passa (validarPerfil e fotoAceita). Verificações manuais, todas pendente (exigem projeto Supabase e login): celular a 375px: menu inferior de 5 itens (item ativo, altura, área segura), modo escuro do sistema; Perfil: salvar nome/altura/peso "72,5"/objetivo e recarregar; trocar foto com foto da câmera (HEIC do iPhone deve dar a mensagem de formato), foto nova aparece sem recarregar, upload com falha mantém a foto anterior; Hoje mostra "Olá, {primeiro nome}" e a foto; Sair em Mais.
- 2026-11-25 Tarefa 8: `tests/conta.test.ts` passa (confirmacaoValida; suíte: 57 passed, 6 skipped); tsc e `npm run build` ok. Dev: /termos e /privacidade 200; /api/exportar e /mais/conta sem sessão → 307 /entrar; `/?conta=excluida` mostra "Conta excluída.". Verificações manuais, todas pendente: projeto Supabase + login: exportar → JSON sem CPF/hash (e com evento 'exportacao'); excluir com texto errado → erro; excluir com EXCLUIR → volta a `/` com aviso, login com a mesma conta falha, foto some do bucket, mesmo CPF cadastra de novo.
- 2026-11-25 Tarefa 8, grep `cpf` em app e lib: só ocorrências em validação (lib/cpf, lib/cadastro), hash e formulário de criar-conta, e no texto da Privacidade; nenhum `console.*` registra o CPF (o único `console.error` perto de código de CPF está em app/criar-conta/acoes.ts e registra id do usuário e mensagem na falha do deleteUser; o fluxo de exclusão não loga CPF).

- 2026-11-25 Revisão final: `tests/rotas.test.ts` (16 casos de roteamento: /sair, /api/exportar e /completar-perfil com perfil incompleto, redirects) e caso de nome com 121 caracteres. Migração `0002_nome_limite.sql` ainda não aplicada (sem projeto Supabase). Testes manuais continuam pendentes: projeto Supabase; em /completar-perfil, conferir Excluir minha conta e Baixar meus dados.

## Etapa 00
- 2026-11-25: `npx vitest run` → 74 passed, 6 skipped (o arquivo `rls.test.ts` pula sem Supabase). `npx tsc --noEmit` sem erros. `npm run build` ok. Capturas das telas públicas em `docs/relatorios/telas/`. Nenhuma funcionalidade alterada nesta etapa.
