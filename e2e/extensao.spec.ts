import { URL_API_SIMULADA } from './ambiente';
import { semViolacoes } from './apoio/acessibilidade';
import { expect, sessaoAdmin, test } from './fixtures';

const ID = 'abcdefghijklmnopabcdefghijklmnop';
const DESAFIO = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
const ESTADO = 'estado-da-extensao-0123456789';
const CAMINHO = `/extensao/conectar?extensao=${ID}&desafio=${DESAFIO}&estado=${ESTADO}`;
const RETORNO = `https://${ID}.chromiumapp.org/conectar?codigo=codigo-e2e&estado=${ESTADO}`;

const naoAutenticado = {
  title: 'Não autenticado',
  status: 401,
  detail: 'Entre para continuar.',
  codigo: 'NAO_AUTENTICADO',
};

test.describe('conectar a extensão de navegador (spec 010)', () => {
  // Largura de uma janela de login de extensão (RNF02).
  test.use({ viewport: { width: 400, height: 640 } });

  for (const comSegundoFator of [false, true]) {
    const nome = comSegundoFator ? 'com 2FA' : 'sem 2FA';
    test(`entrar ${nome} volta à tela com os mesmos parâmetros e autoriza`, async ({
      page,
      context,
      api: _api,
    }) => {
      let autenticado = false;
      const autorizacoes: unknown[] = [];
      await context.route(`${URL_API_SIMULADA}/v1/sessao`, (rota) =>
        autenticado
          ? rota.fulfill({ status: 200, json: sessaoAdmin() })
          : rota.fulfill({ status: 401, json: naoAutenticado }),
      );
      await context.route(`${URL_API_SIMULADA}/v1/autenticacao/login`, (rota) => {
        autenticado = !comSegundoFator;
        return rota.fulfill({
          status: 200,
          json: { resultado: comSegundoFator ? 'SEGUNDO_FATOR_EXIGIDO' : 'AUTENTICADO' },
        });
      });
      await context.route(`${URL_API_SIMULADA}/v1/autenticacao/segundo-fator`, (rota) => {
        autenticado = true;
        return rota.fulfill({ status: 200, json: { resultado: 'AUTENTICADO' } });
      });
      await context.route(`${URL_API_SIMULADA}/v1/extensao/autorizacoes`, (rota) => {
        autorizacoes.push(rota.request().postDataJSON());
        return rota.fulfill({
          status: 201,
          json: { enderecoRetorno: RETORNO, expiraEm: '2026-12-31T12:00:00.000Z' },
        });
      });
      // O navegador de verdade entrega este endereço à extensão; aqui só confirmamos a ida.
      const retornos: string[] = [];
      await context.route(`https://${ID}.chromiumapp.org/**`, (rota) => {
        retornos.push(rota.request().url());
        return rota.fulfill({ status: 200, contentType: 'text/html', body: 'ok' });
      });

      await page.goto(CAMINHO);
      await page.getByLabel('E-mail').fill('ana@empresa.test');
      await page.getByLabel('Senha', { exact: false }).first().fill('senha-de-teste-e2e-123');
      await page.getByRole('button', { name: 'Entrar', exact: true }).click();
      if (comSegundoFator) {
        await expect(
          page.getByRole('heading', { name: 'Verificação em duas etapas' }),
        ).toBeVisible();
        await page.getByLabel('Código do aplicativo').fill('123456');
        await page.getByRole('button', { name: 'Verificar e entrar' }).click();
      }

      await expect(page.getByRole('heading', { name: 'Conectar a extensão' })).toBeVisible();
      const url = new URL(page.url());
      expect(`${url.pathname}${url.search}`).toBe(CAMINHO);
      expect(autorizacoes).toEqual([]);

      await page.getByRole('button', { name: 'Autorizar' }).click();
      await expect.poll(() => retornos).toEqual([RETORNO]);
      expect(autorizacoes).toEqual([{ extensaoId: ID, desafio: DESAFIO, estado: ESTADO }]);
    });
  }

  test('em 400 px cabe sem rolagem horizontal e sem violação de acessibilidade (RNF02)', async ({
    page,
    api,
  }) => {
    await api.entrarComoAdmin();
    await page.goto(CAMINHO);
    await expect(page.getByRole('button', { name: 'Autorizar' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Conectar a extensão' })).toBeFocused();
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sobra).toBe(0);
    await semViolacoes(page);
  });
});
