# MINDMASTER — Vida em Família

## Objetivo
App de saúde e bem-estar (alimentação, movimento, sono, água, evolução) que funciona **sem IA**, com conteúdo no banco e personalização por regras. Mobile-first, em português, instalável (PWA). Sem anúncios, sem vendas, sem rastreadores. Domínio: levvaup.com.br.

Base: `Projeto_App_Saude_Familiar.pdf` (especificação 1.0). Construir por fases, sem pular etapas.

## Mapa dos módulos (PDF, módulos 02 a 12)
| Módulo | Tema | Fase principal |
|---|---|---|
| 02 | Perfis e segurança clínica | 1 (perfil) e 3 (triagem, bloqueios) |
| 03 | Navegação e visual | 1 |
| 04 | Alimentação e receitas | 2 e 3 |
| 05 | Exercícios e mobilidade | 2 e 3 |
| 06 | Sono, hidratação e suplementos | 4 |
| 07 | Acompanhamento e compras | 3 e 4 |
| 08 | Biblioteca visual e editorial | 2 |
| 09 | Motor de regras e IA opcional | 3 e 5 |
| 10 | Arquitetura e privacidade | 1 a 5 |
| 11 | Administração e modelo de dados | 1 e 2 |
| 12 | Mindmaster, implementação e testes | 1 a 5 |

## Dependências entre módulos
- 10 e 11 (arquitetura, dados) sustentam todos os outros.
- 02 (perfil) precisa existir antes de 04, 05, 06 e 07.
- 08 (biblioteca) alimenta 04 e 05 com conteúdo revisado.
- 04, 05 e 06 alimentam o motor de regras (09), que alimenta 07.
- 09 (IA opcional) vem por último e pode ser desligada.

## Fase atual
**Fase 1** — login, perfil, permissões, navegação e visual. Ver `STATUS.md`.
