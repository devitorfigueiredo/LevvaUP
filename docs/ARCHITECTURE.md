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
| Regras puras | `lib/*.ts` (senha, idade, perfil, cadastro, conta, foto, limite, rotas, url, convite) | Sem banco; 100% cobertas por testes Vitest |
| Acesso a dados | `lib/supabase/servidor.ts`, `navegador.ts`, `admin.ts` | `admin.ts` usa a chave service e é `server-only` |
| Regra de acesso | `middleware.ts` + `lib/rotas.ts` (`destino()`) | Sem login → /entrar; perfil incompleto → /completar-perfil; falha fecha |
| Telas | `app/` | Públicas na raiz; logadas no grupo `app/(app)/` com menu inferior |
| Banco | `supabase/migrations/` | Migrações versionadas; nunca editar uma já aplicada |

## Rotas
- Públicas: `/`, `/entrar`, `/criar-conta`, `/recuperar-senha`, `/nova-senha`, `/termos`, `/privacidade`, `/sair` (POST), `/auth/callback`, `/convite/[token]` (aceitar exige login e perfil completo).
- Só login (perfil pode estar incompleto): `/completar-perfil`, `/api/exportar`.
- Login + perfil completo: `/hoje`, `/alimentacao`, `/movimento`, `/evolucao`, `/mais`, `/mais/perfil`, `/mais/conta`, `/mais/familia`.

## Segurança e privacidade
- Isolamento em duas camadas: toda consulta usa o id de `getUser()` **e** a RLS do banco só libera a própria linha/pasta, o perfil de membros da família que ligaram o compartilhamento e os dependentes de que a pessoa é responsável. Escrita da família só por funções do banco.
- CPF: não é coletado.
- Limites (memória do processo): cadastro 5 / 10 min por IP; login 10 / 10 min por IP+e-mail.
- Família: ver `SECURITY.md` (quem vê o quê) e `DATABASE.md` (tabelas, funções, gatilho de saída).
- Compras e estoque (M09–M11): previstos como tabelas ligadas à `familia_id` (ou à conta), com a mesma regra de RLS por família. Não implementados.
- Link de retorno do login só aceita endereço do próprio site (anti open redirect).
- Cabeçalhos anti-cache da sessão preservados no middleware.
- Sem IA, sem API paga, sem anúncios, sem rastreadores.

## Variáveis de ambiente
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL` (embutidas no build), `SUPABASE_SERVICE_KEY` (só servidor). Modelo em `.env.example`.

## Publicação
Teste: GitHub privado (branch `main`) → deploy automático no Web App da Hostinger em https://teste.levvaup.com.br. Atrás do proxy, os redirects usam `NEXT_PUBLIC_SITE_URL` e o limitador usa `x-real-ip` (verificado em 2026-12-01). Produção (levvaup.com.br) só com aprovação.

## E3 — módulos de regras (sem IA)
- `lib/avaliacao.ts` (M05): perguntas por faixa etária, validação, bloqueios (meta de peso, restrição calórica, jejum, estimativa calórica, treino intenso, exercício), intensidade máxima, regiões com dor, alertas.
- `lib/cardapio.ts` (M08): filtros de restrição e alergia (alergênico desconhecido fica fora), geração determinística, alternativas, ingredientes escalados, estimativa TACO.
- `lib/compras.ts` (M09–M11): unidades-base, chave de produto, consolidação, desconto de estoque, embalagens, regeneração sem apagar manuais, WhatsApp, preço por kg/L/un, estatísticas com data, orçamento, validade.
- `lib/treino.ts` (M13–M14): divisões A/B/C/Full Body, exclusão por dor e equipamento, prescrição inicial, progressão conservadora, MET.
- `lib/contexto.ts`: perfil escolhido (eu/dependente), casa (família/conta) e avaliação para todas as telas.
- Rotas novas: `/avaliacao`, `/alimentacao` (cardápio), `/estoque`, `/compras`, `/compras/[id]`, `/mercados`, `/movimento`, `/movimento/treino/[id]`, `/movimento/mobilidade`. Compras entrou no menu principal.
