# DATABASE — Vida em Família

Supabase (Postgres 17). Migrações em `supabase/migrations/`; 0001–0004 aplicadas no projeto de teste, 0005 em diante aplicadas pelo controlador após revisão.

| Migração | Conteúdo |
|---|---|
| `0001_fase1.sql` | Tabelas, RLS, gatilhos, bucket `avatars` |
| `0002_nome_limite.sql` | `check (char_length(nome) <= 120)` em `profiles` |
| `0003_familia.sql` | Família, membros, convites, dependentes, RPCs e RLS |
| `0004_dependentes_data.sql` | Gatilho: nascimento de dependente não pode ser futuro |
| `0005_pendencias.sql` | `tentativas_acesso` + `registrar_tentativa`; helpers das policies no schema `privado`; órfão sem repasse automático; `dependentes_sem_responsavel`, `assumir_dependente`; revoke de `rls_auto_enable` para anon |
| `0006_conteudo.sql` | Banco de conteúdo, papel `conteudo`, `privado.sou_conteudo()`, versões por gatilho, bucket `conteudo`, fontes/categorias/grupos/equipamentos e exemplos Demonstração |
| `0007_taco.sql` | **Gerada** por `scripts/gerar-sql-taco.py` de `supabase/dados/taco-4ed.json`: 597 alimentos da TACO 4ª ed. em `revisao` |
| `0008_editores.sql` | Colunas dos editores (receitas: conservação, congela, custo, substituições, alergênicos; exercícios: nível, fonte) e check `exercicio_publicado_revisado`: exercício só fica `publicado` com `revisao_profissional = 'revisado'` |

## Tabelas
### profiles — uma linha por conta (criada por gatilho no cadastro)
| Coluna | Tipo | Regra |
|---|---|---|
| id | uuid PK | → auth.users, apaga junto |
| nome | text not null | ≤ 120 |
| foto_path | text | sempre `{id}/avatar.webp` |
| nascimento | date | 18+ conferido no app |
| altura_cm | int | 50–260 |
| peso_kg | numeric(5,1) | 20–400, opcional |
| objetivo | text | manutencao, condicionamento, forca, mobilidade, habitos, sono, perda_peso_moderada |
| termos_versao | text | precisa ser a versão atual (`2026-11-25`) |
| aceite_termos_em | timestamptz | |
| criado_em / atualizado_em | timestamptz | `atualizado_em` por gatilho |

RLS: dono lê e altera a própria linha. Sem insert/delete pelo usuário. Membro da mesma família lê a linha **só** se o dono ligou `membros.compartilha_perfil` (policy "família lê perfil compartilhado"); ser admin da família não dá acesso.

### user_roles
`user_id`, `papel` ('admin' | 'conteudo', desde a 0006). RLS: usuário só vê o próprio papel; ninguém grava pelo app. Ser admin não dá acesso a `profiles`. `conteudo` = administrador de conteúdo (separado do admin da família), concedido só por SQL: `insert into public.user_roles (user_id, papel) values ('<uuid>', 'conteudo');`. Não dá acesso a `profiles`, família, dependentes nem convites.

### audit_events
`id`, `user_id` (sem FK, sobrevive à exclusão), `tipo` ('cadastro', 'exportacao', 'exclusao', 'assumiu_dependente'), `criado_em`. Só servidor. Sem dados clínicos.

### familias
`id`, `nome` (1–80), `criado_por`, `criado_em`. RLS: membro lê; admin altera só `nome`. Criação só por `criar_familia`.

### membros
`familia_id`, `user_id` (**unique**: uma família por conta), `papel` ('admin' | 'adulto'), `compartilha_perfil` (padrão false), `entrou_em`. RLS: lê quem é da mesma família. Escrita só por RPC.

### convites
`id`, `familia_id`, `email` (minúsculo, sem espaços), `papel`, `token_hash` (SHA-256 hex, unique; o token só existe no link), `criado_por`, `criado_em`, `expira_em` (padrão +7 dias), `aceito_em`, `aceito_por`. RLS: admin da família lê e apaga (cancela). Criação/aceite só por RPC.

