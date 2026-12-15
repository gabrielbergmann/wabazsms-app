import type { BrowserContext } from '@playwright/test';

/** Código e `state` fictícios da volta da Meta (nunca vão à Meta). */
export const CODIGO_META_TESTE = 'codigo-ficticio-do-login-da-meta';
export const ESTADO_META_TESTE = 'state-ficticio-do-login-da-meta';
export const URL_LOGIN_META_TESTE = `https://www.facebook.com/v27.0/dialog/oauth?state=${ESTADO_META_TESTE}`;

/**
 * Página de login da Meta falsa (spec 006): quem chega nela volta na hora para a tela Contas
 * Meta, com o código, como a Meta faz depois de a pessoa marcar as BMs. Qualquer outro pedido
 * a *.facebook.com ou *.facebook.net é abortado e anotado: nenhum teste toca a Meta.
 */
export async function simularLoginMeta(
  contexto: BrowserContext,
): Promise<{ logins: string[]; outrosPedidos: string[] }> {
  const logins: string[] = [];
  const outrosPedidos: string[] = [];
  await contexto.route(/^https:\/\/([\w-]+\.)*facebook\.(com|net)\//, (rota) => {
    const requisicao = rota.request();
    if (requisicao.url() !== URL_LOGIN_META_TESTE || !requisicao.isNavigationRequest()) {
      outrosPedidos.push(requisicao.url());
      return rota.abort();
    }
    logins.push(requisicao.url());
    const volta = new URL('/integracoes/contas-meta', requisicao.headers().referer);
    volta.searchParams.set('code', CODIGO_META_TESTE);
    volta.searchParams.set('state', ESTADO_META_TESTE);
    return rota.fulfill({
      contentType: 'text/html',
      body: `<script>location.replace(${JSON.stringify(volta.toString())} + '#_=_')</script>`,
    });
  });
  return { logins, outrosPedidos };
}
