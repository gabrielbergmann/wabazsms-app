/// <reference types="vite/client" />

interface ViteTypeOptions {
  strictImportMetaEnv: unknown;
}

interface ImportMetaEnv {
  /** Endereço da API, sem /v1. Público: embutido no build. */
  readonly VITE_API_URL?: string;
  /** Chave de site do Cloudflare Turnstile. Pública; obrigatória no build de produção. */
  readonly VITE_TURNSTILE_CHAVE_SITE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
