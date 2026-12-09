import type {
  CarteiraResumo,
  Lancamento,
  PaginaLancamentos,
  PaginaRecargas,
  Recarga,
} from '../src/compartilhado/api/gerado/modelos';
import { URL_API_SIMULADA } from './ambiente';
import { semViolacoes } from './apoio/acessibilidade';
import { expect, test } from './fixtures';

const ID_RECARGA = '0193a3f2-3333-7000-8000-000000000001';
const COPIA_E_COLA = `PIX-SIMULADO-${ID_RECARGA}`;
const CABECALHO_CSV =
  'data;tipo;descricao;valor;saldo_disponivel;saldo_reservado;referencia_tipo;referencia_id';

function carteira(aceitos: boolean): CarteiraResumo {
  return {
    saldoDisponivelCentavos: 15_000,
    saldoReservadoCentavos: 1_300,
    termos: { versaoAtual: '2026-11', url: 'https://wabazsms.test/termos', aceitos },
    recarga: { minimaCentavos: 1_000, maximaCentavos: 200_000 },
  };
}

function recarga(alteracoes: Partial<Recarga> = {}): Recarga {
  const agora = Date.now();
  return {
    id: ID_RECARGA,
    status: 'PENDENTE',
    valorCentavos: 5_000,
    pix: { copiaECola: COPIA_E_COLA, qrCodeBase64: null, linkPagamento: null },
    expiraEm: new Date(agora + 30 * 60_000).toISOString(),
    confirmadaEm: null,
    criadoEm: new Date(agora).toISOString(),
    simulavel: true,
    ...alteracoes,
  };
}

const CREDITO: Lancamento = {
  id: '0193a3f2-4444-7000-8000-000000000001',
  tipo: 'CREDITO',
  valorCentavos: 5_000,
  efeitoDisponivelCentavos: 5_000,
  efeitoReservadoCentavos: 0,
  saldoDisponivelAposCentavos: 15_000,
  saldoReservadoAposCentavos: 1_300,
  referencia: { tipo: 'RECARGA', id: ID_RECARGA },
  descricao: 'Recarga via Pix',
  criadoEm: '2026-12-03T13:05:00.000Z',
};

const LANCAMENTOS: PaginaLancamentos = { itens: [CREDITO], total: 1, pagina: 1, tamanho: 20 };

