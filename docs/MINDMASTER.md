# MINDMASTER — Vida em Família

## Objetivo
App de saúde e bem-estar (alimentação, movimento, sono, água, evolução) que funciona **sem IA**, com conteúdo no banco e personalização por regras. Mobile-first, em português, instalável (PWA). Sem anúncios, vendas ou rastreadores. Domínio: **levvaup.com.br**. Nome provisório.

Base: `Projeto_App_Saude_Familiar.pdf` (especificação 1.0) + decisões em `DECISIONS.md`.

## Regras permanentes do projeto
1. Documentação em `/docs`: MINDMASTER, ROADMAP, STATUS, ARCHITECTURE, DATABASE, DECISIONS, TESTS, CHANGELOG — atualizada a cada alteração.
2. Desenvolvimento em etapas independentes; **executar só a etapa autorizada** e aguardar aprovação.
3. Preservar tudo o que já foi aprovado.
4. Programação tradicional; sem depender de IA ou API paga.
5. Segurança e privacidade dos dados em primeiro lugar (LGPD; dados de saúde são sensíveis).
6. Ao fim de cada etapa: relatório PDF em `docs/relatorios/`, Mindmaster atualizado, commit + tag Git (`etapa-NN`).

## Mapa dos módulos (PDF 02–12)
| Módulo | Tema | Etapa |
|---|---|---|
| 02 | Perfis e segurança clínica | 01 (perfil) · 03 (triagem, bloqueios) |
| 03 | Navegação e visual | 01 |
| 04 | Alimentação e receitas | 02 · 03 |
| 05 | Exercícios e mobilidade | 02 · 03 |
| 06 | Sono, hidratação e suplementos | 04 |
| 07 | Acompanhamento e compras | 03 · 04 |
| 08 | Biblioteca visual e editorial | 02 |
| 09 | Motor de regras e IA opcional | 03 · 05 |
| 10 | Arquitetura e privacidade | todas |
| 11 | Administração e modelo de dados | 01 · 02 |
| 12 | Mindmaster, implementação e testes | 00 e todas |

## Dependências
- 10 e 11 (arquitetura, dados) sustentam todos.
- 02 (perfil) antes de 04, 05, 06 e 07.
- 08 (biblioteca) alimenta 04 e 05 com conteúdo revisado.
- 04, 05, 06 → motor de regras (09) → 07.
- IA opcional (09) por último, desligável.

## Onde estamos
| Etapa | Situação |
|---|---|
| 00 — Mindmaster e documentação | concluída, aguardando aprovação |
| 01 — Login, perfil, permissões, navegação | código pronto e revisado; falta Supabase, Google, publicação e testes manuais |
| 02 a 05 | não iniciadas |

Detalhes: `STATUS.md`. Próxima decisão do Vitor: aprovar a Etapa 00 e autorizar a conclusão da Etapa 01 (publicação).
