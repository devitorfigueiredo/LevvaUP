# STATUS

Atualizado em 2026-12-01. Identificadores: macroetapas E0–E5, módulos M00–M25 (ver `MINDMASTER.md`).

## E0 — Documentação (M00): **aprovada com ressalvas** (auditoria de 2026-11-25)

## E3 — Planejamento, compras e treino: **concluída no ambiente de teste (2026-12-01), aguardando auditoria externa**
- M05 avaliação individual · M08 cardápio por regras · M09 estoque · M10 lista de compras (menu principal) · M11 preços e orçamento · M13 treinos · M14 atividades · M15 mobilidade · tela Hoje integrada.
- Migrações 0009–0014 aplicadas no Supabase de teste. 245 testes automáticos passando (inclui RLS da E3 no banco real).
- Dados de demonstração SÓ no teste (`scripts/demo-e3.mjs`): 21 alimentos TACO publicados com alergênicos preenchidos, 10 receitas "Teste —" publicadas (fictícias, não revisadas), 40 preços fictícios, classificação dos 10 exercícios de demonstração (continuam rascunho).
- Limitações: exercício sem revisão profissional não é publicado (usuário comum vê treino vazio; equipe de conteúdo vê prévia); imagens de exercícios pendentes (fotos por último); quantidades da lista vêm do alimento pronto (TACO sem fator de cocção); leite em gramas.

## E2 — Identidade, painel e bibliotecas: **concluída no ambiente de teste, aguardando aprovação**
- Alimentos: 597 cadastrados (TACO), 0 revisados por profissional, 1 publicado só no teste para validar o fluxo.
- Receitas: 10 exemplos (Demonstração, rascunho, sem ingredientes). Exercícios: 10 exemplos (Demonstração, rascunho, sem orientações). Artigos: 0.
- Pós-E2 (2026-11-30): **site de teste no ar** em https://teste.levvaup.com.br (Web App Node na Hostinger, publica a partir da `main`); SMTP próprio `nao-responda@levvaup.com.br` (e-mail grátis da Hostinger por 12 meses, renovação automática desligada, ativo até 2027-11-30); recuperação de senha testada de ponta a ponta.
- IP real atrás do proxy: verificado e corrigido (2026-12-01).
- Pendentes: Google (por último), fotos (por último).

## E1 — Fundação (M01, M02 estrutura, M03): **concluída no ambiente de teste, aguardando aprovação**
| Parte | Situação |
|---|---|
| Base: login e-mail/Google, perfil, foto, menu, LGPD (feita antes da auditoria) | concluída, preservada |
| Cadastro sem CPF; limite de tentativas de login; redirects pela URL do site | concluída |
| Banco da família: famílias, membros, convites, dependentes, responsáveis, compartilhamento (migração 0003) + trava de data de dependente (0004) | concluída; **aplicada** no Supabase de teste `levvaup-teste` |
| Telas: Mais → Família, convite por link (WhatsApp), dependentes, sair; aviso ao excluir conta | concluída |
| Testes automáticos de regras | passando |
| Testes de segurança no Supabase real (isolamento entre contas e famílias, admin × adultos, dependentes, convites, exclusão) | **aprovados**: 93/93, ver `TESTS.md` |
| GitHub privado | **feito**: devitorfigueiredo/levvaup (main, fase-1, tags) |
| Publicação de teste na Hostinger (domínio temporário) | **feito** (2026-11-30): https://teste.levvaup.com.br |
| Identidade visual completa (M02) | fora desta etapa; estrutura de tokens e logo transparente prontas |

## Bloqueios (dependem do Vitor)
1. Credenciais OAuth do Google (para o botão "Entrar com Google").
2. Revisão jurídica de Termos/Privacidade.

## Checklist de publicação (teste e produção)
- Variáveis `NEXT_PUBLIC_*` presentes **antes do build** (são embutidas no build; o Web App de teste precisa do próprio `NEXT_PUBLIC_SITE_URL`).
- Supabase → Authentication: **"Confirm email" ligado** (a segurança do convite depende disso); senha mínima 8; Redirect URLs `<site>/**`; modelos de e-mail (Confirmar cadastro, Recuperar senha) apontando para `{{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&type=…`; SMTP próprio (smtp.hostinger.com:465).
- Conferir atrás do proxy da Hostinger: redirects corretos e o cabeçalho de IP real para os limites de tentativas (**verificado 2026-12-01**: a Hostinger sobrescreve `x-real-ip` e mantém valores forjados no início do `x-forwarded-for`; o app usa `x-real-ip`, ou o último valor do `x-forwarded-for`).
- Aplicar migrações 0001 → 0004 em ordem; rodar `tests/rls.test.ts` com contas de teste; conferir os avisos de segurança do Supabase.

## Ambientes
- **Teste:** Supabase `levvaup-teste` (conta vitor.verdini@gmail.com, organização grátis, São Paulo, ref `hvoxjdhrttbveyulyfyh`), criado com "Grant API access to new tables" ligado. Chaves só em `.env.local` (fora do Git). Contas fictícias em `.env.teste.local` (fora do Git), criadas por `scripts/contas-teste.mjs`.
- **Produção:** ainda não criada (usar a 2ª vaga grátis da conta vitor.verdini, depois da aprovação).
