# STATUS

Atualizado em 2026-11-26. Identificadores: macroetapas E0–E5, módulos M00–M25 (ver `MINDMASTER.md`).

## E0 — Documentação (M00): **aprovada com ressalvas** (auditoria de 2026-11-25)

## E1 — Fundação (M01, M02 estrutura, M03): **código pronto e revisado; testes reais pendentes**
| Parte | Situação |
|---|---|
| Base: login e-mail/Google, perfil, foto, menu, LGPD (feita antes da auditoria) | concluída, preservada |
| Cadastro sem CPF; limite de tentativas de login; redirects pela URL do site | concluída |
| Banco da família: famílias, membros, convites, dependentes, responsáveis, compartilhamento (migração 0003) + trava de data de dependente (0004) | concluída; **não aplicada** (falta o projeto Supabase de teste) |
| Telas: Mais → Família, convite por link (WhatsApp), dependentes, sair; aviso ao excluir conta | concluída |
| Testes automáticos de regras | passando |
| Testes de segurança no Supabase real (isolamento entre contas e famílias, admin × adultos, dependentes, convites, exclusão) | **pendente**: aguardando a conta nova do Supabase |
| GitHub privado | **pendente**: aguardando o Vitor criar o repositório vazio |
| Publicação de teste na Hostinger (domínio temporário) | **pendente**: depende do Supabase e do GitHub |
| Identidade visual completa (M02) | fora desta etapa; estrutura de tokens e logo transparente prontas |

## Bloqueios (dependem do Vitor)
1. **Conta Supabase nova e grátis só do LevvaUp** (a conta atual já usa os 2 projetos grátis): organização LevvaUp, projeto `levvaup-teste` (São Paulo), convidar a conta atual como Developer.
2. **Repositório privado vazio** `levvaup` no GitHub (conta devitorfigueiredo).
3. Web App Node de **teste** na Hostinger, no domínio temporário, ligado ao GitHub (produção em levvaup.com.br só após aprovação dos testes).
4. Credenciais OAuth do Google (para o botão "Entrar com Google").
5. SMTP próprio (opcional no início) e revisão jurídica de Termos/Privacidade.

## Checklist de publicação (teste e produção)
- Variáveis `NEXT_PUBLIC_*` presentes **antes do build** (são embutidas no build; o Web App de teste precisa do próprio `NEXT_PUBLIC_SITE_URL`).
- Supabase → Authentication: **"Confirm email" ligado** (a segurança do convite depende disso); senha mínima 8; Redirect URLs `<site>/auth/callback**`.
- Conferir atrás do proxy da Hostinger: redirects corretos e o cabeçalho de IP real para os limites de tentativas (hoje o primeiro valor do `x-forwarded-for` pode ser forjado).
- Aplicar migrações 0001 → 0004 em ordem; rodar `tests/rls.test.ts` com contas de teste; conferir os avisos de segurança do Supabase.
