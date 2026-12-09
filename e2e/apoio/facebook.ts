import type { BrowserContext } from '@playwright/test';

/** Código fictício que o `FB.login` falso devolve (nunca vai à Meta). */
export const CODIGO_META_TESTE = 'codigo-ficticio-do-cadastro-incorporado';
export const IDS_META_TESTE = {
  business_id: '111111111111111',
  waba_id: '222222222222222',
  phone_number_id: '333333333333333',
};

/**
 * SDK falso: `FB.login` emite o FINISH do Cadastro Incorporado como se viesse de
 * www.facebook.com e devolve o código na resposta, como a janela da Meta faria.
 */
const SCRIPT_FALSO = `
(() => {
  window.__inicioFacebook = [];
  window.__loginFacebook = [];
  window.FB = {
    init(opcoes) { window.__inicioFacebook.push(opcoes); },
    login(aoResponder, opcoes) {
      window.__loginFacebook.push(opcoes);
      setTimeout(() => {
        window.dispatchEvent(new MessageEvent('message', {
          origin: 'https://www.facebook.com',
          data: JSON.stringify({ type: 'WA_EMBEDDED_SIGNUP', event: 'FINISH', data: ${JSON.stringify(IDS_META_TESTE)} }),
        }));
        aoResponder({ authResponse: { code: ${JSON.stringify(CODIGO_META_TESTE)} } });
      }, 50);
    },
  };
  window.fbAsyncInit && window.fbAsyncInit();
})();
`;

/**
 * Troca o SDK do Facebook por um falso (spec 006): nenhum teste toca a Meta. Qualquer outro
 * pedido a *.facebook.com é abortado e anotado. Devolve as páginas que pediram o SDK.
 */
export async function simularSdkFacebook(
  contexto: BrowserContext,
): Promise<{ pedidosSdk: string[]; outrosPedidos: string[] }> {
  const pedidosSdk: string[] = [];
  const outrosPedidos: string[] = [];
  await contexto.route(/^https:\/\/([\w-]+\.)*facebook\.(com|net)\//, (rota) => {
    outrosPedidos.push(rota.request().url());
    return rota.abort();
  });
  await contexto.route('https://connect.facebook.net/**', (rota) => {
    pedidosSdk.push(new URL(rota.request().frame().url()).pathname);
    return rota.fulfill({ status: 200, contentType: 'application/javascript', body: SCRIPT_FALSO });
  });
  return { pedidosSdk, outrosPedidos };
}
