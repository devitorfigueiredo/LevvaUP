# CHANGELOG

## Etapa 00 — Mindmaster, documentação e organização (2026-11-25)
- Criados `ARCHITECTURE.md`, `DATABASE.md`, `CHANGELOG.md`; atualizados MINDMASTER, ROADMAP, STATUS, DECISIONS e TESTS.
- Registradas as regras permanentes do projeto (etapa autorizada, PDF por etapa, sem IA/API paga).
- Relatório em `docs/relatorios/etapa-00.pdf` com capturas das telas públicas.
- Nenhuma funcionalidade alterada.

## Etapa 01 (código) — Fase 1: login, perfil, permissões, navegação (2026-11-25)
Construída antes das regras de etapas, a partir do PDF; **aguarda aprovação**.
- Base Next.js 15, visual claro/escuro, manifest PWA.
- Regras de senha, CPF (hash) e idade (18+, fuso de São Paulo).
- Banco: tabelas, RLS, gatilho de perfil, bucket privado de fotos.
- Middleware de acesso (login e perfil completo) com regra testada em `lib/rotas.ts`.
- Cadastro por e-mail com CPF, login, sair, recuperar senha, limite de tentativas.
- Entrar com Google e completar perfil (inclui excluir conta e baixar dados).
- Menu de 5 telas, perfil, foto.
- Minha conta: exportar (JSON) e excluir; Termos e Privacidade provisórios.
- Revisão por etapa + revisão geral; 74 testes automáticos passando.
