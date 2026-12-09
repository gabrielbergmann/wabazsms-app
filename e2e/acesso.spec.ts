import { URL_API_SIMULADA } from './ambiente';
import { semViolacoes } from './apoio/acessibilidade';
import { TOKEN_TURNSTILE_TESTE } from './apoio/turnstile';
import { expect, sessaoAdmin, test } from './fixtures';

const TOKEN_LINK = 'a'.repeat(43);
const SENHA = 'senha-de-teste-e2e-123';

const naoAutenticado = {
  title: 'Não autenticado',
  status: 401,
  detail: 'Entre para continuar.',
  codigo: 'NAO_AUTENTICADO',
};

test.describe('acesso com rede simulada', () => {
  test('entra pela tela, guarda o voltar e não deixa segredo no navegador (RF17, RNF02)', async ({
    page,
    context,
    api,
  }) => {
    const mensagensConsole: string[] = [];
    page.on('console', (mensagem) => mensagensConsole.push(mensagem.text()));
    let autenticado = false;
    const corpos: unknown[] = [];
    await context.route(`${URL_API_SIMULADA}/v1/sessao`, (rota) =>
      autenticado
        ? rota.fulfill({ status: 200, json: sessaoAdmin() })
        : rota.fulfill({ status: 401, json: naoAutenticado }),
    );
    await context.route(`${URL_API_SIMULADA}/v1/autenticacao/login`, (rota) => {
      corpos.push(rota.request().postDataJSON());
      autenticado = true;
      return rota.fulfill({ status: 200, json: { resultado: 'AUTENTICADO' } });
    });
    await api.responder('GET', '/v1/carteira', 200, {
      saldoDisponivelCentavos: 0,
      saldoReservadoCentavos: 0,
      termos: { versaoAtual: '2026-11', url: '/termos/carteira', aceitos: true },
      recarga: { minimaCentavos: 1_000, maximaCentavos: 200_000 },
    });
    const paginaVazia = { itens: [], total: 0, pagina: 1, tamanho: 5 };
    await api.responder('GET', '/v1/carteira/lancamentos', 200, paginaVazia);
    await api.responder('GET', '/v1/recargas', 200, paginaVazia);
    await api.responder('GET', '/v1/notificacoes', 200, {
      itens: [],
      total: 0,
      pagina: 1,
      tamanho: 8,
      totalNaoLidas: 0,
    });

    await page.goto('/carteira');
    await expect(page).toHaveURL(/\/entrar\?voltar=%2Fcarteira$/);
    await page.getByLabel('E-mail').fill('ana@empresa.test');
    await page.getByLabel('Senha', { exact: false }).first().fill(SENHA);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();

    await expect(page).toHaveURL(/\/carteira$/);
    expect(corpos).toEqual([
      { email: 'ana@empresa.test', senha: SENHA, tokenTurnstile: TOKEN_TURNSTILE_TESTE },
    ]);
    const armazenado = await page.evaluate(() => [
      window.localStorage.length,
      window.sessionStorage.length,
    ]);
    expect(armazenado).toEqual([0, 0]);
    expect(mensagensConsole.join('\n')).not.toContain(SENHA);
  });

  test('o script do Turnstile só é pedido nas telas com desafio (RNF03)', async ({ page, api }) => {
    await api.responder('GET', '/v1/sessao', 401, naoAutenticado);
    await page.goto(`/redefinir-senha?token=${TOKEN_LINK}`);
    await expect(page.getByRole('heading', { name: 'Redefinir senha' })).toBeVisible();
    await page.goto('/entrar/segundo-fator');
    await expect(page.getByRole('heading', { name: 'Verificação em duas etapas' })).toBeVisible();
    expect(api.pedidosTurnstile).toEqual([]);

    await page.goto('/esqueci-senha');
    await expect(page.locator('[data-acao="redefinicao"]')).toHaveCount(1);
    await page.goto('/cadastro');
    await expect(page.locator('[data-acao="cadastro"]')).toHaveCount(1);
    expect(api.pedidosTurnstile).toEqual(['/esqueci-senha', '/cadastro']);
  });

  for (const caminho of [
    '/entrar',
    '/entrar/segundo-fator',
    '/cadastro',
    '/esqueci-senha',
    `/redefinir-senha?token=${TOKEN_LINK}`,
  ]) {
    test(`${caminho.split('?')[0] ?? caminho} sem violações WCAG 2.2 AA (RNF01)`, async ({
      page,
      api,
    }) => {
      await api.responder('GET', '/v1/sessao', 401, naoAutenticado);
      await page.goto(caminho);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await semViolacoes(page);
    });
  }

  test('/conta/seguranca sem violações WCAG 2.2 AA, com o QR Code (RNF01)', async ({
    page,
    api,
  }) => {
    await api.entrarComoAdmin({ usuario: { ...sessaoAdmin().usuario, doisFatoresAtivo: false } });
    await api.responder('POST', '/v1/conta/dois-fatores/configuracao', 200, {
      segredoBase32: 'JBSWY3DPEHPK3PXP',
      otpauthUri: 'otpauth://totp/WabazSMS:ana@empresa.test?secret=JBSWY3DPEHPK3PXP',
    });
    await page.goto('/conta/seguranca');
    await semViolacoes(page);
    await page.getByRole('button', { name: 'Ativar verificação em duas etapas' }).click();
    await expect(page.getByRole('img', { name: /QR Code/ })).toBeVisible();
    await semViolacoes(page);
  });
});
