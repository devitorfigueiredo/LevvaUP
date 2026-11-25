# ARCHITECTURE — Vida em Família

## Visão geral
```
Celular / navegador (PWA)
        │  HTTPS
        ▼
Hostinger — Web App Node (levvaup.com.br)
  Next.js 15 (App Router, React 19, TypeScript)
  ├─ middleware.ts ........ sessão + regra de acesso (lib/rotas.ts)
  ├─ páginas (app/) ........ servidor renderiza; formulários = server actions
  └─ app/api/exportar ...... download LGPD
        │  chave anon (navegador/servidor, sob RLS)
        │  chave service (só servidor, arquivo server-only)
        ▼
Supabase (projeto próprio, a criar)
  ├─ Auth: e-mail+senha e Google
  ├─ Postgres com RLS em todas as tabelas
  └─ Storage: bucket privado "avatars"
```

## Camadas
| Camada | Onde | Regra |
|---|---|---|
| Regras puras | `lib/*.ts` (senha, cpf, idade, perfil, cadastro, conta, foto, limite, rotas) | Sem banco; 100% cobertas por testes Vitest |
| Acesso a dados | `lib/supabase/servidor.ts`, `navegador.ts`, `admin.ts` | `admin.ts` usa a chave service e é `server-only` |
| Regra de acesso | `middleware.ts` + `lib/rotas.ts` (`destino()`) | Sem login → /entrar; perfil incompleto → /completar-perfil; falha fecha |
| Telas | `app/` | Públicas na raiz; logadas no grupo `app/(app)/` com menu inferior |
| Banco | `supabase/migrations/` | Migrações versionadas; nunca editar uma já aplicada |

## Rotas
- Públicas: `/`, `/entrar`, `/criar-conta`, `/recuperar-senha`, `/nova-senha`, `/termos`, `/privacidade`, `/sair` (POST), `/auth/callback`.
- Só login (perfil pode estar incompleto): `/completar-perfil`, `/api/exportar`.
- Login + perfil completo: `/hoje`, `/alimentacao`, `/movimento`, `/evolucao`, `/mais`, `/mais/perfil`, `/mais/conta`.

## Segurança e privacidade
- Isolamento entre contas em duas camadas: toda consulta usa o id de `getUser()` **e** a RLS do banco só libera a própria linha/pasta.
- CPF: nunca guardado; só HMAC-SHA256 com `CPF_SEGREDO` (servidor), para impedir CPF repetido.
- Limite de 5 tentativas de cadastro por IP a cada 10 min (memória do processo).
- Link de retorno do login só aceita endereço do próprio site (anti open redirect).
- Cabeçalhos anti-cache da sessão preservados no middleware.
- Sem IA, sem API paga, sem anúncios, sem rastreadores.

## Variáveis de ambiente
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL` (embutidas no build), `SUPABASE_SERVICE_KEY`, `CPF_SEGREDO` (só servidor). Modelo em `.env.example`.

## Publicação (pendente)
GitHub privado → deploy automático no Web App da Hostinger (`npm run build` / `npm start`), domínio levvaup.com.br. Antes do primeiro deploy, conferir atrás do proxy da Hostinger: origem usada nos redirects e IP real para o limitador.
