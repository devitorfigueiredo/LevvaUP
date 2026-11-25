# Vida em Família (levvaup.com.br) — Desenho da Fase 1

Data: 2026-11-25 · Base: `Projeto_App_Saude_Familiar.pdf` (especificação 1.0) + decisões do Vitor nesta conversa.

## Intenção

App de saúde e bem-estar (alimentação, movimento, sono, água, evolução) que funciona **sem IA**, com conteúdo no banco e personalização por regras. Mobile-first, em português, instalável no celular (PWA). Sem anúncios, sem vendas, sem rastreadores.

A especificação manda construir por fases, sem pular etapas. Este documento cobre **só a fase 1**: login, perfil, permissões, navegação e visual. Aceite da fase: **duas contas não acessam os dados uma da outra.**

## Decisões do Vitor

- **Aberto ao público** (muda o "cadastro por convite familiar" do PDF).
- **Cada conta é só individual**: sem grupo de família, sem perfil infantil, sem lista de compras compartilhada.
- Cadastro **pelo Google** ou **por e-mail com nome, e-mail e CPF**.
- Foto de perfil.
- Senha: no mínimo 8 caracteres, com pelo menos 1 maiúscula, 1 minúscula e 1 caractere especial.
- Tecnologia: **Next.js + Supabase**, hospedado na Hostinger do Vitor, em **levvaup.com.br**.

## Objetivos da fase 1

1. Criar conta com Google ou com e-mail (nome, e-mail, CPF, data de nascimento, senha) e aceite de termos e privacidade.
2. Entrar, sair e recuperar a senha por e-mail.
3. Perfil: foto, nome, data de nascimento, altura, peso (opcional) e objetivo.
4. Menu inferior com Hoje | Alimentação | Movimento | Evolução | Mais. A tela Hoje mostra uma saudação; as outras mostram "em breve".
5. Visual base: modo claro e escuro, letra legível, botões grandes e contraste adequado.
6. Páginas de Termos de uso e Política de privacidade.
7. Em "Mais → Minha conta": exportar meus dados (arquivo JSON) e excluir minha conta (LGPD).
8. Pastas de documentação exigidas pelo PDF: MINDMASTER, ROADMAP, STATUS, DECISIONS, CONTENT_POLICY e TESTS.

## O que fica de fora

- Receitas, exercícios, cardápio, treinos, compras, diário, gráficos, IA e painel de conteúdo (fases 2 a 5).
- Triagem de saúde (sintomas, restrições, alergias): entra na fase 3, junto do motor de regras que usa esses dados.
- Grupo de família e perfil infantil (descartados pelo Vitor).

## O que seria um fracasso

- Uma conta conseguir ler o perfil, a foto ou qualquer dado de outra conta.
- O CPF aparecer na tela, nos registros (logs) ou em resposta de API.
- Uma pessoa menor de 18 anos conseguir criar conta.
- Conteúdo clínico inventado: textos de saúde ficam como "em breve" até passarem por revisão.

## Restrições

- Hostinger Cloud Startup, Web App Node com publicação automática pelo GitHub (o mesmo caminho do O Que Está Rolando). No `server`, não usar `await` no nível de topo.
- Dados de saúde são sensíveis pela LGPD: coletar o mínimo, explicar para que serve cada dado e permitir exportar e excluir.
- O administrador de conteúdo **não** tem acesso aos dados de saúde.
- Logs sem dado clínico e sem CPF.
- Chaves e segredos só no servidor (variáveis de ambiente da Hostinger).

## Abordagens consideradas

| Abordagem | Vantagem | Custo | Escolha |
|---|---|---|---|
| **Next.js + Supabase** | Funciona como app (troca de tela sem recarregar, PWA) e é organizado para as 5 fases. Login com Google e regras por linha prontos. | Primeira publicação de Next.js na Hostinger. | **Escolhida** pelo Vitor, e era também a sugestão do PDF |
| Express + Supabase | Caminho de publicação já testado no portal | Muito código à mão nas telas interativas das fases 3 e 4 | Não |
| PHP + MySQL da hospedagem | Sem serviço externo | Sem login Google nem regra por linha prontos; foge do padrão dos outros apps | Descartada |

## Como funciona

**Contas (Supabase Auth)**
- Google: botão "Entrar com Google". No primeiro acesso, uma tela pede a data de nascimento e o aceite dos termos antes de liberar o app.
- E-mail: o formulário roda numa ação do servidor (server action), que valida tudo antes de criar a conta: nome, e-mail, CPF com dígitos verificadores e sem repetição, idade de 18 anos ou mais, regra de senha e aceite. O Supabase manda o e-mail de confirmação.
- A regra de senha é conferida no navegador e de novo no servidor. A configuração de senha do Supabase também fica em mínimo de 8.

