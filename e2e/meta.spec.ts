import type {
  AtivacaoWaba,
  BmMeta,
  ConfiguracaoMeta,
  PedidoDetalhe,
  Precos,
  WabaMeta,
} from '../src/compartilhado/api/gerado/modelos';
import { semViolacoes } from './apoio/acessibilidade';
import { CODIGO_META_TESTE, IDS_META_TESTE } from './apoio/facebook';
import { expect, test } from './fixtures';

const ID_BM = '0193a3f2-4444-7000-8000-000000000001';
const ID_WABA = '0193a3f2-3333-7000-8000-000000000001';
const ID_PEDIDO = '0193a3f2-2222-7000-8000-000000000001';

/** Dados públicos fictícios: nenhum app real da Meta. */
const CONFIGURACAO: ConfiguracaoMeta = {
  habilitado: true,
  appId: '1234567890',
  configId: '9876543210',
  graphVersao: 'v27.0',
  embeddedSignupVersao: 'v4',
};

const BM: BmMeta = {
  id: ID_BM,
  metaBmId: IDS_META_TESTE.business_id,
  nome: 'Loja Exemplo BM',
  status: 'CONECTADA',
  limiteMensagens: 'TIER_2K',
  maxNumeros: 2,
  motivoReautorizacao: null,
  conectadaEm: '2026-12-03T12:00:00.000Z',
  ultimaSincronizacaoEm: '2026-12-03T15:00:00.000Z',
  erroSincronizacao: null,
};

const WABA: WabaMeta = {
  id: ID_WABA,
  bmId: ID_BM,
  metaWabaId: IDS_META_TESTE.waba_id,
  nome: 'Atendimento',
  saude: 'AVAILABLE',
  situacaoConta: 'NORMAL',
  limiteMensagens: 'TIER_2K',
  ultimoAlertaTipo: null,
  ultimoAlertaEm: null,
  sincronizadaEm: '2026-12-03T15:00:00.000Z',
  disponivelParaAtivacao: true,
  motivoIndisponivel: null,
};

const PRECOS: Precos = {
  itens: [
    {
      nivel: 'SILVER',
      precoCentavos: 1300,
      disponivel: true,
      tentativasMaximas: 2,
      janelaMinutos: 20,
    },
  ],
  avisoVendaConcluida: 'Com o código entregue, a venda está concluída.',
};

function pedido(): PedidoDetalhe {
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
    cancelavelApos: new Date(agora + 20_000).toISOString(),
    podeCancelar: false,
    podeSolicitarNovoSms: false,
    tentativaAtual: 1,
    tentativasMaximas: 2,
    criadoPor: { usuarioId: '0193a1b2-0000-7000-8000-0000000000aa', nome: 'Ana Souza' },
    origem: 'APP',
    ativacaoWaba: { wabaId: ID_WABA, nomeExibicao: 'Loja Centro' },
    estorno: null,
    linhaDoTempo: [
      { tipo: 'CRIADO', ocorridoEm: new Date(agora).toISOString(), descricao: 'Pedido criado.' },
    ],
    criadoEm: new Date(agora).toISOString(),
    atualizadoEm: new Date(agora).toISOString(),
    finalizadoEm: null,
  };
}

const ATIVACAO: AtivacaoWaba = {
  id: '0193a3f2-5555-7000-8000-000000000001',
  pedidoId: ID_PEDIDO,
  wabaId: ID_WABA,
  nomeExibicao: 'Loja Centro',
  numeroTelefone: '+5511988427310',
  etapa: 'NUMERO_ADICIONADO',
  status: 'EM_ANDAMENTO',
  temPin: false,
  erro: null,
  etapas: {
    numeroAdicionadoEm: '2026-12-03T15:00:02.000Z',
    codigoSolicitadoEm: null,
    codigoRecebidoEm: null,
    codigoConfirmadoEm: null,
    registradoEm: null,
    falhouEm: null,
  },
  criadoEm: '2026-12-03T15:00:00.000Z',
  atualizadoEm: '2026-12-03T15:00:02.000Z',
};