/** Dia de hoje em São Paulo, como o nome do arquivo do CSV (RF25). */
function hojeEmSaoPaulo(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

test.describe('carteira (API simulada)', () => {
  test('aceita os Termos, gera o Pix repetindo a mesma chave e simula o pagamento (RF05 a RF14, RNF02)', async ({
    page,
    api,
  }) => {
    await api.entrarComoAdmin();
    let aceitos = false;
    const aceites: unknown[] = [];
    const tentativas: { corpo: unknown; chave: string | undefined }[] = [];
    const simulacoes: unknown[] = [];
    await page.route(`${URL_API_SIMULADA}/v1/carteira`, (rota) =>
      rota.fulfill({ status: 200, json: carteira(aceitos) }),
    );
    await page.route(`${URL_API_SIMULADA}/v1/carteira/termos/aceitar`, (rota) => {
      aceites.push(rota.request().postDataJSON());
      aceitos = true;
      return rota.fulfill({ status: 204 });
    });
    await page.route(`${URL_API_SIMULADA}/v1/recargas`, (rota) => {
      tentativas.push({
        corpo: rota.request().postDataJSON(),
        chave: rota.request().headers()['idempotency-key'],
      });
      return tentativas.length === 1
        ? rota.fulfill({
            status: 502,
            headers: { 'Content-Type': 'application/problem+json' },
            json: {
              status: 502,
              detail: 'O Pix está indisponível agora. Tente de novo.',
              codigo: 'PAGAMENTO_COBRANCA_INDISPONIVEL',
              rastreio: 'r-e2e',
            },
          })
        : rota.fulfill({ status: 201, json: recarga() });
    });
    await page.route(`${URL_API_SIMULADA}/v1/recargas/${ID_RECARGA}`, (rota) =>
      rota.fulfill({ status: 200, json: recarga() }),
    );
    await page.route(`${URL_API_SIMULADA}/v1/recargas/${ID_RECARGA}/simular-pagamento`, (rota) => {
      simulacoes.push(rota.request().postDataJSON());
      return rota.fulfill({ status: 202 });
    });

    await page.goto('/carteira/recarga');
    await expect(page.getByRole('heading', { level: 1, name: 'Adicionar saldo' })).toBeVisible();
    const termos = page.getByRole('link', { name: /Ler os Termos de Uso \(versão 2026-11\)/ });
    await expect(termos).toHaveAttribute('target', '_blank');
    await expect(termos).toHaveAttribute('rel', 'noopener noreferrer');
    await semViolacoes(page);

    await page.getByRole('checkbox', { name: 'Li e aceito os Termos de Uso' }).check();
    await page.getByRole('button', { name: 'Aceitar e continuar' }).click();
    await expect(page.getByRole('button', { name: 'Gerar Pix' })).toBeVisible();
    expect(aceites).toEqual([{ versao: '2026-11' }]);

    await page.getByRole('button', { name: 'R$ 50', exact: true }).click();
    await expect(page.getByLabel('Ou informe outro valor')).toHaveValue('50,00');
    await semViolacoes(page);
    await page.getByRole('button', { name: 'Gerar Pix' }).click();
    const dialogo = page.getByRole('dialog', { name: 'Confirmar recarga' });
    await dialogo.getByRole('button', { name: 'Confirmar recarga' }).click();
    await expect(dialogo.getByText('O Pix está indisponível agora. Tente de novo.')).toBeVisible();
    await dialogo.getByRole('button', { name: 'Tentar de novo' }).click();

    await expect(page).toHaveURL(new RegExp(`/carteira/recargas/${ID_RECARGA}$`));
    expect(tentativas).toHaveLength(2);
    expect(tentativas[0]?.corpo).toEqual({ valorCentavos: 5000 });
    expect(tentativas[0]?.chave).toMatch(/^[0-9a-f-]{36}$/);
    expect(tentativas[1]?.chave).toBe(tentativas[0]?.chave);

    await expect(
      page.getByRole('heading', { level: 1, name: 'Recarga de R$ 50,00' }),
    ).toBeVisible();
    await expect(page.getByText(COPIA_E_COLA)).toBeVisible();
    await expect(page.getByText('Pix simulado (ambiente de teste)')).toBeVisible();
    await expect(page.getByText('QR Code indisponível. Use o Pix Copia e Cola.')).toBeVisible();
    await expect(page.getByRole('timer')).toHaveText(/^(30:00|29:5\d)$/);
    await expect(page).not.toHaveTitle(new RegExp(COPIA_E_COLA));
    await semViolacoes(page);

    await page.getByRole('button', { name: 'Simular pagamento recebido' }).click();
    await expect(page.getByText('Pagamento simulado. Aguardando a confirmação…')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Simular pagamento recebido' })).toBeDisabled();
    expect(simulacoes).toEqual([{}]);
  });

  test('carteira mostra saldos e recentes; extrato exporta o CSV do dia (RF01, RF02, RF25)', async ({
    page,
    api,
  }) => {
    await api.entrarComoAdmin();
    const recargas: PaginaRecargas = { itens: [recarga()], total: 1, pagina: 1, tamanho: 5 };
    const exportacoes: string[] = [];
    await api.responder('GET', '/v1/carteira/lancamentos', 200, LANCAMENTOS);
    await api.responder('GET', '/v1/recargas', 200, recargas);
    await page.route(`${URL_API_SIMULADA}/v1/carteira/lancamentos.csv**`, (rota) => {
      exportacoes.push(rota.request().url());
      return rota.fulfill({
        status: 200,
        headers: { 'Content-Type': 'text/csv; charset=utf-8' },
        body: `\uFEFF${CABECALHO_CSV}\n`,
      });
    });

    await page.goto('/carteira');
    await expect(page.getByRole('heading', { level: 1, name: 'Carteira' })).toBeVisible();
    await expect(page.getByText('O saldo não expira e não é devolvido em dinheiro.')).toBeVisible();
    await expect(page.getByText('Valor separado para pedidos em andamento')).toBeVisible();
    await expect(page.getByRole('link', { name: /Continuar pagamento/ })).toHaveAttribute(
      'href',
      `/carteira/recargas/${ID_RECARGA}`,
    );
    await semViolacoes(page);

    await page.getByRole('link', { name: 'Ver extrato completo' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Extrato' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Recarga via Pix' })).toBeVisible();
    await expect(page.getByText(/^\+ R\$\s50,00$/)).toBeVisible();

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exportar CSV' }).click();
    const arquivo = await download;
    expect(arquivo.suggestedFilename()).toBe(`extrato-${hojeEmSaoPaulo()}.csv`);
    const fluxo = await arquivo.createReadStream();
    const partes: Buffer[] = [];
    for await (const parte of fluxo) partes.push(parte as Buffer);
    const conteudo = Buffer.concat(partes);
    expect([...conteudo.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(conteudo.subarray(3).toString('utf-8')).toBe(`${CABECALHO_CSV}\n`);
    await expect(page.getByText('Exportação gerada')).toBeVisible();
    expect(exportacoes).toHaveLength(1);
  });
});
