---
name: vite
description: >-
  Configuração e uso do Vite 8 no wabazsms-app: vite.config.ts com React, React
  Compiler e Tailwind, alias @/ pelo tsconfig, variáveis VITE_ públicas e tipadas,
  proxy de desenvolvimento para a API com cookie de sessão e SSE, e build de produção
  estático. Use ao mexer em vite.config.ts, .env, import.meta.env, alias, proxy,
  porta, build, preview ou carregamento preguiçoso. Palavras-gatilho: vite, config,
  .env, VITE_, import.meta.env, alias, proxy, cookie em desenvolvimento, build, dist,
  preloadError. Não use para regras de chamada à API (consumo-api).
---

# Vite no wabazsms-app

## Visão geral

Vite 8 (build com Rolldown, transformação com Oxc) serve o app em desenvolvimento e
gera a SPA estática em `dist/`. O que mais dá problema aqui é segredo vazando por
`VITE_*` e cookie de sessão que "não pega" em desenvolvimento; esta skill evita os
dois.

## Regras (faça)

- **Um `vite.config.ts` com os três plugins.** No `@vitejs/plugin-react` 6 não há
  opção `babel`: o React Compiler entra pelo `@rolldown/plugin-babel`.

  ```ts
  export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), ''); // só no Node; não vai para o navegador
    return {
      plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
      resolve: { tsconfigPaths: true },
      server: {
        port: 5173,
        strictPort: true,
        proxy: { '/api': { target: env.API_URL_DESENVOLVIMENTO, changeOrigin: true } },
      },
    };
  });
  ```

- **Alias `@/` só no tsconfig** (`"paths": { "@/*": ["./src/*"] }`) com
  `resolve.tsconfigPaths: true`. Um lugar só; o shadcn/ui lê o mesmo.

- **`VITE_*` é público.** Pode: endereço da API, chave de site do Turnstile. Nunca:
  segredo de qualquer serviço. Declare cada variável em `src/vite-env.d.ts` (sem
  `import` no arquivo) com `strictImportMetaEnv`, e valide com Zod num módulo único.

  ```ts
  // src/app/configuracao.ts
  export const configuracao = z
    .object({ VITE_API_URL: z.string().min(1), VITE_TURNSTILE_CHAVE_SITE: z.string().min(1) })
    .parse(import.meta.env);
  ```

- **Em desenvolvimento a API é mesma origem pelo proxy.** `VITE_API_URL=/api`; o
  cookie `HttpOnly` e o SSE passam pelo proxy sem CORS. Se a API definir `Domain` no
  cookie, use `cookieDomainRewrite: 'localhost'` no proxy. `Secure` funciona em
  `localhost`. Porta e prefixo da API vêm da spec da API.

- **Build:** checagem de tipos antes do `vite build` (o Vite não checa tipos),
  `build.sourcemap` desligado, `index.html` servido com `Cache-Control: no-cache` e
  `assets/` com cache longo. Trate pedaço perdido após deploy:

  ```ts
  window.addEventListener('vite:preloadError', () => window.location.reload());
  ```

- **Variáveis só da configuração** (porta, alvo do proxy) ficam sem prefixo, em
  `.env.local`, lidas por `loadEnv`.

## Anti-padrões (não faça)

- Segredo em `VITE_*`: vai em texto puro no bundle.

  ```bash
  # errado
  VITE_MERCADO_PAGO_ACCESS_TOKEN=...
  ```

- Ler `import.meta.env.VITE_X` espalhado pelos componentes, ou tratar o valor como
  número/booleano sem converter (tudo chega como texto).
- `react({ babel: { plugins: [...] } })` ou `build.rollupOptions` de tutorial antigo.
- Alias duplicado em `resolve.alias` e no tsconfig.
- Apontar o app direto para a API em desenvolvimento (`VITE_API_URL=http://localhost:3000`)
  e "resolver" o CORS afrouxando a API.
- `vite preview` como servidor de produção; `server.host: true` sem necessidade.
- Rodar `pnpm dev` sem pedido explícito (constituição, seção 5).

## Referências

- Guia: `../wabazsms-docs/guias/tecnologias/vite.md`
- Constituição: `.agents/rules/AGENTS.md` (seções 5, 6, 11)
- Skills relacionadas: `tecnologias/react`, `tecnologias/tailwind-shadcn`,
  `tecnologias/vitest`, `tecnologias/docker`, `consumo-api`, `seguranca`
