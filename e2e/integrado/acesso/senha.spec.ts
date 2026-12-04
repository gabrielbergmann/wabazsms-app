import { expect, test } from '@playwright/test';
import { simularTurnstile } from '../../apoio/turnstile';
import { criarContaDeTeste, novaContaDeTeste } from '../apoio/conta';
import { caminhoDoLink, lerLinkDoEmail } from '../apoio/mailpit';

test('esqueci a senha, link do Mailpit, nova senha e login', async ({ page, context }) => {
  await simularTurnstile(context);
  const conta = await criarContaDeTeste(page.request);
  await context.clearCookies();
  const novaSenha = novaContaDeTeste().senha;

  await page.goto('/esqueci-senha');
  await page.getByLabel('E-mail').fill(conta.email);
  await page.getByRole('button', { name: 'Enviar link' }).click();
  await expect(page.getByRole('link', { name: 'Voltar para entrar' })).toBeVisible();

  const link = await lerLinkDoEmail(conta.email, 'redefinicao');
  await page.goto(caminhoDoLink(link));
  await page.getByLabel('Nova senha', { exact: false }).first().fill(novaSenha);
  await page.getByLabel('Repita a nova senha').fill(novaSenha);
  await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  await expect(page.getByText(/Senha alterada/)).toBeVisible();

  await page.getByLabel('E-mail').fill(conta.email);
  await page.getByLabel('Senha', { exact: false }).first().fill(novaSenha);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).not.toHaveURL(/\/entrar/);
});
