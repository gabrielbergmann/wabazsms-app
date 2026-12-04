/*
 * Script do Cloudflare Turnstile com renderização explícita (spec 002, ADR-002): carregado
 * direto da Cloudflare só nas telas que mostram o desafio, uma vez por página.
 */

/** Ações aceitas pela API (spec 002 da API, ADR-013). */
export type AcaoTurnstile = 'cadastro' | 'login' | 'redefinicao';

export interface OpcoesWidgetTurnstile {
  sitekey: string;
  action: AcaoTurnstile;
  language: string;
  /** O app só tem tema claro: o widget não segue o tema escuro do sistema. */
  theme: 'light';
  callback: (token: string) => void;
  'expired-callback': () => void;
  'error-callback': () => void;
}

/** Parte da API `window.turnstile` usada pelo app. */
export interface ApiTurnstile {
  render: (elemento: HTMLElement, opcoes: OpcoesWidgetTurnstile) => string | undefined;
  reset: (idWidget: string) => void;
  remove: (idWidget: string) => void;
}

declare global {
  interface Window {
    turnstile?: ApiTurnstile;
  }
}

export const URL_SCRIPT_TURNSTILE =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
export const TEMPO_LIMITE_SCRIPT_MS = 10_000;

let carregamento: Promise<ApiTurnstile> | null = null;

/** Promessa única por página; numa falha, a próxima chamada tenta de novo (RF08). */
export function carregarTurnstile(): Promise<ApiTurnstile> {
  if (window.turnstile !== undefined) return Promise.resolve(window.turnstile);
  carregamento ??= new Promise<ApiTurnstile>((resolver, rejeitar) => {
    const script = document.createElement('script');
    script.src = URL_SCRIPT_TURNSTILE;
    script.async = true;

    function falhar(motivo: string) {
      clearTimeout(limite);
      script.remove();
      carregamento = null;
      rejeitar(new Error(motivo));
    }

    const limite = setTimeout(() => {
      falhar('O script do Turnstile não carregou no tempo limite.');
    }, TEMPO_LIMITE_SCRIPT_MS);

    script.addEventListener('load', () => {
      if (window.turnstile === undefined) {
        falhar('O script do Turnstile carregou sem a API.');
        return;
      }
      clearTimeout(limite);
      resolver(window.turnstile);
    });
    script.addEventListener('error', () => {
      falhar('O script do Turnstile não carregou.');
    });
    document.head.append(script);
  });
  return carregamento;
}
