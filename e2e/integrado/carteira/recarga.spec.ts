import { expect, test } from '@playwright/test';
import type { Recarga } from '../../../src/compartilhado/api/gerado/modelos';
import { semViolacoes } from '../../apoio/acessibilidade';
import { simularTurnstile } from '../../apoio/turnstile';
import { URL_API_LOCAL, URL_APP_INTEGRADO } from '../ambiente-integrado';
import { criarContaDeTeste } from '../apoio/conta';
import { padraoDinheiro } from '../apoio/saldo';

const VALOR_CENTAVOS = 5_000;
/** RNF01 da spec 004: da confirmação gravada na API até a tela, no máximo 2 s. */
const LIMITE_TEMPO_REAL_MS = 2_000;
const PRAZO_CONFIRMACAO_MS = 15_000;

test('aceita os Termos, gera o Pix simulado e a confirmação chega sem recarregar (RF05 a RF15, RNF01, RNF02)', async ({
  page,
  context,
}) => {
  test.setTimeout(90_000);
  await simularTurnstile(context);
  await criarContaDeTeste(page.request);

  await page.goto('/carteira/recarga');
  await expect(page.getByRole('heading', { level: 1, name: 'Adicionar saldo' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Ler os Termos de Uso \(versão / })).toBeVisible();
  await semViolacoes(page);
  await page.getByRole('checkbox', { name: 'Li e aceito os Termos de Uso' }).check();
  await page.getByRole('button', { name: 'Aceitar e continuar' }).click();

  await page.getByRole('button', { name: 'R$ 50', exact: true }).click();
  await semViolacoes(page);
  await page.getByRole('button', { name: 'Gerar Pix' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Confirmar recarga' });
  await dialogo.getByRole('button', { name: 'Confirmar recarga' }).click();

  await expect(page).toHaveURL(/\/carteira\/recargas\/[0-9a-f-]{36}$/);
  const idRecarga = page.url().split('/').at(-1)!;
  await expect(page.getByRole('heading', { level: 1, name: 'Recarga de R$ 50,00' })).toBeVisible();
  await expect(page.getByText(/^PIX-SIMULADO-/)).toBeVisible();
  await expect(page.getByText('Pix simulado (ambiente de teste)')).toBeVisible();
  await semViolacoes(page);

  // Marca, no próprio navegador, o instante em que a confirmação aparece (sem recarregar).
  await page.evaluate(() => {
    const registro = window as unknown as { confirmacaoVistaEm?: number };
    const observador = new MutationObserver(() => {
      if (
        registro.confirmacaoVistaEm === undefined &&
        document.body.textContent.includes('Recarga confirmada.')
      ) {
        registro.confirmacaoVistaEm = Date.now();
        observador.disconnect();
      }
    });
    observador.observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  await page.getByRole('button', { name: 'Simular pagamento recebido' }).click();
  await expect(page.getByText('Recarga confirmada. R$ 50,00 entrou no seu saldo.')).toBeVisible({
    timeout: PRAZO_CONFIRMACAO_MS,
  });
  await expect(page.getByRole('link', { name: 'Ver extrato' })).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link', { name: /^Saldo/ })).toContainText(
    padraoDinheiro(VALOR_CENTAVOS),
  );

  const vistaEm = await page.evaluate(
    () => (window as unknown as { confirmacaoVistaEm?: number }).confirmacaoVistaEm,
  );
  const recarga = (await (
    await page.request.get(`${URL_API_LOCAL}/v1/recargas/${idRecarga}`, {
      headers: { Origin: URL_APP_INTEGRADO },
    })
  ).json()) as Recarga;
  expect(recarga.status).toBe('CONFIRMADA');
  expect(recarga.confirmadaEm).not.toBeNull();
  const atraso = vistaEm! - Date.parse(recarga.confirmadaEm!);
  test.info().annotations.push({ type: 'RNF01', description: `${String(atraso)} ms` });
  expect(atraso).toBeLessThanOrEqual(LIMITE_TEMPO_REAL_MS);
  await semViolacoes(page);
});