### dependentes
`id`, `familia_id`, `nome` (1–120), `nascimento`, `criado_por`, `criado_em`, `atualizado_em` (gatilho). Sem login. RLS: só responsáveis (ainda membros da família) leem, alteram `nome`/`nascimento` e apagam. Criação só por `criar_dependente`.

### dependente_responsaveis
`dependente_id`, `user_id` (PK composta). RLS: responsável do dependente lê. Escrita só por RPC.

### tentativas_acesso (0005)
`chave` (SHA-256 de `cadastro:IP` ou `login:IP:e-mail`; nada em claro), `criado_em`. RLS ligada sem policies; sem grant para anon/authenticated. Só `registrar_tentativa(p_chave, p_max, p_janela_s)` (execute **só `service_role`**) mexe nela: trava a chave (advisory lock), apaga vencidos da chave e linhas com mais de 1 dia, conta e, se abaixo do limite, insere e devolve `true`.

## Conteúdo (0006/0007)
Fluxo `status`: `rascunho → revisao → publicado → arquivado`. O gatilho `privado.conteudo_status` recusa publicar sem passar por `revisao` (inclusive no insert) e, ao publicar, grava `publicado_em`, `revisado_em` e `revisado_por = auth.uid()`; sempre atualiza `atualizado_em`. As colunas de auditoria (`revisado_por`, `revisado_em`, `publicado_em`, `criado_em`) não se forjam: nascem vazias no insert e voltam ao valor antigo no update (só `revisado_por` pode ir a null, pelo `on delete set null` de auth.users). Editar o conteúdo de um item publicado o devolve a `revisao` e limpa `publicado_em` (sai da lista pública até nova publicação); arquivar um publicado é permitido. `demonstracao = true` nunca pode ficar `publicado` (check).

| Tabela | Colunas principais | Leitura (authenticated) | Escrita |
|---|---|---|---|
| fontes | sigla (única), nome, url, licenca | tudo | `conteudo` |
| categorias | tipo (alimento/receita/exercicio/midia/artigo), slug, nome, ordem; único (tipo, slug) | tudo | `conteudo` |
| grupos_musculares, equipamentos | nome (único), ordem | tudo | `conteudo` |
| midias | tipo (imagem/video/animacao), caminho no bucket (único), descricao_alt (obrigatória), origem, licenca, credito, categoria | `publicado` | `conteudo` |
| alimentos | nome, categoria (obrig.), fonte + fonte_ref (único), estado, preparo, porcao_ref_g (100), energia_kcal, proteina_g, lipidio_g, carboidrato_g, fibra_g, sodio_mg, `outros_nutrientes` jsonb (demais campos da TACO), `tracos` text[], descricao, conservacao, unidade_comercial, alergenicos (null = indisponível), midia | `publicado` | `conteudo` |
| substituicoes | alimento, substituto (≠), observacao | `publicado` | `conteudo` |
| receitas | titulo, categoria, descricao, porcoes (1–100), tempo_preparo_min, modo_preparo text[], midia | `publicado` | `conteudo` |
| receita_itens | receita, alimento, gramas (> 0), medida_caseira, ordem | se a receita for visível | `conteudo` |
| exercicios | nome, categoria, descricao, posicao_inicial/final, sequencia, orientacoes, erros_comuns, precaucoes (text[]), midia_inicio/fim/animacao/video, revisao_profissional (pendente/revisado) | `publicado` | `conteudo` |
| exercicio_grupos (principal), exercicio_equipamentos, exercicio_alternativas | ligações | se o exercício (e a alternativa) for visível | `conteudo` |
| artigos | titulo, slug (único), resumo, corpo, categoria, fonte, midia | `publicado` | `conteudo` |
| conteudo_versoes | tabela, registro_id, dados (jsonb da linha), autor (null = migração/servidor), criado_em | só `conteudo` | só gatilho |

