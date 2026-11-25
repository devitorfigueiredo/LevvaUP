# Etapa 01 (E1) — Conclusão: família, cadastro sem CPF, infraestrutura e segurança

Data: 2026-11-25. Base: auditoria da Etapa 00 (colada pelo Vitor, vinda do ChatGPT), que **substitui** duas decisões anteriores: "só individual" → estrutura familiar; "CPF obrigatório no e-mail" → sem CPF.

## Intenção
Uso familiar, sem fim comercial. Separar **conta de acesso** (login), **grupo familiar** e **perfis individuais** (inclusive dependentes sem login), com privacidade de saúde por padrão. Uma pessoa pode usar sozinha, sem família.

## Fora desta etapa
Bibliotecas (alimentos, receitas, exercícios), módulo de compras (só previsto na arquitetura), identidade visual completa (só estrutura de tokens), dados de saúde de dependentes (vêm com os módulos M05+), fotos de dependentes.

## Decisões (minhas, revisáveis)
- **Conta**: só adultos (18+) têm login. Identificação interna = `auth.users.id` (uuid). Cadastro: nome, e-mail, nascimento, senha (mesma regra), aceite. Google continua.
- **CPF removido**: sai o campo, `lib/cpf.ts`, a tabela `identities_private` e `CPF_SEGREDO`. Como nenhuma migração foi aplicada, a `0001` é editada.
- **Família**: uma conta pertence a **no máximo uma família**. Papéis: `admin` (administrador familiar) e `adulto`. Quem cria a família vira admin.
- **Privacidade**: admin **não** vê dados de saúde de outros adultos. O que a família vê de um adulto: nome e papel. O perfil (altura, peso, objetivo, nascimento) só aparece para a família se o próprio adulto ligar "Compartilhar meu perfil com a família" (`membros.compartilha_perfil`, padrão desligado).
- **Convites**: admin gera convite para um e-mail. O app mostra um link de uso único (válido 7 dias) para copiar ou mandar pelo WhatsApp (sem serviço pago). Só a conta com aquele e-mail aceita. Token guardado só como hash SHA-256.
- **Dependentes** (crianças ou adultos sem login): pertencem à família e são vistos/editados **só pelos responsáveis** (`dependente_responsaveis`). Quem cria vira responsável; um responsável pode adicionar outro membro da família como responsável. Sem login, sem metas de emagrecimento, calorias, jejum ou suplementos (regra registrada para os módulos futuros).
- **Sair/remover**: admin remove membros (não a si mesmo). Ao sair, se o admin era o único admin e há outros membros, o mais antigo vira admin. Se a família fica vazia, ela e seus dependentes são apagados (aviso na tela). Excluir conta = sair da família antes.
- **Compras e estoque**: módulo principal futuro, ligado à `familia_id` (ou à conta, para quem usa sozinho). Só documentado.
- **Login**: limite de tentativas por IP+e-mail no app (10 a cada 10 min), além do limite nativo do Supabase.
- **Proxy**: redirects passam a usar `NEXT_PUBLIC_SITE_URL` como base (não dependem do Host que o proxy repassa). IP real: cabeçalho confirmado na publicação.
- **Ambientes**: Supabase "LevvaUp Teste" (dados fictícios) agora; produção em projeto separado depois dos testes (ver custos). Hostinger: Web App de teste no domínio temporário; produção em levvaup.com.br só após aprovação.

## Banco (nova migração `0003_familia.sql`)
- `familias(id, nome ≤80, criado_por, criado_em)`
- `membros(familia_id, user_id unique, papel admin|adulto, compartilha_perfil bool, entrou_em)`
- `convites(id, familia_id, email, papel, token_hash unique, criado_por, criado_em, expira_em, aceito_em, aceito_por)`
- `dependentes(id, familia_id, nome ≤120, nascimento, criado_por, criado_em, atualizado_em)`
- `dependente_responsaveis(dependente_id, user_id)`
- Funções `security definer` com `search_path=''`: `minha_familia()`, `sou_admin_da(f)`, `sou_responsavel(d)`, e RPCs `criar_familia(nome)`, `membros_da_familia()` (só id, nome, papel, compartilha), `criar_convite(email, papel, token_hash)`, `aceitar_convite(token_hash)`, `remover_membro(user)`, `sair_da_familia()`, `criar_dependente(nome, nascimento)`, `adicionar_responsavel(dep, user)`.
- RLS em tudo; escrita sensível só por RPC. `profiles` ganha leitura por membro da mesma família **somente** com `compartilha_perfil = true`.

## Telas
- `Mais → Família` (`/mais/familia`): sem família → criar; com família → membros, convites (admin), compartilhar meu perfil, dependentes, sair.
- `/convite/[token]`: pública; logado com perfil completo aceita; senão orienta a entrar/criar conta com o e-mail convidado e voltar ao link.

## Testes de segurança (Supabase real, contas de teste sem privilégio)
Os 6 de isolamento entre contas + isolamento entre famílias, admin sem acesso a saúde de adultos, compartilhamento ligado/desligado, dependentes só para responsáveis, convite (e-mail errado, expirado, reuso), fotos, recuperação de senha, exclusão, exportação, limite de tentativas, redirects atrás do proxy (na publicação).
