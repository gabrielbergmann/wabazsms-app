import { z } from 'zod';

/** Chave de site de TESTE oficial da Cloudflare (sempre passa). Pública; só fora de produção. */
export const CHAVE_SITE_TURNSTILE_TESTE = '1x00000000000000000000AA';

const esquemaConfiguracao = z.object({
  VITE_API_URL: z
    .url({ protocol: /^https?$/, error: 'VITE_API_URL deve ser um endereço http(s).' })
    .default('http://localhost:3333')
    .transform((url) => url.replace(/\/+$/, '')),
  VITE_TURNSTILE_CHAVE_SITE: z
    .string({ error: 'VITE_TURNSTILE_CHAVE_SITE é obrigatória no build de produção.' })
    .regex(/^[\w-]{10,100}$/, { error: 'VITE_TURNSTILE_CHAVE_SITE inválida.' }),
});

interface Ambiente {
  readonly VITE_API_URL?: unknown;
  readonly VITE_TURNSTILE_CHAVE_SITE?: unknown;
  readonly PROD?: unknown;
}

function vazioComoAusente(valor: unknown): unknown {
  return valor === '' ? undefined : valor;
}

/**
 * Lê e valida as variáveis públicas (VITE_*) num único lugar. A chave do Turnstile é
 * obrigatória em produção; fora dela, sem valor, vale a chave de teste oficial (spec 002,
 * ADR-016).
 */
export function lerConfiguracao(ambiente: Ambiente) {
  const chaveTurnstile = vazioComoAusente(ambiente.VITE_TURNSTILE_CHAVE_SITE);
  const { VITE_API_URL, VITE_TURNSTILE_CHAVE_SITE } = esquemaConfiguracao.parse({
    VITE_API_URL: vazioComoAusente(ambiente.VITE_API_URL),
    VITE_TURNSTILE_CHAVE_SITE:
      chaveTurnstile === undefined && ambiente.PROD !== true
        ? CHAVE_SITE_TURNSTILE_TESTE
        : chaveTurnstile,
  });
  return { urlApi: VITE_API_URL, chaveSiteTurnstile: VITE_TURNSTILE_CHAVE_SITE };
}

export const configuracao = lerConfiguracao(import.meta.env);
