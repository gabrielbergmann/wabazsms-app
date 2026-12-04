import { expect, test } from '@playwright/test';
import { simularTurnstile } from '../../apoio/turnstile';
import { criarContaDeTeste } from '../apoio/conta';

test('login com voltar; senha errada mostra o erro e limpa a senha', async ({ page, context }) => {
  await simularTurnstile(context);
  const conta = await criarContaDeTeste(page.request);
  await context.clearCookies();

  await page.goto('/conta');
  await expect(page).toHaveURL(/\/entrar\?voltar=%2Fconta$/);
  await page.getByLabel('E-mail').fill(conta.email);
  const senha = page.getByLabel('Senha', { exact: false }).first();
  await senha.fill(`${conta.senha}x`);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(senha).toHaveValue('');
  await expect(senha).toBeFocused();

  await senha.fill(conta.senha);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/conta$/);
  await expect(page.getByText(conta.email).first()).toBeVisible();
});
