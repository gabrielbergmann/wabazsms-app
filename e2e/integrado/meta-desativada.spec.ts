import { expect, test } from '@playwright/test';
import type { ConfiguracaoDoisFatores } from '../../src/compartilhado/api/gerado/modelos';
import { simularTurnstile } from '../apoio/turnstile';
import { URL_API_LOCAL, URL_APP_INTEGRADO } from './ambiente-integrado';
import { criarContaDeTeste } from './apoio/conta';
import { lerLinkDoEmail } from './apoio/mailpit';
import { gerarTotp } from './apoio/totp';

const TEXTO_DESATIVADA = 'A integração com a Meta não está configurada neste ambiente.';
const CABECALHOS = { headers: { Origin: URL_APP_INTEGRADO } };

/**
 * Spec 006 (RF01, RF02, RF25), com a API local na configuração padrão (Meta desativada):
 * o Admin sem 2FA vê o aviso e o botão desabilitado; o Operador convidado vê o aviso, as telas
 * da Meta no menu e nenhum botão de conectar. Nenhum pedido sai para a Meta.
 */
test('Meta desativada: Admin e Operador veem o aviso e não conectam (RF01, RF02, RF25)', async ({
  page,
  context,
  request,
}) => {
  test.setTimeout(90_000);
  await simularTurnstile(context);
  const pedidosMeta: string[] = [];
  await context.route(/^https:\/\/([\w-]+\.)*facebook\.(com|net)\//, (rota) => {
    pedidosMeta.push(rota.request().url());
    return rota.abort();
  });

  // Admin recém-cadastrado, ainda sem 2FA.
  await criarContaDeTeste(page.request);
  const configuracao = await page.request.get(`${URL_API_LOCAL}/v1/meta/configuracao`, CABECALHOS);
  expect(configuracao.status()).toBe(200);
  expect(((await configuracao.json()) as { habilitado: boolean }).habilitado).toBe(false);

  await page.goto('/integracoes/contas-meta');
  await expect(page.getByRole('heading', { level: 1, name: 'Contas Meta' })).toBeVisible();
  await expect(page.getByText(TEXTO_DESATIVADA)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Conectar conta Meta' })).toBeDisabled();

  // O Operador cria a conta; o Admin ativa a 2FA (convidar exige) e o convida.
  const operador = await criarContaDeTeste(request);
  const segredo = (await (
    await page.request.post(`${URL_API_LOCAL}/v1/conta/dois-fatores/configuracao`, CABECALHOS)
  ).json()) as ConfiguracaoDoisFatores;
  const ativacao = await page.request.post(`${URL_API_LOCAL}/v1/conta/dois-fatores/ativar`, {
    ...CABECALHOS,
    data: { codigo: gerarTotp(segredo.segredoBase32) },
  });
  expect(ativacao.ok(), await ativacao.text()).toBe(true);
  const convite = await page.request.post(`${URL_API_LOCAL}/v1/convites`, {
    ...CABECALHOS,
    data: { email: operador.email, perfil: 'OPERADOR' },
  });
  expect(convite.status(), await convite.text()).toBe(201);
  const token = new URL(await lerLinkDoEmail(operador.email, 'convite')).searchParams.get('token');
  const aceite = await request.post(`${URL_API_LOCAL}/v1/convites/aceitar`, {
    ...CABECALHOS,
    data: { token },
  });
  expect(aceite.ok(), await aceite.text()).toBe(true);

  // O navegador passa a ser o Operador, já na organização do convite.
  await context.clearCookies();
  await context.addCookies((await request.storageState()).cookies);
  await page.goto('/integracoes/contas-meta');
  await expect(page.getByRole('heading', { level: 1, name: 'Contas Meta' })).toBeVisible();
  await expect(page.getByText(TEXTO_DESATIVADA)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Conectar conta Meta' })).toHaveCount(0);
  const menu = page.getByRole('navigation', { name: 'Menu principal' }).first();
  await expect(menu.getByRole('link', { name: 'Contas Meta' })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Gestão de BMs' })).toBeVisible();

  await menu.getByRole('link', { name: 'Gestão de BMs' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Gestão de BMs' })).toBeVisible();
  await expect(page.getByText(TEXTO_DESATIVADA)).toBeVisible();
  expect(pedidosMeta).toEqual([]);
});