Tabelas com fluxo têm também `status`, `demonstracao`, `revisado_por`, `revisado_em`, `publicado_em`, `criado_em`, `atualizado_em`. O papel `conteudo` lê tudo (inclusive rascunhos) e grava (policy "conteúdo gerencia" com `privado.sou_conteudo()`); anon não tem grant.

Versões: `privado.registrar_versao()` (security definer) grava um retrato a cada insert/update de fontes, categorias, grupos, equipamentos, mídias, alimentos, substituições, receitas, itens, exercícios e artigos. As ligações de exercício não têm versão própria. A carga da TACO também gera 597 versões (autor null).

Carboidrato sem check `>= 0`: a TACO calcula por diferença e traz 4 valores negativos (Corimba, Tucunaré, capa de contra-filé grelhada, fígado de frango), mantidos como publicados.

Dados iniciais: fontes TACO, TBCA e USDA FDC (só a TACO importada); 19 categorias de alimento, 10 de receita e 10 de exercício; 16 grupos musculares; 14 equipamentos; 10 receitas e 10 exercícios **Demonstração** em rascunho, sem ingredientes, valores ou orientações.

0007 (gerada; `python -I scripts/gerar-sql-taco.py`): categoria por regra explícita — grupo TACO direto; "Carnes e derivados" por palavra-chave (aves → bovinas → suínas e outras; caldos em tablete → temperos; sem regra = erro); "Verduras, hortaliças" → tubérculos (batata, mandioca, inhame, cará, polvilho, puba, pão de queijo), verduras (folhas e ervas) ou legumes; "Miscelâneas" → temperos (sal, shoyu, tempero) ou industrializados. O gerador falha se algum alimento ficar sem categoria; a migração falha se não entrarem os 597. Idempotente (`on conflict (fonte_id, fonte_ref) do nothing`).

## E3 (0009–0014)
Acesso: `privado.posso_perfil(user_id, dependente_id)` = a própria conta ou dependente sob minha responsabilidade; `privado.posso_casa(familia_id, user_id)` = minha família ou minha conta (uso individual).

| Tabela | Dono | Observações |
|---|---|---|
| `avaliacoes` | perfil | só respostas (jsonb < 16 KB); bloqueios e alertas recalculados no app; histórico (uma linha por envio); `criado_por = auth.uid()` |
| `refeicoes` | perfil **ou** família | momento, horário, receita/alimento/descrição, porções/gramas, `origem` manual/gerado, `feita_em` |
| `mercados`, `precos`, `orcamentos` | casa | preço sempre com `data`; `origem='compra'` só pela função `confirmar_compra` |
| `estoque_itens`, `estoque_movimentos` | casa | quantidade só muda por movimento (`movimentar_estoque`, gatilho de entrada inicial, `confirmar_compra`) |
| `listas_compras`, `lista_itens` | casa (família = compartilhada; `user_id` = individual) | uma linha por produto e unidade (`unique(lista_id, chave, unidade)`); `qtd_manual`, `qtd_cardapio` e `qtd_estoque` separados; `estoque_em` marca a confirmação (idempotente) |
| `treinos`, `treino_exercicios`, `sessoes_treino`, `sessao_series`, `atividades` | perfil | séries com repetições e carga; esforço e desconforto 0–10 |

Funções (security definer, `search_path=''`, só `authenticated`): `movimentar_estoque(item, tipo, qtd, motivo)` e `confirmar_compra(item, qtd, preco, mercado, local, validade)`. Categorias de mobilidade (M15) inseridas em `categorias` (tipo exercício).