test.describe('Meta (API e SDK simulados)', () => {
  test('conecta a conta Meta pelo Cadastro Incorporado; o SDK só carrega no clique (RF03 a RF06)', async ({
    page,
    api,
  }) => {
    await api.entrarComoAdmin();
    await api.responder('GET', '/v1/meta/configuracao', 200, CONFIGURACAO);
    await api.responder('GET', '/v1/meta/bms', 200, { itens: [BM] });
    await api.responder('POST', '/v1/meta/conexoes', 201, {
      bm: BM,
      waba: WABA,
      reautorizada: false,
    });

    await page.goto('/integracoes/contas-meta');
    await expect(page.getByRole('heading', { level: 1, name: 'Contas Meta' })).toBeVisible();
    await expect(page.getByText('Loja Exemplo BM')).toBeVisible();
    expect(api.pedidosSdkFacebook).toEqual([]);
    await semViolacoes(page);

    const envio = page.waitForRequest(
      (requisicao) =>
        requisicao.method() === 'POST' && requisicao.url().endsWith('/v1/meta/conexoes'),
    );
    await page.getByRole('button', { name: 'Conectar conta Meta' }).click();
    expect((await envio).postDataJSON()).toEqual({
      codigo: CODIGO_META_TESTE,
      metaBmId: IDS_META_TESTE.business_id,
      metaWabaId: IDS_META_TESTE.waba_id,
      metaNumeroTelefoneId: IDS_META_TESTE.phone_number_id,
    });
    await expect(page.getByText('Conta Meta conectada.')).toBeVisible();
    expect(api.pedidosSdkFacebook).toEqual(['/integracoes/contas-meta']);

    const [inicios, logins] = await page.evaluate(() => {
      const janela = window as unknown as {
        __inicioFacebook: unknown[];
        __loginFacebook: unknown[];
      };
      return [janela.__inicioFacebook, janela.__loginFacebook];
    });
    expect(inicios).toEqual([
      { appId: '1234567890', version: 'v27.0', xfbml: false, cookie: false },
    ]);
    expect(logins).toEqual([
      {
        config_id: '9876543210',
        response_type: 'code',
        override_default_response_type: true,
        extras: { setup: {}, version: 'v4' },
      },
    ]);
    // Nada do fluxo fica no navegador (RF08).
    const guardado = await page.evaluate(() =>
      JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage), location.href]),
    );
    expect(guardado).not.toContain(CODIGO_META_TESTE);
  });

  test('desativada: aviso, botão desabilitado e nada da Meta (RF01)', async ({ page, api }) => {
    await api.entrarComoAdmin();
    await page.goto('/integracoes/contas-meta');
    await expect(
      page.getByText('A integração com a Meta não está configurada neste ambiente.'),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Conectar conta Meta' })).toBeDisabled();
    expect(api.pedidosSdkFacebook).toEqual([]);
  });

  test('Gestão de BMs lista as WABAs sem violações de acessibilidade (RF13)', async ({
    page,
    api,
  }) => {
    await api.entrarComoAdmin();
    await api.responder('GET', '/v1/meta/configuracao', 200, CONFIGURACAO);
    await api.responder('GET', '/v1/meta/bms', 200, { itens: [BM] });
    await api.responder('GET', `/v1/meta/bms/${ID_BM}`, 200, { ...BM, wabas: [WABA] });
    await api.responder('GET', `/v1/meta/wabas/${ID_WABA}/numeros`, 200, { itens: [] });

    await page.goto('/integracoes/bms');
    const tabela = page.getByRole('table', { name: 'WABAs das contas Meta' });
    await expect(tabela.getByText('Atendimento')).toBeVisible();
    await semViolacoes(page);
    await tabela.getByText('Atendimento').click();
    await expect(page.getByRole('heading', { level: 1, name: 'Loja Exemplo BM' })).toBeVisible();
    await expect(page.getByText('Nenhum número nesta WABA')).toBeVisible();
    await semViolacoes(page);
  });

  test('compra com ativação na WABA e acompanha a ativação no pedido (RF16 a RF20)', async ({
    page,
    api,
  }) => {
    await api.entrarComoAdmin();
    await api.responder('GET', '/v1/precos', 200, PRECOS);
    await api.responder('GET', '/v1/meta/configuracao', 200, CONFIGURACAO);
    await api.responder('GET', '/v1/meta/bms', 200, { itens: [BM] });
    await api.responder('GET', '/v1/meta/wabas', 200, { itens: [WABA] });
    await api.responder('POST', '/v1/pedidos', 201, pedido());
    await api.responder('GET', `/v1/pedidos/${ID_PEDIDO}`, 200, pedido());
    await api.responder('GET', '/v1/meta/ativacoes', 200, {
      itens: [ATIVACAO],
      total: 1,
      pagina: 1,
      tamanho: 20,
    });

    await page.goto('/pedidos/novo');
    await page.getByText('Silver', { exact: true }).click();
    await page.getByRole('switch', { name: 'Ativar o número numa WABA' }).click();
    await page.getByRole('combobox', { name: /WABA/ }).selectOption(ID_WABA);
    await page.getByRole('textbox', { name: /Nome de exibição/ }).fill('Loja Centro');
    await semViolacoes(page);
    await page.getByRole('checkbox', { name: /compra está concluída/ }).check();
    await page.getByRole('button', { name: 'Comprar número' }).last().click();

    const dialogo = page.getByRole('dialog', { name: 'Confirmar compra' });
    const envio = page.waitForRequest(
      (requisicao) => requisicao.method() === 'POST' && requisicao.url().endsWith('/v1/pedidos'),
    );
    await dialogo.getByRole('button', { name: 'Confirmar compra' }).click();
    expect((await envio).postDataJSON()).toEqual({
      nivel: 'SILVER',
      aceiteVendaConcluida: true,
      ativacaoWaba: { wabaId: ID_WABA, nomeExibicao: 'Loja Centro' },
    });

    const cartao = page.locator('section').filter({
      has: page.getByRole('heading', { name: 'Ativação na WABA' }),
    });
    await expect(cartao.getByText('Em andamento', { exact: true })).toBeVisible();
    await expect(cartao.getByText('Atendimento')).toBeVisible();
    await expect(
      cartao.getByRole('list', { name: 'Etapas da ativação na WABA' }).getByRole('listitem'),
    ).toHaveCount(5);
    await semViolacoes(page);
  });
});
