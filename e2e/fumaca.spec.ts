import { expect, test } from './fixtures';

test.describe('fumaça do app', () => {
  test('sem sessão, leva para /entrar guardando a página pedida', async ({ page, api }) => {
    await api.responder('GET', '/v1/sessao', 401, {
      type: 'about:blank',
      title: 'Não autenticado',
      status: 401,
      detail: 'Entre para continuar.',
      codigo: 'NAO_AUTENTICADO',
      rastreio: 'e2e-401',
    });

    await page.goto('/pedidos');

    await expect(page).toHaveURL(/\/entrar\?voltar=%2Fpedidos$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Entrar' })).toBeVisible();
    await expect(page).toHaveTitle('Entrar · WabazSMS');
  });

  test('com sessão de administrador, mostra o shell com menu, saldo e organização', async ({
    page,
    api,
  }) => {
    await api.entrarComoAdmin();

    await page.goto('/');

    const menu = page.getByRole('navigation', { name: 'Menu principal' });
    await expect(menu.getByRole('link', { name: 'Visão geral' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(menu.getByRole('link', { name: 'Carteira' })).toBeVisible();
    await expect(page.getByRole('banner').getByText('R$ 150,00')).toBeVisible();
    await expect(page.getByRole('button', { name: /Empresa X/ })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Visão geral' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Notificações' })).toBeVisible();
  });

  test('a página de catálogo não existe no build de produção', async ({ page, api }) => {
    await api.entrarComoAdmin();

    await page.goto('/_componentes');

    await expect(page.getByRole('heading', { name: 'Catálogo de componentes' })).toHaveCount(0);
    await expect(page).toHaveTitle('Página não encontrada · WabazSMS');
  });
});
