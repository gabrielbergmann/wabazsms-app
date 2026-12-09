import { expect, test } from '@playwright/test';
import { simularTurnstile } from '../../apoio/turnstile';
import { criarContaDeTeste, entrarPelaTela } from '../apoio/conta';

test('login com voltar; senha errada mostra o erro e limpa a senha', async ({ page, context }) => {
  await simularTurnstile(context);
  const conta = await criarContaDeTeste(page.request);
  await context.clearCookies();

  await page.goto('/conta');
  await expect(page).toHaveURL(/\/entrar\?voltar=%2Fconta$/);
  const senha = page.getByLabel('Senha', { exact: false }).first();
  const errada = await entrarPelaTela(page, conta.email, `${conta.senha}x`);
  expect(errada.status()).toBe(401);
  // Restringe ao conteúdo: a região de toasts de erro também tem `role="alert"`.
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await expect(senha).toHaveValue('');
  await expect(senha).toBeFocused();

  await entrarPelaTela(page, conta.email, conta.senha);
  await expect(page).toHaveURL(/\/conta$/);
  await expect(page.getByText(conta.email).first()).toBeVisible();
});
