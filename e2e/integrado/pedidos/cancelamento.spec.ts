import { expect, test } from '@playwright/test';
import { simularTurnstile } from '../../apoio/turnstile';
import { criarContaDeTeste } from '../apoio/conta';
import { adicionarSaldoSimulado, padraoDinheiro } from '../apoio/saldo';

const SALDO_INICIAL = 5_000;
/** O Simulado libera o cancelamento 30 s depois de obter o número. */
const PRAZO_CANCELAVEL_MS = 45_000;

test('cancela depois de cancelavelApos e o saldo volta (RF18, RF19, ADR-006)', async ({
  page,
  context,
}) => {
  test.skip(
    process.env.E2E_SIMULADO_SEM_CODIGO !== '1',
    'Precisa da API local com PROVEDOR_SIMULADO_COMPORTAMENTO=SEM_CODIGO e E2E_SIMULADO_SEM_CODIGO=1 (ADR-006).',
  );
  test.setTimeout(120_000);
  await simularTurnstile(context);
  await criarContaDeTeste(page.request);
  await adicionarSaldoSimulado(page.request, SALDO_INICIAL);

  await page.goto('/pedidos/novo');
  await page.getByText('Bronze', { exact: true }).click();
  await page.getByRole('checkbox', { name: /Li e concordo/ }).check();
  await page.getByRole('main').getByRole('button', { name: 'Comprar número' }).click();
  await page
    .getByRole('dialog', { name: 'Confirmar compra' })
    .getByRole('button', { name: 'Confirmar compra' })
    .click();
  await expect(page).toHaveURL(/\/pedidos\/[0-9a-f-]{36}$/);

  const cancelar = page.getByRole('button', { name: 'Cancelar pedido' });
  await expect(cancelar).toBeDisabled();
  await expect(page.getByText(/Cancelamento disponível em \d{2}:\d{2}/)).toBeVisible();
  await expect(cancelar).toBeEnabled({ timeout: PRAZO_CANCELAVEL_MS });
  await cancelar.click();
  const dialogo = page.getByRole('dialog', { name: 'Cancelar pedido?' });
  await dialogo.getByRole('button', { name: 'Cancelar pedido' }).click();

  await expect(page.getByText('Pedido cancelado. O valor voltou para o seu saldo.')).toBeVisible();
  await expect(page.getByRole('banner').getByText(padraoDinheiro(SALDO_INICIAL))).toBeVisible();
});
