# TESTS

Evidências de aceite, por fase. Cada teste: data, o que foi verificado, resultado.

## Fase 1

- 2026-11-25 Tarefa 3: `tests/perfil.test.ts` passa (6 testes; suíte: 27 passed, 6 skipped). `tests/rls.test.ts` PENDENTE: pulado até existir projeto Supabase com chaves no `.env.local`; migração `supabase/migrations/0001_fase1.sql` ainda não aplicada.
- 2026-11-25 Tarefa 5: `tests/cadastro.test.ts` passa (7 testes; suíte: 37 passed, 6 skipped). `npm run build` ok; /criar-conta, /entrar, /recuperar-senha respondem 200 no dev. Verificações manuais, todas pendente: projeto Supabase: criar conta, confirmar e-mail, entrar, sair (POST /sair), recuperar senha (link → /nova-senha), mesmo CPF em outro e-mail → "CPF já cadastrado", e-mail já usado → mensagem genérica.
- 2026-11-25 Tarefa 6: `tests/completar-perfil.test.ts` passa (5 testes). Verificações manuais, todas pendente: projeto Supabase + credenciais Google: entrar com conta Google nova → completar perfil → /hoje; menor de 18 → "É preciso ter 18 anos ou mais" e nada gravado; Google com o mesmo e-mail de conta criada por e-mail → mesma conta (mesmo `id`); botão Sair na tela de completar perfil.
- 2026-11-25 Tarefa 7: `tests/validar-perfil.test.ts` passa (validarPerfil e fotoAceita). Verificações manuais, todas pendente (exigem projeto Supabase e login): celular a 375px: menu inferior de 5 itens (item ativo, altura, área segura), modo escuro do sistema; Perfil: salvar nome/altura/peso "72,5"/objetivo e recarregar; trocar foto com foto da câmera (HEIC do iPhone deve dar a mensagem de formato), foto nova aparece sem recarregar, upload com falha mantém a foto anterior; Hoje mostra "Olá, {primeiro nome}" e a foto; Sair em Mais.
- 2026-11-25 Tarefa 8: `tests/conta.test.ts` passa (confirmacaoValida; suíte: 57 passed, 6 skipped); tsc e `npm run build` ok. Dev: /termos e /privacidade 200; /api/exportar e /mais/conta sem sessão → 307 /entrar; `/?conta=excluida` mostra "Conta excluída.". Verificações manuais, todas pendente: projeto Supabase + login: exportar → JSON sem CPF/hash (e com evento 'exportacao'); excluir com texto errado → erro; excluir com EXCLUIR → volta a `/` com aviso, login com a mesma conta falha, foto some do bucket, mesmo CPF cadastra de novo.
- 2026-11-25 Tarefa 8, grep `cpf` em app e lib: só ocorrências em validação (lib/cpf, lib/cadastro), hash e formulário de criar-conta, e no texto da Privacidade; nenhum `console.*` registra o CPF (o único `console.error` perto de código de CPF está em app/criar-conta/acoes.ts e registra id do usuário e mensagem na falha do deleteUser; o fluxo de exclusão não loga CPF).

- 2026-11-25 Revisão final: `tests/rotas.test.ts` (16 casos de roteamento: /sair, /api/exportar e /completar-perfil com perfil incompleto, redirects) e caso de nome com 121 caracteres. Migração `0002_nome_limite.sql` ainda não aplicada (sem projeto Supabase). Testes manuais continuam pendentes: projeto Supabase; em /completar-perfil, conferir Excluir minha conta e Baixar meus dados.

## Etapa 00
- 2026-11-25: `npx vitest run` → 74 passed, 6 skipped (o arquivo `rls.test.ts` pula sem Supabase). `npx tsc --noEmit` sem erros. `npm run build` ok. Capturas das telas públicas em `docs/relatorios/telas/`. Nenhuma funcionalidade alterada nesta etapa.

