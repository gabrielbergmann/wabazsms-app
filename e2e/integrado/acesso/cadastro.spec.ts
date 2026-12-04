import { expect, test } from '@playwright/test';
import { simularTurnstile } from '../../apoio/turnstile';
import { novaContaDeTeste } from '../apoio/conta';
import { caminhoDoLink, lerLinkDoEmail } from '../apoio/mailpit';

test('cadastro pela tela, confirmação pelo link do Mailpit e app liberado', async ({
  page,
  context,
}) => {
  await simularTurnstile(context);
  const conta = novaContaDeTeste();

  await page.goto('/cadastro');
  await page.getByLabel('Nome').fill(conta.nome);
  await page.getByLabel('E-mail').fill(conta.email);
  await page.getByLabel('Senha', { exact: false }).first().fill(conta.senha);
  await page.getByLabel('CPF ou CNPJ').fill(conta.documento);
  await page.getByRole('button', { name: 'Criar conta' }).click();

  await expect(page).toHaveURL(/\/confirmar-email$/);
  await expect(page.getByText(conta.email)).toBeVisible();

  const link = await lerLinkDoEmail(conta.email, 'confirmacao');
  await page.goto(caminhoDoLink(link));
  await expect(page.getByText('E-mail confirmado')).toBeVisible();
  await page.getByRole('link', { name: 'Continuar' }).click();
  await expect(page).not.toHaveURL(/\/(entrar|confirmar-email|completar-cadastro)/);
});
