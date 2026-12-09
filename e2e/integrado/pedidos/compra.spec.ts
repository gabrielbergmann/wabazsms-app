import { expect, test } from '@playwright/test';
import type { PedidoDetalhe, Precos } from '../../../src/compartilhado/api/gerado/modelos';
import { semViolacoes } from '../../apoio/acessibilidade';
import { simularTurnstile } from '../../apoio/turnstile';
import { URL_API_LOCAL, URL_APP_INTEGRADO } from '../ambiente-integrado';
import { criarContaDeTeste } from '../apoio/conta';
import { adicionarSaldoSimulado, padraoDinheiro } from '../apoio/saldo';

const SALDO_INICIAL = 5_000;
/** RNF01 da spec 003: do código gravado na API até a tela, no máximo 2 s. */
const LIMITE_TEMPO_REAL_MS = 2_000;
/** O provedor Simulado entrega o código em 8 s. */
const PRAZO_CODIGO_MS = 20_000;

test('compra Silver, vê o número e o código chega sem recarregar (RF08, RF15, RNF01, RNF02)', async ({
  page,
  context,
}) => {
  test.setTimeout(90_000);
  await simularTurnstile(context);
  await criarContaDeTeste(page.request);
  await adicionarSaldoSimulado(page.request, SALDO_INICIAL);
  const precos = (await (
    await page.request.get(`${URL_API_LOCAL}/v1/precos`, {
      headers: { Origin: URL_APP_INTEGRADO },
    })
  ).json()) as Precos;
  const preco = precos.itens.find((item) => item.nivel === 'SILVER')?.precoCentavos;
  expect(preco, 'Silver precisa estar à venda no seed local').toBeTruthy();

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: /^Olá, / })).toBeVisible();
  const cabecalho = page.getByRole('banner');
  await expect(cabecalho.getByText(padraoDinheiro(SALDO_INICIAL))).toBeVisible();
  await semViolacoes(page);

  await page.goto('/pedidos/novo');
  await expect(page.getByRole('radio', { name: /^Silver/ })).toBeEnabled();
  await semViolacoes(page);
  await page.getByText('Silver', { exact: true }).click();
  await page.getByRole('checkbox', { name: /Li e concordo/ }).check();
  await page.getByRole('main').getByRole('button', { name: 'Comprar número' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Confirmar compra' });
  await dialogo.getByRole('button', { name: 'Confirmar compra' }).click();

  await expect(page).toHaveURL(/\/pedidos\/[0-9a-f-]{36}$/);
  const idPedido = page.url().split('/').at(-1)!;
  await expect(page.getByRole('heading', { level: 1, name: 'Pedido Silver' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copiar número' })).toBeVisible();
  await expect(cabecalho.getByText(padraoDinheiro(SALDO_INICIAL - preco!))).toBeVisible();

  // Marca, no próprio navegador, o instante em que o código aparece (sem recarregar).
  await page.evaluate(() => {
    const registro = window as unknown as { codigoVistoEm?: number };
    const observador = new MutationObserver(() => {
      const botao = [...document.querySelectorAll('button')].find(
        (elemento) => elemento.textContent.trim() === 'Copiar código',
      );
      if (botao !== undefined && registro.codigoVistoEm === undefined) {
        registro.codigoVistoEm = Date.now();
        observador.disconnect();
      }
    });
    observador.observe(document.body, { childList: true, subtree: true });
  });
  await semViolacoes(page);
  await expect(page.getByRole('button', { name: 'Copiar código' })).toBeVisible({
    timeout: PRAZO_CODIGO_MS,
  });

  const vistoEm = await page.evaluate(
    () => (window as unknown as { codigoVistoEm?: number }).codigoVistoEm,
  );
  const pedido = (await (
    await page.request.get(`${URL_API_LOCAL}/v1/pedidos/${idPedido}`, {
      headers: { Origin: URL_APP_INTEGRADO },
    })
  ).json()) as PedidoDetalhe;
  expect(pedido.codigoRecebidoEm).not.toBeNull();
  const atraso = vistoEm! - Date.parse(pedido.codigoRecebidoEm!);
  test.info().annotations.push({ type: 'RNF01', description: `${String(atraso)} ms` });
  expect(atraso).toBeLessThanOrEqual(LIMITE_TEMPO_REAL_MS);
  await semViolacoes(page);
});
