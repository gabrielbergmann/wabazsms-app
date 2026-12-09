import { expect, test } from '@playwright/test';
import { simularTurnstile } from '../../apoio/turnstile';
import { criarContaDeTeste } from '../apoio/conta';

test('conta sem saldo: comprar Bronze mostra quanto falta (RF10)', async ({ page, context }) => {
  await simularTurnstile(context);
  await criarContaDeTeste(page.request);

  await page.goto('/pedidos/novo');
  await page.getByText('Bronze', { exact: true }).click();
  await expect(page.getByText(/Faltam/).first()).toBeVisible();
  await page.getByRole('checkbox', { name: /Li e concordo/ }).check();
  await page.getByRole('main').getByRole('button', { name: 'Comprar número' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Confirmar compra' });
  await dialogo.getByRole('button', { name: 'Confirmar compra' }).click();

  await expect(dialogo.getByText(/Faltam R\$\s[\d.,]+/)).toBeVisible();
  await expect(dialogo.getByRole('button', { name: 'Tentar de novo' })).toBeVisible();
  await expect(page).toHaveURL(/\/pedidos\/novo$/);
});