## Etapa 01
- Tarefa 3 (telas de família): `tests/rotas.test.ts` cobre `/convite/...` público (anônimo, logado incompleto, logado completo). Verificações manuais, todas PENDENTE (exigem projeto Supabase com a migração 0003 aplicada e duas contas com e-mails confirmados):
  - Criar família em /mais/familia (a conta vira administrador); nome vazio ou com mais de 80 caracteres → erro.
  - Convidar por e-mail: o link aparece uma vez (Copiar e Enviar pelo WhatsApp funcionam); recarregar a página não mostra o link de novo; o convite aparece em pendentes e pode ser cancelado.
  - Aceitar com o e-mail certo → entra na família e cai em /mais/familia; com outro e-mail, link expirado, já usado ou token errado → "Convite inválido, expirado, já usado ou para outro e-mail."; anônimo em /convite/{token} → explica e leva a Entrar/Criar conta.
  - Interruptor de compartilhamento: desligado, o outro membro não lê o perfil; ligado, lê altura, peso, objetivo e nascimento.
  - Dependentes: adicionar (nome e nascimento passado; data futura → erro), mostra só nome e idade; adicionar outro responsável; um membro sem responsabilidade não vê o dependente.
  - Remover membro (só administrador); sair da família com confirmação; o último membro vê o aviso e, ao sair, família e dependentes somem; sair sendo o único administrador promove outro.
  - Excluir a conta de quem está em família (o gatilho do banco cuida da saída).
  - Exportar dados: o JSON traz `familia` (nome, papel, compartilha_perfil; `null` sem família) e `dependentes` (nome, nascimento).

## Etapa 01 (E1) — testes no Supabase real (projeto levvaup-teste, contas fictícias), 2026-11-26
Ambiente: Supabase `levvaup-teste` (conta vitor.verdini, São Paulo, grátis), migrações 0001–0004 aplicadas sem erro; app local (`npm run dev`) ligado a esse projeto.

| Teste | Como | Resultado |
|---|---|---|
| Suíte automática completa | `npx vitest run` com chaves do projeto de teste | **93 passaram, 0 pulados** |
| Isolamento entre contas (6 casos) | `tests/rls.test.ts`, sessões anon sem privilégio | passou |
| Isolamento entre famílias, admin × adultos, compartilhamento liga/desliga, dependentes × responsáveis, convites (outro e-mail, expirado, reuso, já em família), remoção, promoção de admin, dependente órfão, exclusão do último membro | `tests/rls.test.ts` (bloco família) | passou |
| Avisos de segurança do Supabase | Security Advisor | 0 erros; 14 avisos esperados (RPCs chamáveis por logados, conferem permissão por dentro; `rls_auto_enable` criada pelo próprio Supabase) |
| Login e sair | navegador, conta Ana | ok; após sair, /hoje → /entrar |
| Criar família, convidar, link | navegador | ok; link mostrado uma vez; convite pendente listado |
| Aceitar convite | navegador, conta Bruno (e-mail convidado) | ok; anônimo vê "entre ou crie conta"; Bruno vê só nome/papel dos membros, sem controles de admin e sem o dependente da Ana |
| Dependente | navegador | "Lia Teste, 8 anos", responsável Ana |
| Exportação | `/api/exportar` logado | 200, anexo, `no-store`, inclui família e dependentes, sem CPF |
| Troca de senha | /nova-senha logado | senha fraca recusada com motivos; senha forte salva |
| Exclusão de conta | /mais/conta, conta Bruno | aviso de família exibido; "excluir" minúsculo recusado; "EXCLUIR" apaga e mostra "Conta excluída."; banco: Bruno removido, família mantida com Ana admin, dependente mantido, auditoria `cadastro/exportacao/exclusao` |
| Limite de login | 11 tentativas erradas | 10 × "E-mail ou senha incorretos"; 11ª "Muitas tentativas…" |
| Recuperação de senha (pedido) | /recuperar-senha | mensagem genérica (não revela se o e-mail existe) |

Pendentes:
- Login com Google: depende das credenciais OAuth.

- Foto de perfil pelo celular (câmera/HEIC): não testada nesta rodada.

## E2 — 2026-11-30 (Supabase de teste, contas fictícias)
| Teste | Resultado |
|---|---|
| Suíte completa (`npx vitest run`) após aplicar 0005–0008 | **188 passaram, 0 pulados** |
| Limite persistente (5 ok / 6ª recusada; anon e logado sem acesso à função) | passou |
| Dependente órfão: admin vê só o nome, não lê dados até assumir; assumir auditado | passou |
| Conteúdo: usuário lê só publicado e não grava; `conteudo` grava e não lê perfil/família/dependente/convite (com controle positivo) | passou |
| Auditoria de revisão não forjável; editar publicado volta à revisão; itens de receita ocultos até publicar; versões só para `conteudo` | passou |
| Exercício não publica sem revisão profissional (check no banco) | passou |
| Cálculos: nutrição com valores TACO reais, parcial com indisponível, escala de porções, conversões, CSV/JSON | passou |
| Navegador: painel /admin com dados reais (busca, incompletos), publicar 1 alimento de teste, ficha na biblioteca (celular) | ok |
| Contraste AA (claro e escuro) | todos os pares passam (DESIGN_SYSTEM.md) |
Pendentes: login com Google, fotos (decisão: por último).

