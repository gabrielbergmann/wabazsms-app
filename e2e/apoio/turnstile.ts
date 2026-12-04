import type { BrowserContext } from '@playwright/test';

/** Chave de site e token fictícios oficiais da Cloudflare (sempre passam). */
export const CHAVE_SITE_TURNSTILE_TESTE = '1x00000000000000000000AA';
export const TOKEN_TURNSTILE_TESTE = 'XXXX.DUMMY.TOKEN.XXXX';

/** Script falso: `render` entrega o token na hora e `reset` entrega de novo. */
const SCRIPT_FALSO = `
(() => {
  const widgets = new Map();
  let proximo = 1;
  const entregar = (opcoes) => setTimeout(() => opcoes.callback(${JSON.stringify(TOKEN_TURNSTILE_TESTE)}), 50);
  window.turnstile = {
    render(elemento, opcoes) {
      const id = 'widget-' + proximo++;
      widgets.set(id, opcoes);
      elemento.setAttribute('data-acao', opcoes.action);
      entregar(opcoes);
      return id;
    },
    reset(id) {
      const opcoes = widgets.get(id);
      if (opcoes) entregar(opcoes);
    },
    remove(id) {
      widgets.delete(id);
    },
  };
})();
`;

/**
 * Troca o script da Cloudflare por um falso (spec 002, ADR-012): nenhum teste toca a
 * Cloudflare. Devolve a lista de páginas que pediram o script (RNF03).
 */
export async function simularTurnstile(contexto: BrowserContext): Promise<string[]> {
  const pedidos: string[] = [];
  await contexto.route('https://challenges.cloudflare.com/**', (rota) => {
    const pagina = rota.request().frame().url();
    pedidos.push(new URL(pagina).pathname);
    return rota.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: SCRIPT_FALSO,
    });
  });
  return pedidos;
}
