# MINDMASTER — LevvaUp · Vida em Família

## Objetivo
App de saúde e bem-estar **para uso familiar, sem finalidade comercial**: alimentação, movimento, sono, hidratação, compras e evolução. Funciona **sem IA**, com conteúdo no banco e personalização por regras. Mobile-first, em português, instalável (PWA), modo claro e escuro. Sem anúncios, vendas ou rastreadores.

- **Marca proposta:** LevvaUp. **Conceito:** Vida em Família. Domínio: levvaup.com.br.
- **Base:** `Projeto_App_Saude_Familiar.pdf` (especificação 1.0) + auditorias das etapas (vindas do planejamento no ChatGPT) + `DECISIONS.md`.

## Regras permanentes
1. Documentação em `/docs` atualizada a cada alteração (MINDMASTER, ROADMAP, STATUS, ARCHITECTURE, DATABASE, DECISIONS, TESTS, CHANGELOG, DESIGN_SYSTEM, CONTENT_POLICY, SECURITY).
2. Executar **só a etapa autorizada**; ao concluir, aguardar aprovação.
3. Preservar tudo o que já foi aprovado; nunca reconstruir do zero.
4. Programação tradicional; nada depende de IA ou API paga.
5. Segurança e privacidade desde o início (LGPD; saúde é dado sensível; menores com regras próprias).
6. Fim de cada etapa: `docs/relatorios/etapa-NN.pdf`, Mindmaster atualizado, commit + tag `etapa-NN`.

## Identificadores
- **Macroetapas:** `E0` a `E5` (entregas aprovadas pelo Vitor; relatório `etapa-0N.pdf`).
- **Módulos:** `M00` a `M25` (blocos independentes dentro das macroetapas).
- Nunca reutilizar um identificador.

## Estrutura de pessoas (desde E1)
```
Conta de acesso (login, 18+)  ──1:0..1──  Família (grupo)
        │                                    │
        └── Perfil individual (privado)      ├── Membros: admin familiar | adulto
                                             ├── Convites (link único, 7 dias)
                                             └── Dependentes (sem login) ── responsáveis
```
- Uma pessoa pode usar o app sozinha, sem família.
- O administrador familiar **não** vê dados de saúde de outros adultos; só o que cada adulto compartilhar.
- Dependentes (crianças e pessoas sem login) só são vistos pelos responsáveis. Sem metas de emagrecimento, calorias, jejum ou suplementos automáticos para menores.

## Macroetapas e módulos
| Macro | Módulos | Situação |
|---|---|---|
| **E0** Documentação | M00 Documentação e Mindmaster | aprovada com ressalvas |
| **E1** Fundação | M01 Arquitetura e infraestrutura · M02 Identidade visual · M03 Perfis familiares | aprovada parcialmente (M02 concluído na E2) |
| **E2** Conteúdo e administração | M02 (conclusão) · M04 Painel administrativo · M06 Biblioteca de alimentos · M07 Biblioteca de receitas · M12 Biblioteca ilustrada de exercícios · banco de mídia | concluída em teste |
| **E3** Planejamento, compras e treino | M05 Avaliação individual · M08 Planejamento alimentar · M09 Geladeira, freezer e despensa · M10 Lista inteligente de compras · M11 Supermercados, preços e orçamento · M13 Musculação · M14 Esportes · M15 Mobilidade e postura | concluída em teste, aguardando auditoria |
| **E4** Bem-estar e acompanhamento | M16 Sono e recuperação · M17 Suplementos · M18 Hidratação e hábitos · M19 Histórico de saúde · M20 Calendário e lembretes · M21 Evolução e gráficos · M22 Relatórios em PDF | não iniciada |
| **E5** IA, segurança e lançamento | M23 IA opcional · M24 Segurança e backups · M25 Testes finais e publicação | não iniciada |

Segurança e privacidade (M24) são aplicadas em todos os módulos desde a E1; o M24 consolida backups e auditoria.

## Módulo principal: Compras (M09 + M10 + M11)
**Implementado na E3** (M09 estoque, M10 lista, M11 preços e orçamento), ligado à família ou à conta de quem usa sozinho. Escopo:
compras compartilhadas · lista automática pelo cardápio · estoque doméstico · controle de validade · comparação de preços · histórico de compras · orçamento semanal e mensal · custo por refeição · substituições alimentares · higiene e limpeza · leitura de código de barras e de notas fiscais (estrutura preparada, não implementada) · exportação para WhatsApp e PDF.

## Dependências entre módulos
- M01 (arquitetura) e M03 (perfis/família) sustentam tudo.
- M02 (identidade visual) antes do conteúdo visual de M06, M07 e M12.
- M04 (painel) antes de publicar conteúdo de M06, M07 e M12.
- M06 → M07 → M08 → M10 → M11; M09 alimenta M10.
- M05 (avaliação) antes de M08, M13, M14 e M15.
- M16 a M21 dependem de M03 e alimentam M22.
- M23 (IA) por último e desligável.

## Onde estamos
| Macro | Situação |
|---|---|
| E0 | aprovada com ressalvas (auditoria 2026-11-25) |
| E1 | concluída em teste (site https://teste.levvaup.com.br) |
| E2 | concluída em teste; pendências resolvidas em 2026-11-30 e 2026-12-01 (Hostinger, SMTP, recuperação de senha, IP real) |
| E3 | concluída em teste em 2026-12-01; relatório `docs/relatorios/etapa-03.pdf`; aguardando auditoria externa |

## Integração (E3)
```
Perfil → Avaliação (M05) → Cardápio (M08) → Estoque (M09) → Lista de compras (M10) → Preços e orçamento (M11)
Perfil → Avaliação (M05) → Exercícios (biblioteca E2) → Treino (M13) → Sessão e atividade (M13/M14) → Evolução (E4)
```
Fotos e login com Google ficam por último (decisão do Vitor). Detalhes em `STATUS.md`.