## Pós-E2 — 2026-11-30 (site de teste https://teste.levvaup.com.br, contas fictícias)
| Teste | Resultado |
|---|---|
| Páginas públicas 200; áreas privadas redirecionam para `https://teste.levvaup.com.br/entrar` (host certo atrás do proxy); `?proximo=//evil.com` bloqueado; `Cache-Control: no-store` | ok |
| Login da conta fictícia Ana; biblioteca mostra o alimento publicado; `/api/exportar` 200 (chave de serviço ok) | ok |
| SMTP próprio: pedido em /recuperar-senha para a conta fictícia "SMTP Teste" (nao-responda@levvaup.com.br) → e-mail chegou na caixa | ok |
| Link do e-mail aberto em **outro navegador** (fluxo PKCE do /auth/callback) | **falhou** (caía em /entrar) → corrigido com `/auth/confirmar` (token_hash) e modelos de e-mail novos |
| `/auth/confirmar` com token inválido → /recuperar-senha; token real → /nova-senha com sessão; senha fraca recusada; senha forte salva → /hoje; mesmo link de novo → recusado | ok |
| Suíte `npx vitest run` | 188 passaram (teste da TACO ajustado: 597 = em revisão + 1 publicado de propósito no teste) |
| IP real atrás do proxy (rota temporária, já removida): `x-forwarded-for` forjado (9.9.9.9) chega em 1º lugar; `x-real-ip` forjado é sobrescrito pelo IP real | limitador passou a usar `x-real-ip` (fallback: último valor do `x-forwarded-for`); `tests/url.test.ts` cobre o caso forjado |

## E3 — 2026-12-01 (Supabase de teste, contas e dados fictícios)
| Teste | Resultado |
|---|---|
| Suíte completa (`npx vitest run`) após 0009–0014 | **245 passaram, 0 falharam** |
| RLS E3 no banco real (`tests/rls-e3.test.ts`): isolamento entre famílias; outro adulto da família não vê avaliação/treinos; só o responsável grava pelo dependente; `criado_por` não forjável; refeição da família visível só à família; estoque só por movimento (saída maior que o saldo recusada; outra família não movimenta); lista familiar compartilhada e individual privada; produto duplicado recusado; mercado de outra família recusado; confirmar compra 2× não duplica estoque nem preço; preço de compra não forjável | 6/6 passaram |
| Avaliação (cenários fictícios: adulto sedentário, esportista, criança, adolescente, gestante, idoso com e sem liberação, sintoma, dor persistente, transtorno alimentar, diabetes) | 15 testes passaram |
| Cardápio (vegetariano, vegano, alergias por alergênico/categoria/traços/informação ausente, sem glúten, sem lactose, frutos do mar, não gosta; rotação; alternativas; escala; estimativa e parcial) | 11 testes passaram |
| Compras/estoque/preços (unidades, equivalentes, consolidação, desconto, embalagens, regeneração sem apagar manual, WhatsApp, preço por kg/L/un, estatísticas e preço antigo, orçamento, substituição econômica, validade) | 14 testes passaram |
| Treino/atividades (divisão, equipamento, dor, prescrição, progressão conservadora, MET, frequência) | 10 testes passaram |
| Navegador (Ana e dependente Lia, 8 anos, alergia a ovo): avaliação dinâmica sem gestação e com rotina escolar; emagrecimento recusado; cardápio sem receitas com ovo; almoço sem opção avisado (antes de corrigir alergênico do arroz); troca só com alternativas seguras; ingredientes levados à lista consolidada; produto manual mantido ao regerar; compra confirmada → estoque 1 kg e preço R$ 6,49; saída de 200 g com histórico; treino montado só com exercícios sem equipamento; sessão registrada e progressão "+1 repetição"; caminhada sem calorias (criança); mobilidade com aviso educativo | ok |
| Build de produção (`next build`) | ok |
| Responsividade | capturas 390 px e 1280 px no relatório |
Pendentes: imagens dos exercícios (fotos por último); exercícios com revisão profissional; código de barras e nota fiscal (só estrutura).
