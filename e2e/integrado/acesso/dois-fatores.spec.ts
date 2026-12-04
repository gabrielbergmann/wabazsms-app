import { expect, test } from '@playwright/test';
import { simularTurnstile } from '../../apoio/turnstile';
import { criarContaDeTeste } from '../apoio/conta';
import { gerarTotp } from '../apoio/totp';

test('ativa a 2FA com TOTP, guarda os códigos e entra com um código de recuperação', async ({
  page,
  context,
}) => {
  await simularTurnstile(context);
  const conta = await criarContaDeTeste(page.request);

  await page.goto('/conta/seguranca');
  await page.getByRole('button', { name: 'Ativar verificação em duas etapas' }).click();
  await expect(page.getByRole('img', { name: /QR Code/ })).toBeVisible();
  const segredo = (await page.locator('code').first().textContent()) ?? '';
  await page.getByLabel('Código do aplicativo').fill(gerarTotp(segredo));
  await page.getByRole('button', { name: 'Ativar', exact: true }).click();

  const dialogo = page.getByRole('dialog', { name: 'Guarde seus códigos de recuperação' });
  await expect(dialogo.getByRole('listitem')).toHaveCount(10);
  const codigo = (await dialogo.getByRole('listitem').first().textContent()) ?? '';
  await dialogo.getByLabel('Guardei os códigos em lugar seguro').check();
  await dialogo.getByRole('button', { name: 'Concluir' }).click();
  await expect(page.getByText('Ativa', { exact: true })).toBeVisible();
  const armazenado = await page.evaluate(() => [
    window.localStorage.length,
    window.sessionStorage.length,
  ]);
  expect(armazenado).toEqual([0, 0]);

  await context.clearCookies();
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(conta.email);
  await page.getByLabel('Senha', { exact: false }).first().fill(conta.senha);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/entrar\/segundo-fator/);
  await page.getByRole('button', { name: 'Código de recuperação' }).click();
  await page.getByLabel('Código de recuperação').fill(codigo.toLowerCase());
  await page.getByRole('button', { name: 'Verificar e entrar' }).click();
  await expect(page).not.toHaveURL(/\/entrar/);
});
