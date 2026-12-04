---
name: docker
description: >-
  Dockerfile multistage básico do wabazsms-app: estágio de build com Node LTS e pnpm,
  estágio final com nginx servindo os arquivos estáticos do Vite com fallback de SPA.
  Use ao criar ou alterar Dockerfile, .dockerignore, configuração do nginx do app,
  variáveis VITE_ no build da imagem ou ao investigar imagem que não sobe ou rota que dá
  404 após o deploy. Não use para deploy ou ação no EasyPanel (só com pedido explícito;
  ver guia docker-easypanel) nem para o site comercial (skill docker do wabazsms-landing).
---

# Docker (app estático)

## Visão geral

O app é SPA: a imagem só precisa servir `dist/`. Dois estágios: **build** (Node + pnpm,
`pnpm build`) e **final** (nginx com os arquivos estáticos). Versões conferidas em
02/12/2026: Node 26 LTS (26.14.0), pnpm 12.25.1, nginx estável 1.30.8.

## Regras (faça)

- Use multistage, `--frozen-lockfile` e cache do BuildKit; copie o pnpm da imagem oficial
  `ghcr.io/pnpm/pnpm` (receita da documentação do pnpm para imagem Node própria).

  ```dockerfile
  # syntax=docker/dockerfile:1
  FROM node:26-alpine AS build
  COPY --from=ghcr.io/pnpm/pnpm:12-alpine /opt/pnpm /opt/pnpm
  RUN for bin in pnpm pn pnpx pnx; do ln -s "/opt/pnpm/$bin" "/usr/local/bin/$bin"; done
  WORKDIR /app
  COPY package.json pnpm-lock.yaml ./
  # se existir pnpm-workspace.yaml, copie-o junto (a doc do pnpm avisa que a instalação congelada pode falhar sem ele)
  RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
      pnpm install --store-dir /var/cache/pnpm --frozen-lockfile
  COPY . .
  ARG VITE_API_URL
  ENV VITE_API_URL=$VITE_API_URL
  RUN pnpm build

  FROM nginx:1.30-alpine
  COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
  COPY --from=build /app/dist /usr/share/nginx/html
  EXPOSE 80
  ```

- Passe as variáveis `VITE_*` como **argumento de build**: o Vite as substitui no
  JavaScript durante o build; mudar no contêiner depois não tem efeito. Elas são
  públicas — nunca segredo.
- Configure o nginx com **fallback de SPA** (rota desconhecida devolve `index.html`) e
  cache longo só para `/assets/` (arquivos com hash).

  ```nginx
  server {
    listen 80;
    root /usr/share/nginx/html;

    location /assets/ {
      add_header Cache-Control "public, max-age=31536000, immutable";
      try_files $uri =404;
    }

    location / {
      add_header Cache-Control "no-cache";
      try_files $uri /index.html;
    }
  }
  ```

- Mantenha um `.dockerignore` com `node_modules`, `dist`, `.git`, `coverage`,
  `playwright-report`, `test-results`, `playwright/.auth`, `.env*`.
- Fixe a versão maior das imagens (`node:26-alpine`, `nginx:1.30-alpine`) e atualize de
  propósito, conferindo a versão estável na documentação oficial.
- Cabeçalhos de segurança (CSP, HSTS etc., RNF-08) e domínio: siga o guia
  `docker-easypanel.md` e a skill `seguranca`; não invente política sem a spec.

## Anti-padrões (não faça)

- Imagem de um estágio só com `node_modules` e `pnpm dev`/`vite preview` em produção.

  ```dockerfile
  # errado
  FROM node:26
  COPY . .
  RUN pnpm install && pnpm build
  CMD ["pnpm", "preview"]
  ```

- `ENV` com segredo, `.env` copiado para a imagem ou `VITE_*` com token.
- `try_files $uri $uri/ =404` no app: toda rota da SPA vira 404 ao recarregar a página.
- `corepack enable` sem conferir: a documentação do Node diz que o Corepack não é mais
  distribuído a partir do Node 25 (por isso a receita copia o pnpm da imagem oficial).
- Rodar `docker build`, `docker push` ou deploy no EasyPanel sem pedido explícito
  (constituição, seção 5).

## Referências

- Guia: `../wabazsms-docs/guias/tecnologias/docker-easypanel.md`
- Fontes: https://pnpm.io/docker · https://vite.dev/guide/env-and-mode ·
  https://hub.docker.com/_/nginx · https://hub.docker.com/_/node · https://nginx.org/en/download.html ·
  https://nodejs.org/download/release/latest-v25.x/docs/api/corepack.html
- PRD: `../wabazsms-docs/prd.md` (Stack técnica — Infra, RNF-08)
- Skills relacionadas: `.agents/skills/tecnologias/vite/`, `.agents/skills/seguranca/`,
  `.agents/skills/tecnologias/react-router/`
