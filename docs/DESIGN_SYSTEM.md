# DESIGN_SYSTEM — LevvaUp · Vida em Família

> **Situação:** estrutura pronta, **visual não aprovado**. A definição visual completa (M02) será feita numa etapa própria. Este documento descreve onde cada decisão vai morar, para que trocar a identidade não exija reescrever telas.

## Princípios
- Mobile-first, responsivo até desktop; áreas de toque ≥ 44px; texto ≥ 16px.
- Modo claro e escuro automáticos (`prefers-color-scheme`); contraste mínimo WCAG AA.
- Tom acolhedor, sem culpa: nada de pontuação que culpabilize, cores de alerta só para segurança.
- Funciona sem imagem carregada (texto alternativo sempre).

## Marca (proposta, em avaliação)
- Nome: **LevvaUp**; conceito: **Vida em Família**.
- Logo enviada pelo Vitor: coração verde com linha de batimento + "levva**up**" + "VIDA EM FAMÍLIA".
- Arquivos: `public/marca/logo-claro.(svg|png)` (para fundo claro) e `logo-escuro.(svg|png)` (para fundo escuro), fundo transparente, PNG 1200×500.
- Cores da logo: verde coração `#28634F`, verde "up" `#5A9D7C`, texto `#1A1C1F` (claro) / `#F1F5F4` (escuro).
- Limite atual: o SVG usa fonte do sistema (Segoe UI no Windows); em outros aparelhos o desenho das letras muda. Na etapa M02, converter o texto em curvas.

## Tokens (única fonte de verdade: `app/globals.css`)
| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--cor-fundo` | `#ffffff` | `#101615` | fundo da página |
| `--cor-texto` | `#1a2322` | `#e8f0ee` | texto |
| `--cor-primaria` | `#0f4c4a` | `#5fb3a8` | botões, links, item ativo |
| `--cor-borda` | `#c9d6d4` | `#34413f` | bordas e divisores |
| `--cor-cartao` | `#f3f7f6` | `#1a2322` | fundo de cartões |
| `--cor-erro` | `#b00020` | `#ff8a80` | mensagens de erro |
| `--raio` | 12px | — | cantos |
| `--toque` | 44px | — | altura mínima de controles |

Na etapa M02: alinhar a primária às cores da logo, definir escala tipográfica, espaçamentos (4/8/12/16/24/32), sombras, cores de estado (sucesso, aviso) e fonte da marca.

## Componentes (classes globais atuais)
`.botao`, `.botao-sec`, `.cartao`, `.campo`, `.erro`; menu inferior (`app/(app)/MenuInferior.tsx`, 5 itens, ícones SVG, `aria-current`). Telas novas devem usar só tokens e essas classes; nada de cor fixa no componente.

## Telas e larguras de referência
- Celular: 390×844 (capturas oficiais). Tablet/desktop: conteúdo centralizado com largura máxima legível.
- Menu inferior no celular; no desktop pode virar menu lateral (decisão da M02).

## Checklist da etapa M02 (futura)
Paleta final · tipografia · logo em curvas · ícones · ilustrações e fotos licenciadas · estados vazios · tela Hoje desenhada · revisão de acessibilidade · capturas claro/escuro em celular e desktop.
