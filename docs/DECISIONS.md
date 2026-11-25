# DECISIONS

Decisões da fase 1 (spec `docs/superpowers/specs/2026-11-25-fase1-design.md`).

## 2026-11-25
- Aberto ao público (muda o "cadastro por convite familiar" do PDF).
- Cada conta é só individual: sem grupo de família, perfil infantil ou compras compartilhadas.
- Cadastro pelo Google ou por e-mail (nome, e-mail, CPF, nascimento, senha) com aceite de termos e privacidade.
- Senha: mínimo de 8 caracteres, com 1 maiúscula, 1 minúscula e 1 caractere especial; conferida no navegador e no servidor.
- Tecnologia: Next.js + Supabase, hospedado na Hostinger em levvaup.com.br.
- Só maiores de 18 anos.
- CPF só no cadastro por e-mail, guardado apenas como HMAC-SHA256 (nunca o CPF), nunca exibido nem registrado em log.
- Triagem de saúde fica na fase 3, junto do motor de regras.
- Exportar dados e excluir conta (LGPD) já entram na fase 1.
- Supabase próprio, separado do Prancha OS e do portal, por serem dados de saúde.
- Foto em bucket privado `avatars` (`{user_id}/...`), link assinado de curta duração; reduzida no navegador (512 px, WebP, até 2 MB).
- Administrador de conteúdo não tem acesso a dados de saúde.
- PWA com manifest e ícone provisório; offline e limpeza de cache ficam na fase 4.
- Termos e Privacidade com texto inicial marcado para revisão jurídica.
- O app é pessoal, não de uma das empresas: sem cartão no Início do OS.

## 2026-11-25 — Regras permanentes (Etapa 00, vindas do planejamento no ChatGPT)
- Desenvolvimento por etapas numeradas (00, 01, ...); só a etapa autorizada é executada; aguardar aprovação.
- Cada etapa termina com relatório PDF em `docs/relatorios/etapa-NN.pdf`, Mindmaster atualizado e commit + tag `etapa-NN`.
- Programação tradicional; nada depende de IA ou API paga.
- A fase 1 do PDF passa a se chamar Etapa 01. Seu código foi feito antes destas regras e fica preservado, aguardando aprovação.
- Nomes do trigger de perfil truncados em 120 caracteres para respeitar o limite do banco sem derrubar o cadastro pelo Google.
