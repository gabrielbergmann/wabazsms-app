import type { PedidoDetalhe, Precos } from '../src/compartilhado/api/gerado/modelos';
import { URL_API_SIMULADA } from './ambiente';
import { semViolacoes } from './apoio/acessibilidade';
import { expect, test } from './fixtures';

const ID_PEDIDO = '0193a3f2-2222-7000-8000-000000000001';

function pedido(alteracoes: Partial<PedidoDetalhe> = {}): PedidoDetalhe {
  const agora = Date.now();
  return {
    id: ID_PEDIDO,
    nivel: 'SILVER',
    status: 'AGUARDANDO_CODIGO',
    motivoCancelamento: null,
    precoCentavos: 1300,
    numeroTelefone: '+5511988427310',
    codigoRecebido: null,
    codigoRecebidoEm: null,
    codigoApagado: false,
    janelaExpiraEm: new Date(agora + 19 * 60_000).toISOString(),
    tentativaPrazoEm: new Date(agora + 9 * 60_000).toISOString(),
    cancelavelApos: new Date(agora - 1_000).toISOString(),
    podeCancelar: true,
    podeSolicitarNovoSms: false,
    tentativaAtual: 1,
    tentativasMaximas: 2,
    criadoPor: { usuarioId: '0193a1b2-0000-7000-8000-0000000000aa', nome: 'Ana Souza' },
    origem: 'APP',
    ativacaoWaba: null,
    estorno: null,
    linhaDoTempo: [
      {
        tipo: 'CRIADO',
        ocorridoEm: new Date(agora - 60_000).toISOString(),
        descricao: 'Pedido Silver criado.',
      },
      {
        tipo: 'AGUARDANDO_CODIGO',
        ocorridoEm: new Date(agora - 59_000).toISOString(),
        descricao: 'Aguardando o SMS.',
      },
    ],
    criadoEm: new Date(agora - 60_000).toISOString(),
    atualizadoEm: new Date(agora - 59_000).toISOString(),
    finalizadoEm: null,
    ...alteracoes,
  };
}

const PRECOS: Precos = {
  itens: [
    {
      nivel: 'BRONZE',
      precoCentavos: 900,
      disponivel: true,
      tentativasMaximas: 1,
      janelaMinutos: 20,
    },
    {
      nivel: 'SILVER',
      precoCentavos: 1300,
      disponivel: true,
      tentativasMaximas: 2,
      janelaMinutos: 20,
    },
    {
      nivel: 'GOLD',
      precoCentavos: null,
      disponivel: false,
      tentativasMaximas: 3,
      janelaMinutos: 20,
    },
  ],
  avisoVendaConcluida: 'Com o código entregue, a venda está concluída.',
};

test.describe('pedidos (API simulada)', () => {
  test('cancela o pedido com Idempotency-Key e mostra o desfecho (RF18, RF19)', async ({
    page,
    api,
  }) => {
    await api.entrarComoAdmin();
    let atual = pedido();
    const chaves: (string | undefined)[] = [];
    await page.route(`${URL_API_SIMULADA}/v1/pedidos/${ID_PEDIDO}`, (rota) =>
      rota.fulfill({ status: 200, json: atual }),
    );
    await page.route(`${URL_API_SIMULADA}/v1/pedidos/${ID_PEDIDO}/cancelar`, (rota) => {
      chaves.push(rota.request().headers()['idempotency-key']);
      atual = pedido({
        status: 'CANCELADO',
        motivoCancelamento: 'CLIENTE',
        finalizadoEm: new Date().toISOString(),
        estorno: { valorCentavos: 1300, estornadoEm: new Date().toISOString() },
      });
      return rota.fulfill({ status: 200, json: atual });
    });

    await page.goto(`/pedidos/${ID_PEDIDO}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Pedido Silver' })).toBeVisible();
    await expect(page).toHaveTitle('Pedido Silver · WabazSMS');
    await expect(page.getByText('+55 11 98842-7310')).toBeVisible();
    await semViolacoes(page);

    await page.getByRole('button', { name: 'Cancelar pedido' }).click();
    const dialogo = page.getByRole('dialog', { name: 'Cancelar pedido?' });
    await expect(dialogo.getByText(/O valor de R\$\s13,00 volta inteiro/)).toBeVisible();
    const envio = page.waitForRequest(
      (pedido) => pedido.method() === 'POST' && pedido.url().endsWith('/cancelar'),
    );
    await dialogo.getByRole('button', { name: 'Cancelar pedido' }).click();
    await envio;

    await expect(
      page.getByText('Pedido cancelado. O valor voltou para o seu saldo.'),
    ).toBeVisible();
    await expect(page.getByText(/^Estornado: R\$\s13,00 em/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancelar pedido' })).toHaveCount(0);
    expect(chaves).toHaveLength(1);
    expect(chaves[0]).toMatch(/^[0-9a-f-]{36}$/);
  });

  test('comprar número sem violações de acessibilidade (RNF02)', async ({ page, api }) => {
    await api.entrarComoAdmin();
    await api.responder('GET', '/v1/precos', 200, PRECOS);

    await page.goto('/pedidos/novo');
    await expect(page.getByRole('radio', { name: /^Gold/ })).toBeDisabled();
    await page.getByText('Silver', { exact: true }).click();
    await expect(page.getByRole('button', { name: 'Comprar número' }).last()).toBeDisabled();
    await semViolacoes(page);
  });

  test('visão geral sem violações de acessibilidade (RNF02)', async ({ page, api }) => {
    await api.entrarComoAdmin();

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Olá, Ana' })).toBeVisible();
    await expect(page.getByText('Nenhum pedido ainda')).toBeVisible();
    await semViolacoes(page);
  });
});
