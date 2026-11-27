# Sistema de design LevvaUp (M02)

Marca **LevvaUp**, conceito **Vida em Família**. Tokens em `app/globals.css`; ícones em `components/Icone.tsx`.

## Paleta
Verde `#28634F`, verde claro `#A8C5AC`, areia `#F5F1E8`, grafite `#25332F`. Tema escuro derivado (fundo `#121A17`, cartão `#1B2622`, texto `#EEF3EF`, primária `#8CCBA9`).

## Tokens
- Cores: `--cor-fundo|cartao|texto|mudo|primaria|sobre-primaria|suave|borda|campo|erro|sucesso|aviso|info`.
- Espaços: `--e1..--e6` = 4, 8, 12, 16, 24, 32 px. Raios: 12 px (`--raio`), 20 px (`--raio-g`). Sombra suave `--sombra`. Toque mínimo 44 px (`--toque`).
- Tipografia: Manrope (títulos, `--fonte-titulo`) e Inter (texto, `--fonte-texto`) via `next/font` (servidas pelo app). Escala em rem: h1 1,75; h2 1,25; h3 1,0625; corpo 1; apoio 0,875; selo 0,75. A letra escala por `--escala` (100/112/125) na raiz.
- Tema: `data-tema` em `<html>` (sistema|claro|escuro). Preferências em `localStorage` (`levvaup:tema`, `levvaup:letra`), aplicadas por script inline no `<head>`.

## Componentes
`.card` (`.card-titulo`, `.card-valor`, `.card-apoio`; `.cartao` é sinônimo), `.selo-demo` ("Demonstração"), `EstadoVazio` (ícone + texto), botões `.botao` (primário), `.botao-sec`, `.botao-texto`, `.botao-perigo`, campos `label` + `.campo` + `.erro`, foco visível 3 px, `Navegacao` (barra inferior < 1024 px; lateral a partir de 1024 px), `Publico` (moldura das telas públicas).

## Contraste (WCAG 2.x, `node scripts/contraste.mjs`)

### Tema claro
    OK   11.69:1 (mín 4.5) texto / fundo #25332F em #F5F1E8
    OK   12.97:1 (mín 4.5) texto / cartão #25332F em #FFFDF8
    OK   5.70:1 (mín 4.5) texto discreto / fundo #53625C em #F5F1E8
    OK   6.32:1 (mín 4.5) texto discreto / cartão #53625C em #FFFDF8
    OK   7.03:1 (mín 4.5) botão primário (texto / verde) #FFFFFF em #28634F
    OK   6.24:1 (mín 4.5) link / fundo #28634F em #F5F1E8
    OK   6.91:1 (mín 4.5) link / cartão #28634F em #FFFDF8
    OK   7.06:1 (mín 4.5) texto / item ativo do menu #25332F em #A8C5AC
    OK   7.46:1 (mín 4.5) erro / cartão #A31D2B em #FFFDF8
    OK   6.42:1 (mín 4.5) sucesso / cartão #1E6B3A em #FFFDF8
    OK   7.01:1 (mín 4.5) aviso / cartão #7A4F00 em #FFFDF8
    OK   7.15:1 (mín 4.5) info / cartão #1F5A8A em #FFFDF8
    OK   3.48:1 (mín 3) borda de campo / cartão (não texto) #7C8C84 em #FFFDF8

### Tema escuro
    OK   15.77:1 (mín 4.5) texto / fundo #EEF3EF em #121A17
    OK   13.88:1 (mín 4.5) texto / cartão #EEF3EF em #1B2622
    OK   8.58:1 (mín 4.5) texto discreto / fundo #A9B8B1 em #121A17
    OK   7.56:1 (mín 4.5) texto discreto / cartão #A9B8B1 em #1B2622
    OK   9.90:1 (mín 4.5) botão primário (texto / verde) #0E1512 em #8CCBA9
    OK   9.47:1 (mín 4.5) link / fundo #8CCBA9 em #121A17
    OK   8.34:1 (mín 4.5) link / cartão #8CCBA9 em #1B2622
    OK   8.68:1 (mín 4.5) texto / item ativo do menu #EEF3EF em #2C4A3D
    OK   7.72:1 (mín 4.5) erro / cartão #FF9AA2 em #1B2622
    OK   8.68:1 (mín 4.5) sucesso / cartão #7FD39A em #1B2622
    OK   9.26:1 (mín 4.5) aviso / cartão #F0C070 em #1B2622
    OK   8.16:1 (mín 4.5) info / cartão #8FC1EB em #1B2622
    OK   4.46:1 (mín 3) borda de campo / cartão (não texto) #7C8D85 em #1B2622

Mínimo: 4,5:1 para texto; 3:1 para bordas de campos. Todos os pares acima passam.

## Marca
Nome **LevvaUp**, conceito **Vida em Família**. Logos em `public/marca/logo-claro|escuro.(svg|png)` (fundo transparente), trocados por tema em `components/Logo.tsx`. Limite: o SVG usa fonte do sistema; converter o texto em curvas fica como pendência. Ícones PWA (`public/icone-*.png`): coração branco em quadrado `#28634F` (`scripts/gerar-icones.mjs`).
