# SECURITY — LevvaUp · Vida em Família

Dados de saúde são **sensíveis** (LGPD). Segurança e privacidade valem desde a E1, em todos os módulos.

## Princípios
1. **Mínimo necessário:** coletar só o que o módulo usa. CPF **não** é coletado; a identificação é interna (uuid da conta).
2. **Privado por padrão:** cada perfil só é visto pelo dono. Compartilhar com a família é escolha explícita do adulto.
3. **Duas camadas:** o servidor sempre usa o id de `getUser()` **e** o banco (RLS) só libera o que a regra permite. Uma falha numa camada não abre dados.
4. **Falha fechada:** erro ao conferir sessão ou perfil = sem acesso.
5. **Sem terceiros:** sem anúncios, rastreadores, IA ou API paga. Logs sem dado clínico.

## Contas e sessão
- Login por e-mail+senha ou Google (Supabase Auth). Só maiores de 18 têm conta.
- Senha: mínimo 8, com maiúscula, minúscula e caractere especial (conferida no navegador e no servidor).
- Limites: cadastro 5 tentativas / 10 min por IP; login 10 tentativas / 10 min por IP+e-mail; mais o limite nativo do Supabase. Persistente no banco (`tentativas_acesso`, chave em SHA-256, função só para o servidor). Se o banco falhar, o app permite e registra só o código do erro.
- Redirecionamentos usam `NEXT_PUBLIC_SITE_URL` e só aceitam destinos do próprio site (anti open redirect).
- Cabeçalhos anti-cache da sessão preservados (evita sessão servida a outra pessoa por cache).

## Família e menores
| Quem | Vê | Não vê |
|---|---|---|
| Adulto (dono) | tudo do próprio perfil | — |
| Membro da família | nome e papel dos membros; perfil de quem ligou "compartilhar" | perfil privado de outros adultos |
| Administrador familiar | o mesmo que um membro + convites; pode convidar e remover | **dados de saúde de outros adultos sem compartilhamento** |
| Responsável por dependente | dados do dependente | dependentes de que não é responsável |
| Administrador, com dependente órfão | só o **nome** em "Dependentes sem responsável" | nascimento e dados, até assumir (ação explícita, auditada como `assumiu_dependente`) |
| Outra família | nada | tudo |

- Convites: link de uso único, 7 dias, só para o e-mail convidado; o banco guarda só o hash SHA-256 do token.
- Dependentes não têm login. Regras para menores nos módulos futuros: sem metas de emagrecimento, calorias, jejum ou suplementos automáticos; conteúdo geral e encaminhamento profissional.
- Dependente órfão (o único responsável saiu ou excluiu a conta): ninguém recebe acesso automático.
- Funções auxiliares das policies ficam no schema `privado`, fora da API.
- Escrita sensível da família só por funções do banco (`security definer`, `search_path` vazio) que conferem papel e família.

## Dados e armazenamento
- RLS ligada em todas as tabelas. Chave `service` só em código `server-only`.
- Fotos em bucket privado, pasta por conta (`{uid}/`), link assinado de 1 h; caminho sempre montado a partir do uid.
- Bucket `conteudo` (mídia das bibliotecas) é público: arquivos legíveis por URL mesmo em rascunho, então nada sensível ou pessoal pode ser enviado para lá; envio só pelo papel `conteudo`.
- LGPD: exportar dados (JSON) e excluir conta disponíveis em Mais → Minha conta (e na tela de completar perfil). Excluir conta = sair da família, apagar fotos e conta.
- `audit_events`: guarda só id da conta, tipo e data (cadastro, exportação, exclusão, assumiu_dependente).

## Ambientes
- **Teste:** projeto Supabase separado, só dados fictícios e contas de teste. Nunca usar dados reais da família em teste.
- **Produção:** projeto separado, criado só após aprovação dos testes de segurança.
- Segredos só nas variáveis de ambiente da Hostinger e em `.env.local` (fora do Git). Nunca em relatórios, commits ou conversas.

## Testes de segurança obrigatórios (E1)
Ver `TESTS.md`: isolamento entre contas (6), entre famílias, admin × adultos, compartilhamento, dependentes × responsáveis, convites (e-mail errado, expirado, reuso, já em família), fotos, recuperação de senha, exclusão, exportação, limite de tentativas, redirects atrás do proxy.

## E3 — regras de segurança e privacidade
- Dados de saúde (avaliação, refeições pessoais, treinos, sessões, atividades) só para o dono ou para o responsável pelo dependente; o admin familiar não vê os de outros adultos.
- Itens compartilhados (lista, estoque, mercados, preços, refeição da família) não carregam dado de saúde, alergia nem quem pediu.
- Bloqueios recalculados a cada leitura a partir das respostas; não há coluna de bloqueio que possa ser forjada.
- Estoque e preço de compra só mudam por funções do banco que conferem a casa; a confirmação de compra é idempotente.
- Sintomas relevantes suspendem sugestões de exercício; dor persistente tira exercícios da região; menores e gestantes sem metas de peso, restrição calórica ou jejum.

## Dívidas conhecidas
- IP real atrás do proxy: resolvido em 2026-12-01 (`x-real-ip`).
- Usuário pode alterar a própria data de nascimento direto no banco (idade é autodeclarada); reavaliar na M05.
- Termos e Privacidade sem revisão jurídica.
