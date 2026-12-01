# ROADMAP

Identificadores: macroetapas `E0`–`E5`; módulos `M00`–`M25` (ver `MINDMASTER.md`).

| Macro | Módulos | Critério de aceite |
|---|---|---|
| E0 Documentação | M00 | /docs completa; relatório PDF; tag `etapa-00` |
| E1 Fundação | M01, M02 (estrutura), M03 | Testes de isolamento entre contas e entre famílias aprovados no Supabase real; admin sem acesso automático a dados de outros adultos; dependentes só para responsáveis; ambiente de teste publicado; tag `etapa-01` |
| E2 Conteúdo e administração | M04, M06, M07, M12 | Publicar e editar conteúdo sem código, com revisão profissional e fontes registradas |
| E3 Planejamento, compras e treino | M05, M08, M09, M10, M11, M13, M14, M15 | Cálculos nutricionais conferidos; filtros de alergia e bloqueios de segurança testados; lista de compras consolidada correta — **concluída em teste (2026-12-01), aguardando auditoria externa** |
| E4 Bem-estar e acompanhamento | M16–M22 | Fluxo completo sem IA, testado no celular; relatórios PDF corretos |
| E5 IA, segurança e lançamento | M23, M24, M25 | IA desligável e fundamentada; backup restaurado com sucesso; publicação em produção aprovada |

## Etapa específica pendente
- **M02 Identidade visual completa**: será autorizada separadamente (o design atual **não** está aprovado).

## Regras
- Uma macroetapa só começa com autorização do Vitor e com o aceite da anterior registrado em `TESTS.md`.
- Produção (levvaup.com.br) só depois da aprovação dos testes de segurança.
- Cada macro termina com relatório PDF, commit e tag `etapa-0N`.
