import { randomUUID } from 'node:crypto';
import { expect, type APIRequestContext } from '@playwright/test';
import type { CarteiraResumo, Recarga } from '../../../src/compartilhado/api/gerado/modelos';
import { URL_API_LOCAL, URL_APP_INTEGRADO } from '../ambiente-integrado';

/** RegExp do valor em reais como o app formata (`R$ 50,00`), com `$` e espaços escapados. */
export function padraoDinheiro(centavos: number): RegExp {
  const texto = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
    .format(centavos / 100)
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\s/g, '\\s');
  return new RegExp(texto);
}

const CABECALHOS = { Origin: URL_APP_INTEGRADO };
const PRAZO_CONFIRMACAO_MS = 15_000;

/**
 * Põe saldo na conta autenticada em `requisicao` pelo pagamento simulado da API (spec 003 do
 * app, e2e integrado): aceita os Termos da carteira, cria a recarga com `Idempotency-Key`,
 * simula o pagamento e espera a recarga ficar `CONFIRMADA`. Só usa a API HTTP.
 */
export async function adicionarSaldoSimulado(
  requisicao: APIRequestContext,
  centavos: number,
): Promise<void> {
  const carteira = await requisicao.get(`${URL_API_LOCAL}/v1/carteira`, { headers: CABECALHOS });
  expect(carteira.status(), await carteira.text()).toBe(200);
  const { termos } = (await carteira.json()) as CarteiraResumo;
  if (!termos.aceitos) {
    const aceite = await requisicao.post(`${URL_API_LOCAL}/v1/carteira/termos/aceitar`, {
      headers: CABECALHOS,
      data: { versao: termos.versaoAtual },
    });
    expect(aceite.status(), await aceite.text()).toBe(204);
  }

  const criacao = await requisicao.post(`${URL_API_LOCAL}/v1/recargas`, {
    headers: { ...CABECALHOS, 'Idempotency-Key': randomUUID() },
    data: { valorCentavos: centavos },
  });
  expect(criacao.status(), await criacao.text()).toBe(201);
  const { id } = (await criacao.json()) as Recarga;

  const pagamento = await requisicao.post(`${URL_API_LOCAL}/v1/recargas/${id}/simular-pagamento`, {
    headers: CABECALHOS,
    data: {},
  });
  expect(pagamento.status(), await pagamento.text()).toBe(202);

  await expect
    .poll(
      async () => {
        const recarga = await requisicao.get(`${URL_API_LOCAL}/v1/recargas/${id}`, {
          headers: CABECALHOS,
        });
        return ((await recarga.json()) as Recarga).status;
      },
      { timeout: PRAZO_CONFIRMACAO_MS, message: 'recarga simulada não confirmou' },
    )
    .toBe('CONFIRMADA');
}