**Tabelas (fase 1)**
- `profiles` (id = usuário): nome, foto, nascimento, altura_cm, peso_kg (opcional), objetivo, aceite_termos_em, versão dos termos, criado_em e atualizado_em.
- `identities_private` (id = usuário): `cpf_hash` (HMAC-SHA256 com segredo do servidor, com índice único). O CPF em si **não é guardado**: o hash basta para impedir CPF repetido.
- `user_roles`: papel `admin` para uso futuro (painel de conteúdo da fase 2). Ser admin não dá leitura de `profiles`.
- `audit_events`: cadastro, exclusão de conta e exportação. Guarda só id, tipo e data.
- RLS ligada em todas as tabelas. `profiles`: cada pessoa lê e edita só a própria linha. `identities_private`: só o servidor acessa.

**Foto**
- Bucket **privado** `avatars`, com cada arquivo em `{user_id}/...`. A política permite que só o dono leia e grave. Para mostrar a foto, o app usa um link assinado de curta duração.
- O navegador reduz a foto antes de enviar: no máximo 512 px, em WebP, com limite de 2 MB.

**Telas**
- Públicas: `/` (apresentação curta + Entrar/Criar conta), `/entrar`, `/criar-conta`, `/recuperar-senha`, `/termos` e `/privacidade`.
- Logadas: `/hoje`, `/alimentacao`, `/movimento`, `/evolucao` e `/mais` (perfil, minha conta, sair). O middleware manda quem não está logado para `/entrar`.

**Visual**
- As cores e tamanhos ficam definidos num lugar só, em variáveis CSS, com modo claro e escuro. A cor de base é o verde-petróleo do PDF até a identidade visual final chegar. Áreas de toque têm no mínimo 44 px.

**PWA**
- Manifest com ícone provisório. O app é instalável. Funcionamento offline e limpeza do cache ao sair ficam na fase 4, que é onde o PDF coloca o PWA.

**Ambientes**
- Projeto Supabase **separado** só para este app, porque são dados de saúde e não devem ficar misturados com o Prancha OS ou com o portal. Repositório privado no GitHub. Publicação na Hostinger com o domínio levvaup.com.br.

## Testes de aceite

1. Conta A não lê nem altera o `profiles` da conta B, nem a foto em `avatars/B/` (teste automatizado contra o Supabase com dois usuários).
2. Regra de senha: casos válidos e inválidos (teste unitário).
3. CPF: dígitos válidos e inválidos, e CPF repetido recusado (teste unitário + teste no servidor).
4. Pessoa com menos de 18 anos é recusada, tanto pelo e-mail quanto pelo Google.
5. O CPF não aparece em nenhuma resposta nem em nenhum log (busca no código e teste da resposta).
6. Excluir conta remove perfil, foto e hash do CPF. Exportar gera o JSON só com os próprios dados.
7. Teste manual no celular: cadastro, login, foto, os 5 menus e os modos claro e escuro.
Cada evidência fica registrada em `docs/TESTS.md`.

## Pendências que dependem do Vitor (bloqueiam a publicação, não o código)

- Criar o projeto no Supabase. O plano grátis permite 2 projetos por organização; se já houver 2, isso custa dinheiro e precisa de aprovação.
- Criar as credenciais do Google (Google Cloud Console) para o login com Google.
- Criar o Web App na Hostinger e apontar levvaup.com.br para ele.
- Conta de e-mail para envio (SMTP), para a confirmação de cadastro não cair no limite do Supabase.
- Nome final, identidade visual e revisão jurídica dos Termos e da Privacidade.
- Comandos do ChatGPT que o Vitor vai enviar: podem alterar este desenho.

## Decisões minhas (o Vitor pode corrigir)

- Só maiores de 18 anos.
- CPF só no cadastro por e-mail, guardado apenas como hash e nunca exibido.
- Triagem de saúde fica na fase 3, não na 1.
- Exportar e excluir conta já entram na fase 1, porque o app é aberto ao público.
- Supabase próprio, separado dos outros projetos.
- Termos e Privacidade com texto inicial escrito por mim, marcado para revisão.
- Pasta do projeto: `Downloads/CLoude/levvaup`.
- O app é pessoal, não de uma das empresas, então não ganha cartão no Início do OS. Se o Vitor quiser o cartão, é só pedir.
