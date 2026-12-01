# CHANGELOG

## E3 — Planejamento, compras e treino (2026-12-01)
- M05 avaliação individual por regras; M08 cardápio diário/semanal/mensal com restrições, alergias, troca, porções, refeições da família e registro; M09 estoque com movimentos e validade; M10 lista de compras no menu principal (cardápio→lista, desconto do estoque, compra→estoque e preço, WhatsApp, PDF, histórico, reaproveitamento); M11 mercados, preços com data, orçamento, custo por receita/porção/cardápio; M13 treinos pela biblioteca com séries, cargas, cronômetro e progressão conservadora; M14 atividades com gasto aproximado; M15 mobilidade educativa; tela Hoje integrada.
- Migrações 0009–0014; testes de RLS da E3 no banco real; 245 testes.
- Limitador passa a usar o IP real atrás do proxy da Hostinger (`x-real-ip`).

## Pós-E2 — ambiente de teste e e-mail (2026-11-30)
- Site de teste publicado: https://teste.levvaup.com.br (Hostinger, Web App Node, GitHub `main`).
- SMTP próprio `nao-responda@levvaup.com.br`; modelos de e-mail em português.
- Nova rota `/auth/confirmar` (token_hash): links de confirmação e recuperação funcionam em qualquer navegador/aparelho.
- `scripts/copiar-chave.ps1`: copia uma chave do `.env.local` para a área de transferência sem mostrar na tela.

## E2 — Identidade, painel e bibliotecas (2026-11-30)
- Pendências da E1: limite de tentativas persistente no banco (chave em SHA-256), funções das policies no schema `privado`, dependente órfão sem acesso automático (admin assume por ação explícita, auditada).
- M02: paleta LevvaUp, Manrope + Inter, modo claro/escuro, letra 100/112/125%, menu lateral no computador e inferior no celular, contraste AA medido.
- Início: seletor de perfil (eu/dependentes), cartões do dia com estados vazios honestos, calendário da semana.
- M04: painel `/admin` (papel `conteudo`): fluxo rascunho→revisão→publicado→arquivado, versões, incompletos, busca/filtros, CSV/JSON, mídia (WebP), editores de receitas (nutrição calculada) e exercícios (revisão profissional obrigatória no banco).
- M06/M07/M12: bibliotecas para o usuário; TACO 4ª ed. importada (597 alimentos, em revisão).
- Migrações 0005–0008 aplicadas no teste pelo assistente `scripts/aplicar-banco.py` (senha digitada só no terminal).

## Etapa 01 (E1) — Fundação: família, cadastro sem CPF, segurança (2026-11-26)
- CPF removido do cadastro, do banco, dos testes e da Privacidade.
- Limite de tentativas de login; redirecionamentos pela URL do site.
- Banco da família (migrações 0003 e 0004): famílias, membros, convites, dependentes, responsáveis, compartilhamento de perfil, gatilho de saída.
- Telas: Mais → Família (criar, membros, convidar por link/WhatsApp, compartilhar perfil, dependentes, sair, remover membro) e página de convite.
- Exportação inclui família e dependentes; aviso ao excluir conta de quem está numa família.
- Testes de segurança da família escritos (rodam quando houver o Supabase de teste).
- Docs: Mindmaster com E0–E5 e M00–M25, ROADMAP, DATABASE, DESIGN_SYSTEM, SECURITY, CONTENT_POLICY.
- Logo com fundo transparente (claro e escuro) em `public/marca/`.

## Etapa 00 — Mindmaster, documentação e organização (2026-11-25)
- Criados `ARCHITECTURE.md`, `DATABASE.md`, `CHANGELOG.md`; atualizados MINDMASTER, ROADMAP, STATUS, DECISIONS e TESTS.
- Registradas as regras permanentes do projeto (etapa autorizada, PDF por etapa, sem IA/API paga).
- Relatório em `docs/relatorios/etapa-00.pdf` com capturas das telas públicas.
- Nenhuma funcionalidade alterada.

## Etapa 01 (código) — Fase 1: login, perfil, permissões, navegação (2026-11-25)
Construída antes das regras de etapas, a partir do PDF; **aguarda aprovação**.
- Base Next.js 15, visual claro/escuro, manifest PWA.
- Regras de senha, CPF (hash, removido na E1) e idade (18+, fuso de São Paulo).
- Banco: tabelas, RLS, gatilho de perfil, bucket privado de fotos.
- Middleware de acesso (login e perfil completo) com regra testada em `lib/rotas.ts`.
- Cadastro por e-mail com CPF (removido na E1), login, sair, recuperar senha, limite de tentativas.
- Entrar com Google e completar perfil (inclui excluir conta e baixar dados).
- Menu de 5 telas, perfil, foto.
- Minha conta: exportar (JSON) e excluir; Termos e Privacidade provisórios.
- Revisão por etapa + revisão geral; 74 testes automáticos passando.
