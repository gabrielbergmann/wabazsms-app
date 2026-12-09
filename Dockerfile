# syntax=docker/dockerfile:1

# Estágio 1: build do Vite (Node 26 LTS + pnpm 12 da imagem oficial do pnpm).
FROM node:26-alpine AS build
COPY --from=ghcr.io/pnpm/pnpm:12-alpine /opt/pnpm /opt/pnpm
RUN for bin in pnpm pn pnpx pnx; do ln -s "/opt/pnpm/$bin" "/usr/local/bin/$bin"; done
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
    pnpm install --store-dir /var/cache/pnpm --frozen-lockfile
COPY . .
# Variáveis VITE_* são públicas e embutidas no JavaScript durante o build: nunca segredo.
ARG VITE_API_URL=http://localhost:3333
ENV VITE_API_URL=$VITE_API_URL
# Chave de site do Turnstile (pública, do painel da Cloudflare). Obrigatória: sem ela o
# build de produção para aqui, em vez de gerar um app que não abre (spec 002, ADR-016).
ARG VITE_TURNSTILE_CHAVE_SITE
ENV VITE_TURNSTILE_CHAVE_SITE=$VITE_TURNSTILE_CHAVE_SITE
RUN test -n "$VITE_TURNSTILE_CHAVE_SITE" || { echo "Informe --build-arg VITE_TURNSTILE_CHAVE_SITE." >&2; exit 1; }
RUN pnpm build

# Estágio 2: nginx sem root (usuário nginx, porta 8080) servindo só os arquivos estáticos.
FROM nginx/nginx-unprivileged:1.30-alpine
# Endereço da API liberado na CSP (connect-src e img-src). O envsubst da imagem troca ${API_URL}
# no modelo ao subir o contêiner, então a mesma imagem serve qualquer ambiente (ADR-011).
ENV API_URL=http://localhost:3333
# Origem das landings liberada em frame-src, para o iframe da prévia (spec 007, ADR-004).
# Produção: https://*.lp.cronn.dev.
ENV LANDING_ORIGEM=http://*.lp.localhost:3333
COPY docker/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
