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

## 2026-11-25/26 — Etapa 01 (E1), após a auditoria da Etapa 00
Substituem as decisões de 2026-11-25 sobre "só individual" e CPF.
- **Uso familiar, sem fim comercial.** Separação entre conta de acesso, família (grupo) e perfis individuais; uso individual continua possível.
- **Sem CPF.** Cadastro: nome, e-mail, data de nascimento, senha e aceite; identificação interna pelo uuid da conta. Tabela de hash de CPF removida.
- Contas só para maiores de 18; crianças e pessoas sem login entram como **dependentes**, vistos só pelos responsáveis.
- Uma conta pertence a no máximo uma família. Papéis: administrador familiar e adulto.
- **Privacidade:** o administrador não vê dados de saúde de outros adultos. Perfil visível à família só se o adulto ligar o compartilhamento (padrão desligado).
- **Convites** por link de uso único (7 dias), só para o e-mail convidado e confirmado; enviado por "Copiar" ou WhatsApp; o banco guarda só o hash do token e confere o token dentro do banco.
- **Saída da família** tratada no banco (gatilho): vale para sair, ser removido ou excluir a conta. Sem admin → o membro mais antigo vira admin; dependente sem responsável → passa aos admins; família vazia → apagada com dependentes (aviso na tela).
- Convite só é aceito por conta com perfil completo (18+ e termos aceitos).
- Limite de tentativas de login (10 / 10 min por IP+e-mail) além do de cadastro.
- Redirecionamentos pela `NEXT_PUBLIC_SITE_URL`.
- **Supabase:** a conta atual já usa os 2 projetos grátis; Prancha OS e Radar não são tocados. Decisão do Vitor: conta Supabase nova e grátis só do LevvaUp, com projeto de teste agora e de produção depois.
- **Identidade:** LevvaUp como marca proposta, Vida em Família como conceito; design atual não aprovado; logo com fundo transparente em `public/marca/`.
- **Módulo de compras** (M09–M11) previsto na arquitetura, ligado à família; não implementado.
- Numeração: macroetapas E0–E5 e módulos M00–M25.