## Funções da família (security definer, `search_path=''`, execute só para `authenticated`)
- Auxiliares das policies (schema `privado`, fora da API desde a 0005; usage+execute só para `authenticated`): `privado.minha_familia()`, `privado.sou_admin_da(f)`, `privado.sou_responsavel(d)` (responsável **e** membro da família do dependente). Leem `membros` sem RLS, o que evita recursão.
- As RPCs abaixo continuam chamáveis por qualquer logado (intencional): cada uma confere papel e família por dentro.
- `criar_familia(p_nome)`: nome 1–80; falha se já estiver em família; quem cria vira admin.
- `membros_da_familia()`: `user_id, nome, papel, compartilha_perfil` da própria família.
- `criar_convite(p_email, p_papel, p_token_hash)`: só admin; e-mail normalizado; papel admin|adulto; vale 7 dias.
- `aceitar_convite(p_token)`: recebe o token cru e calcula o SHA-256 no banco; e-mail **confirmado** em `auth.users` igual ao do convite, não usado, não expirado, conta sem família; trava a linha (aceite único).
- `remover_membro(p_user)`: trava a família, confere de novo que é admin; não a si; membro da mesma família. O resto fica com o gatilho `membro_saiu`.
- `sair_da_familia()`: trava a família e apaga o próprio vínculo; o resto fica com o gatilho `membro_saiu`.
- `definir_compartilhamento(p_compartilha)`: liga/desliga o compartilhamento do próprio perfil.
- `criar_dependente(p_nome, p_nascimento)`: nome 1–120, nascimento não futuro; quem cria vira responsável.
- `adicionar_responsavel(p_dependente, p_user)`: chamador responsável; alvo da mesma família.
- `dependentes_sem_responsavel()` (0005): só para admin; `id, nome` (nunca nascimento) dos dependentes da própria família sem nenhum responsável. Não-admin recebe lista vazia.
- `assumir_dependente(p_dependente)` (0005): só admin, só órfão da própria família; trava a família, vira responsável e grava `audit_events` `assumiu_dependente`.

Gatilho `membro_saiu` (after delete em `membros`, security definer; vale para RPCs e para exclusão da conta via cascade de `auth.users`): trava a família (se ela já foi apagada, não faz nada); tira as responsabilidades de quem saiu; família vazia → apagada (dependentes e convites juntos); sem admin → o membro mais antigo vira admin. Desde a 0005 **ninguém** herda dependente órfão: ele fica sem responsável (invisível a todos) até um admin assumir por `assumir_dependente`.

## Gatilhos
- `handle_new_user` (após insert em auth.users, security definer, `search_path=''`): cria `profiles` a partir dos metadados (nome ≤120, nascimento só se data válida, aceite só se vier versão dos termos). Nunca derruba o cadastro.
- `set_atualizado_em`: atualiza a data ao alterar perfil ou dependente.
- `dependentes` (0004): recusa data de nascimento no futuro, inclusive em edição direta.

## Storage
Bucket `conteudo` (0006): público para leitura por URL, 5 MB, webp/jpeg/png/gif/mp4/webm; envio, troca, remoção e listagem só para `privado.sou_conteudo()`.
Atenção: os arquivos do bucket `conteudo` são legíveis por URL por qualquer pessoa, **mesmo em rascunho** — nunca enviar nada sensível ou pessoal para lá.

Bucket `avatars` privado, 2 MB, só `image/webp`. Policy: cada conta lê/grava só a pasta `{auth.uid()}/`. Exibição por link assinado (1 h).

## Prova de isolamento
`tests/rls-conteudo.test.ts` prova que o usuário comum lê só conteúdo publicado e não grava, que o papel `conteudo` grava, gera versões e não lê perfis/família, e que só ele envia ao bucket `conteudo`. `tests/rls.test.ts` cria duas contas e confere que A não lê/altera dados nem fotos de B. Um segundo bloco prova o isolamento entre famílias, o compartilhamento de perfil, dependentes só para responsáveis e as recusas de convite (outro e-mail, expirado, reuso, já em família), a remoção pelo admin, a promoção de admin, os dependentes órfãos que não passam a ninguém (admin vê só o nome, assume e fica auditado), e a família apagada quando o último membro exclui a conta. Roda sozinho quando houver chaves no `.env.local`.
