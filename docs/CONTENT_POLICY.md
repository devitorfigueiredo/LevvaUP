# CONTENT_POLICY — LevvaUp · Vida em Família

## Fluxo editorial
rascunho → revisão técnica → aprovação → publicação → revisão periódica → arquivamento

- Nenhum conteúdo de saúde vai ao ar sem revisão e aprovação registradas (quem revisou, quando, fonte).
- Quem edita conteúdo **não** acessa dados de saúde de usuários.
- O painel administrativo (M04) registra versões e permite voltar à anterior.

## Regras gerais
- **Não inventar conteúdo clínico.** Sem conteúdo revisado, a tela diz "em breve" ou informa a limitação.
- Não diagnosticar, não prescrever, não prometer cura ou resultado.
- Linguagem simples, em português, acolhedora e sem culpa.
- Sem anúncios, vendas ou rastreadores. Uso familiar, sem fim comercial.
- Termos de uso e Política de privacidade: texto provisório até revisão jurídica.

## Fontes de referência (conferir versão vigente)
Guia Alimentar para a População Brasileira (gov.br/saude) · TBCA (tbca.net.br) / TACO · OMS (who.int) · Anvisa (gov.br/anvisa) · rótulo do fabricante quando aplicável.

## Por tipo de conteúdo (módulos futuros)
| Conteúdo | Exigência antes de publicar |
|---|---|
| Alimentos (M06) | Fonte e versão da tabela; valores por 100 g; alergênicos; cru × cozido |
| Receitas (M07) | Foto real ou licenciada; ingredientes em gramas; rendimento; alergênicos; cálculo conferido; "não garantimos ausência de contaminação cruzada" |
| Exercícios (M12–M15) | Revisão de profissional de educação física; fotos início/fim corretas; contraindicações e critérios de interrupção |
| Suplementos (M17) | Dose de rótulo, evidência, interações, data de revisão; nada automático para menores, gestantes ou pessoas com doença crônica |
| Sono e hábitos (M16, M18) | Orientações gerais; sinais de alerta encaminham para avaliação profissional |

## Menores e dependentes
- Sem metas de emagrecimento, calorias, jejum ou suplementos automáticos.
- Brincadeiras, hábitos e alimentação variada; responsável decide o que aparece.

## Imagens
- Fotos próprias com consentimento, mídia licenciada ou imagem gerada **com revisão humana** (exercícios exigem revisão profissional: imagens geradas podem ter erros anatômicos).
- Nunca copiar imagem da internet sem licença. Guardar crédito e licença de cada mídia.
- Versões WebP/AVIF, miniaturas e texto alternativo obrigatórios.
- Diversidade de idades adultas, corpos e níveis de habilidade, sem estereótipos.

## Sinais de alerta (texto fixo, revisado)
Perda de controle urinário/intestinal, dormência íntima, fraqueza progressiva, dor no peito, desmaio, sonolência persistente ou suspeita de apneia → orientar atendimento profissional ou urgência. Dor diária moderada bloqueia progressões intensas e sugere avaliação.

## E3
- Cardápio, treino e mobilidade usam só conteúdo **publicado** (revisado). Exercício publicado exige revisão profissional (check no banco).
- Ambiente de teste: receitas "Teste —" e 21 alimentos TACO foram publicados só para demonstrar o fluxo (`scripts/demo-e3.mjs`); não valem como conteúdo revisado e não vão para produção.
- Alimento com alergênicos não informados fica fora do cardápio de quem tem alergia; a equipe deve preencher `alergenicos` na revisão.
- Mobilidade e postura: conteúdo educativo, nunca tratamento fisioterapêutico nem promessa de cura (aviso fixo na tela).
- Estimativas (calorias do dia, gasto por MET) são aproximações rotuladas; não aparecem para crianças, adolescentes ou quem relatou transtorno alimentar.
