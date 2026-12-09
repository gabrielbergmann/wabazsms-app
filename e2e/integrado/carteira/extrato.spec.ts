import { expect, test } from '@playwright/test';
import { simularTurnstile } from '../../apoio/turnstile';
import { criarContaDeTeste } from '../apoio/conta';
import { adicionarSaldoSimulado } from '../apoio/saldo';

const CABECALHO_CSV =
  'data;tipo;descricao;valor;saldo_disponivel;saldo_reservado;referencia_tipo;referencia_id';

/** Dia de hoje em São Paulo, como o nome do arquivo do CSV (RF25). */
function hojeEmSaoPaulo(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

test('extrato mostra a recarga, filtra por Ajuste e exporta o CSV do dia (RF22, RF25, RF27)', async ({
  page,
  context,
}) => {
  test.setTimeout(90_000);
  await simularTurnstile(context);
  await criarContaDeTeste(page.request);
  await adicionarSaldoSimulado(page.request, 5_000);

  await page.goto('/carteira/extrato');
  await expect(page.getByRole('heading', { level: 1, name: 'Extrato' })).toBeVisible();
  const tabela = page.getByRole('table', { name: 'Movimentações da carteira' });
  const linhaRecarga = tabela.getByRole('row').filter({ hasText: 'Recarga' });
  await expect(linhaRecarga).toHaveCount(1);
  await expect(linhaRecarga.getByText(/^\+ R\$\s50,00$/)).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar CSV' }).click();
  const arquivo = await download;
  expect(arquivo.suggestedFilename()).toBe(`extrato-${hojeEmSaoPaulo()}.csv`);
  const fluxo = await arquivo.createReadStream();
  const partes: Buffer[] = [];
  for await (const parte of fluxo) partes.push(parte as Buffer);
  const conteudo = Buffer.concat(partes);
  expect([...conteudo.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  expect(conteudo.subarray(3).toString('utf-8').split(/\r?\n/)[0]).toBe(CABECALHO_CSV);
  await expect(page.getByText('Exportação gerada')).toBeVisible();

  await page.getByRole('button', { name: 'Tipo: Todos' }).click();
  // Caixa controlada pela URL: o clique muda o filtro e a lista é refeita.
  await page.getByRole('checkbox', { name: 'Ajuste' }).click();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/tipo=AJUSTE/);
  await expect(page.getByText('Nenhuma movimentação encontrada')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Limpar filtros' })).toBeVisible();
});
