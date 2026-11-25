# STATUS

Atualizado em 2026-11-25.

## Etapa 00 — Mindmaster e documentação: **concluída, aguardando aprovação**

## Etapa 01 — Login, perfil, permissões, navegação: **código pronto, aguardando aprovação**
| # | Tarefa | Situação |
|---|---|---|
| 1 | Esqueleto, visual base e documentação | concluído |
| 2 | Regras puras: senha, idade | concluído |
| 3 | Banco, RLS, bucket e gate | código pronto; **bloqueado**: migrações não aplicadas e teste RLS pulado até criar o projeto Supabase |
| 4 | Clientes Supabase e middleware | concluído |
| 5 | Cadastro por e-mail, login e recuperação | concluído; testes manuais pendentes (Supabase) |
| 6 | Google e completar perfil | concluído; testes manuais pendentes (Supabase + credenciais Google) |
| 7 | Menu de 5 telas, perfil e foto | concluído; testes manuais pendentes (Supabase + celular) |
| 8 | Minha conta, termos e privacidade | concluído; testes manuais pendentes (Supabase) |
| 10 | Cadastro sem CPF, limite de login, redirects pela URL do site (Etapa 01 família, Tarefa 1) | concluído; testes manuais pendentes |
| 9 | Publicar em levvaup.com.br | **não iniciado** (depende do Vitor e de autorização) |

## Bloqueios (dependem do Vitor)
1. Autorizar a criação do projeto Supabase "Vida em Família" (US$ 0/mês pela consulta de custo).
2. Credenciais OAuth do Google.
3. Web App Node na Hostinger + domínio levvaup.com.br + repositório GitHub privado.
4. Conta SMTP para e-mails de confirmação (opcional no início).
5. Revisão jurídica de Termos e Privacidade; contato de privacidade.

## A fazer ao publicar (Tarefa 9)
- Conferir origem dos redirects e IP real atrás do proxy da Hostinger.
- Variáveis `NEXT_PUBLIC_*` presentes antes do build.
- Redirect URLs do Supabase: `https://levvaup.com.br/auth/callback**`.
