# wabazsms-app

Aplicação web do WabazSMS (React + Vite): área do cliente e painel da Cronn. Conversa com a
`wabazsms-api` por cookie de sessão; não guarda token no navegador.

- PRD técnico: [.spec/prd.md](.spec/prd.md) · specs: [.spec/specs/](.spec/specs/)
- Constituição (regras do repositório): [.agents/rules/AGENTS.md](.agents/rules/AGENTS.md)
- Protótipo visual: `../wabazsms-docs/prototipo/`

## Requisitos

- Node `>=26.1.0 <27`
- pnpm 12.25.1 (fixado em `packageManager`; não use npm, npx nem yarn)
- `wabazsms-api` rodando em `http://localhost:3333` para usar o app de verdade (os testes não
  precisam dela)

## Primeiros passos

```bash
pnpm install
cp .env.example .env.local   # opcional: só se a API não estiver em http://localhost:3333
pnpm dev                     # http://localhost:5180
```

Em desenvolvimento, `http://localhost:5180/_componentes` mostra o catálogo de componentes com
todos os estados. A página não existe no build de produção.

## Variáveis de ambiente

Todas as `VITE_*` são **públicas**: o Vite as embute no JavaScript entregue ao navegador.
Nunca coloque segredo nelas.

| Variável                    | Onde                  | Padrão                                                                                           | Para quê                                             |
| --------------------------- | --------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| `VITE_API_URL`              | build (`.env`, `ARG`) | `http://localhost:3333`                                                                          | Endereço da API, sem `/v1`                           |
| `VITE_TURNSTILE_CHAVE_SITE` | build (`.env`, `ARG`) | chave de teste `1x00000000000000000000AA` fora de produção; **obrigatória** no build de produção | Chave de site (pública) do Cloudflare Turnstile      |
| `API_URL`                   | contêiner (nginx)     | `http://localhost:3333`                                                                          | Endereço liberado na CSP (`connect-src` e `img-src`) |
| `LANDING_ORIGEM`            | contêiner (nginx)     | `http://*.lp.localhost:3333` (produção: `https://*.lp.cronn.dev`)                                | Origem das landings liberada em `frame-src` (prévia) |
| `ORVAL_OPENAPI`             | `pnpm api:gerar`      | `../wabazsms-api/openapi.json`                                                                   | Outro caminho para o OpenAPI, se preciso             |

## Comandos

| Comando                   | O que faz                                                                     |
| ------------------------- | ----------------------------------------------------------------------------- |
| `pnpm dev`                | Servidor de desenvolvimento na porta 5180                                     |
| `pnpm build`              | `typecheck` + build de produção em `dist/` (sem mapas de código)              |
| `pnpm preview`            | Serve o `dist/` na porta 4180                                                 |
| `pnpm format`             | Formata com Prettier                                                          |
| `pnpm format:check`       | Confere a formatação                                                          |
| `pnpm lint`               | ESLint (typescript-eslint estrito, React Hooks, fronteiras entre pastas)      |
| `pnpm typecheck`          | TypeScript estrito (app, configurações e e2e)                                 |
| `pnpm test`               | Vitest com cobertura (mínimo 80%; relatório HTML em `coverage/`)              |
| `pnpm test:cobertura`     | Atalho para o mesmo comando                                                   |
| `pnpm test:e2e`           | Playwright sobre o build de produção, com a API simulada                      |
| `pnpm test:e2e:integrado` | Playwright contra a API local real (ver abaixo)                               |
| `pnpm check`              | `format:check` + `lint` + `typecheck` + `test`: obrigatório antes de concluir |
| `pnpm api:gerar`          | Gera o cliente da API (Orval) a partir de `../wabazsms-api/openapi.json`      |

Na primeira vez, o e2e precisa do navegador: `pnpm exec playwright install chromium`.

### E2E integrado (spec 002, ADR-012)

`pnpm test:e2e:integrado` roda `e2e/integrado/` contra a API local de verdade. Antes, no
`../wabazsms-api`: compose de pé (Postgres, Redis, Mailpit), migrações, `pnpm seed:local` e a
API em modo simulado na porta 3333. O teste faz o build em `dist-e2e-integrado/` com
`VITE_API_URL=http://localhost:3333` e a chave de teste do Turnstile, sobe o preview na porta
5180 (o `APP_URL` local da API, por causa do CORS), cria a própria conta pelo cadastro e lê os
e-mails no Mailpit (`http://localhost:8125`). O script da Cloudflare é sempre trocado por um
falso (`e2e/apoio/turnstile.ts`): nenhum teste toca a Cloudflare no navegador. Sem a API, o
`globalSetup` para com a orientação.

## Cliente da API

O contrato vem do OpenAPI da API. Gere-o lá com `pnpm openapi:exportar` e rode aqui
`pnpm api:gerar`: o Orval escreve hooks do TanStack Query, modelos, esquemas Zod e mocks
(MSW e faker) em `src/compartilhado/api/gerado/`. Não edite essa pasta. Toda chamada passa por
`src/compartilhado/api/cliente-http.ts` (cookie de sessão, `Idempotency-Key`, Problem Details
convertidos em `ErroApi`).

Sessão, autenticação, conta, sessões, organização, equipe, convites e notificações já vêm do
cliente gerado. Só o saldo da carteira (`GET /v1/carteira`, spec 004 da API) ainda fica escrito
à mão num único arquivo, `src/compartilhado/api/contrato-provisorio.ts`: quando o OpenAPI
publicar a carteira, rode `pnpm api:gerar`, troque o uso no cabeçalho pelo hook gerado e apague
o arquivo. Os eventos do SSE (`GET /v1/eventos`) não estão no OpenAPI: o catálogo fica em
`src/compartilhado/api/sse.ts`.

## Estrutura

```text
src/
  app/                 # roteador, guardas, layouts, provedores, tempo real, catálogo (dev)
  compartilhado/
    api/               # cliente-http, ErroApi, SSE, contrato provisório (carteira), gerado/ (Orval)
    dominio/           # perfis e permissões
    hooks/             # sessão, permissão, copiar, idempotência, filtros na URL
    ui/                # componentes do design system (ui/base: shadcn, uso interno)
    utilitarios/       # cn, dinheiro, datas
  funcionalidades/     # uma pasta por área; uma não importa a outra
  testes/              # utilitários de teste (MSW, render com rotas)
e2e/                   # Playwright
docker/                # modelo do nginx
```

## Imagem Docker

`Dockerfile` multiestágio: build com Node 26 + pnpm e estágio final com
`nginx/nginx-unprivileged` (usuário sem root, porta 8080), fallback de SPA, cache longo em
`/assets/` e cabeçalhos de segurança (CSP, `X-Content-Type-Options`, `Referrer-Policy`,
`X-Frame-Options`). A CSP libera só `https://challenges.cloudflare.com` em `script-src` e
`frame-src`, para o Turnstile, as origens da Meta, a origem das landings (`LANDING_ORIGEM`) em
`frame-src`, para a prévia, e a API (`API_URL`) em `img-src`, para as miniaturas das landings.
Sem `VITE_TURNSTILE_CHAVE_SITE`, o build da imagem para.

```bash
docker build --build-arg VITE_API_URL=https://api.exemplo.test \
  --build-arg VITE_TURNSTILE_CHAVE_SITE=<chave de site do painel da Cloudflare> -t wabazsms-app .
docker run --rm -p 8080:8080 -e API_URL=https://api.exemplo.test \
  -e LANDING_ORIGEM='https://*.lp.exemplo.test' wabazsms-app
```

Build, publicação e deploy da imagem só com pedido explícito.
