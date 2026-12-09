import type {
  ChaveApi,
  Convite,
  EntregaWebhookDetalhe,
  Membro,
  Organizacao,
  Webhook,
} from '../src/compartilhado/api/gerado/modelos';
import { semViolacoes } from './apoio/acessibilidade';
import { URL_API_SIMULADA } from './ambiente';
import { expect, test } from './fixtures';

const ORGANIZACAO: Organizacao = {
  id: '0193a1b2-0000-7000-8000-000000000001',
  nome: 'Empresa X',
  documento: { tipo: 'CNPJ', numero: '11222333000181' },
  emailContato: 'contato@empresa.com.br',
  telefone: '+5511988887777',
  status: 'ATIVA',
  criadoEm: '2026-11-01T12:00:00.000Z',
};

const MEMBROS: Membro[] = [
  {
    id: '0193a1b2-0000-7000-8000-0000000000m1',
    usuarioId: '0193a1b2-0000-7000-8000-0000000000aa',
    nome: 'Ana Souza',
    email: 'ana@empresa.com.br',
    perfil: 'ADMIN',
    status: 'ATIVO',
    ultimoAcessoEm: '2026-12-03T11:00:00.000Z',
    criadoEm: '2026-11-01T12:00:00.000Z',
    voce: true,
  },
  {
    id: '0193a1b2-0000-7000-8000-0000000000m2',
    usuarioId: '0193a1b2-0000-7000-8000-0000000000bb',
    nome: 'João Lima',
    email: 'joao@empresa.com.br',
    perfil: 'OPERADOR',
    status: 'DESATIVADO',
    ultimoAcessoEm: null,
    criadoEm: '2026-11-02T12:00:00.000Z',
    voce: false,
  },
];

const CONVITE: Convite = {
  id: '0193a1b2-0000-7000-8000-0000000000c1',
  email: 'pedro@empresa.com.br',
  perfil: 'OPERADOR',
  situacao: 'PENDENTE',
  convidadoPor: { usuarioId: '0193a1b2-0000-7000-8000-0000000000aa', nome: 'Ana Souza' },
  expiraEm: '2026-12-10T12:00:00.000Z',
  ultimoEnvioEm: '2026-12-03T10:00:00.000Z',
  envios: 1,
  aceitoEm: null,
  criadoEm: '2026-12-03T10:00:00.000Z',
};

const CHAVE_COMPLETA = 'wsms_3f9a1c2b7d40_SegredoSoAparecePorUmaVez';

const CHAVE: ChaveApi = {
  id: '0193a1b2-0000-7000-8000-0000000000k1',
  nome: 'Integração WABAZ',
  prefixo: 'wsms_3f9a1c2b7d40',
  escopos: ['NUMEROS_COMPRAR', 'PEDIDOS_LER'],
  ipsPermitidos: ['203.0.113.10'],
  situacao: 'ATIVA',
  criadaPor: { id: '0193a1b2-0000-7000-8000-0000000000aa', nome: 'Ana Souza' },
  criadaEm: '2026-12-01T12:00:00.000Z',
  revogadaEm: null,
  ultimoUsoEm: null,
  ultimoUsoIp: null,
};

const WEBHOOK: Webhook = {
  id: '0193a1b2-0000-7000-8000-0000000000w1',
  url: 'https://exemplo.com.br/ganchos',
  descricao: 'Sistema WABAZ',
  eventos: ['pedido.codigo_recebido'],
  ativo: true,
  falhasSeguidas: 0,
  desativadoMotivo: null,
  desativadoEm: null,
  criadoEm: '2026-12-01T12:00:00.000Z',
  atualizadoEm: '2026-12-01T12:00:00.000Z',
};

const ENTREGA_DETALHE: EntregaWebhookDetalhe = {
  id: '0193a1b2-0000-7000-8000-0000000000e1',
  webhookId: WEBHOOK.id,
  eventoId: '0193a1b2-0000-7000-8000-0000000000v1',
  tipoEvento: 'webhook.teste',
  status: 'FALHOU',
  tentativas: 1,
  reenvios: 0,
  ultimoStatusHttp: 500,
  ultimoErro: 'HTTP 500',
  entregueEm: null,
  criadoEm: '2026-12-03T12:00:00.000Z',
  atualizadoEm: '2026-12-03T12:00:00.000Z',
  corpo: '{"tipo":"webhook.teste","dados":{"mensagem":"<b>negrito</b>"}}',
  historicoTentativas: [
    {
      numero: 1,
      statusHttp: 500,
      duracaoMs: 80,
      erro: 'HTTP 500',
      iniciadaEm: '2026-12-03T12:00:00.000Z',
    },
  ],
};

const { corpo: _corpo, historicoTentativas: _tentativas, ...ENTREGA } = ENTREGA_DETALHE;

test.describe('organização com rede simulada (spec 005)', () => {
  test('equipe: lista, menu de ações, convite enviado e acessibilidade', async ({ page, api }) => {
    await api.entrarComoAdmin();
    await api.responder('GET', '/v1/membros', 200, {
      itens: MEMBROS,
      pagina: 1,
      tamanho: 20,
      total: MEMBROS.length,
    });
    await api.responder('GET', '/v1/convites', 200, {
      itens: [CONVITE],
      pagina: 1,
      tamanho: 20,
      total: 1,
    });
    await api.responder('POST', '/v1/convites', 201, { ...CONVITE, email: 'novo@empresa.com.br' });

    await page.goto('/organizacao/equipe');

    await expect(page.getByRole('heading', { level: 1, name: 'Equipe' })).toBeVisible();
    await expect(page.getByRole('row', { name: /Ana Souza \(você\)/ })).toBeVisible();
    await semViolacoes(page);

    await page.getByRole('button', { name: 'Ações de João Lima' }).click();
    const menu = page.getByRole('menu');
    await expect(menu.getByRole('menuitem', { name: 'Reativar acesso' })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Desativar acesso' })).toHaveCount(0);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Convidar usuário' }).click();
    const dialogo = page.getByRole('dialog', { name: 'Convidar usuário' });
    await expect(dialogo.getByRole('radio', { name: /^Operador/ })).toBeChecked();
    await semViolacoes(page);
    await dialogo.getByRole('textbox', { name: /E-mail/ }).fill('novo@empresa.com.br');
    const envio = page.waitForRequest(
      (pedido) => pedido.method() === 'POST' && pedido.url() === `${URL_API_SIMULADA}/v1/convites`,
    );
    await dialogo.getByRole('button', { name: 'Enviar convite' }).click();
    expect((await envio).postDataJSON()).toEqual({
      email: 'novo@empresa.com.br',
      perfil: 'OPERADOR',
    });
    await expect(dialogo).toHaveCount(0);
    await expect(page).toHaveURL(/\/organizacao\/equipe\?aba=convites$/);
    await expect(page.getByRole('row', { name: /pedro@empresa\.com\.br/ })).toContainText(
      'Convite pendente',
    );
    await semViolacoes(page);
  });

  test('configurações: dados com máscara e acessibilidade', async ({ page, api }) => {
    await api.entrarComoAdmin();
    await api.responder('GET', '/v1/organizacao', 200, ORGANIZACAO);

    await page.goto('/organizacao/configuracoes');

    await expect(page.getByRole('textbox', { name: /CPF ou CNPJ/ })).toHaveValue(
      '11.222.333/0001-81',
    );
    await expect(page.getByRole('textbox', { name: /Telefone/ })).toHaveValue(
      '+55 (11) 98888-7777',
    );
    await page.getByRole('textbox', { name: /Nome da organização/ }).fill('Empresa Z');
    await expect(page.getByRole('region', { name: 'Alterações não salvas' })).toBeVisible();
    await semViolacoes(page);
  });

  test('API: chave criada aparece uma vez, com acessibilidade', async ({ page, api }) => {
    await api.entrarComoAdmin();
    await api.responder('GET', '/v1/integracoes/chaves-api', 200, { itens: [CHAVE] });
    await api.responder('POST', '/v1/integracoes/chaves-api', 201, {
      id: CHAVE.id,
      nome: 'Meu sistema',
      prefixo: CHAVE.prefixo,
      escopos: ['PEDIDOS_LER'],
      ipsPermitidos: [],
      chave: CHAVE_COMPLETA,
      criadaEm: CHAVE.criadaEm,
      aviso: 'Copie a chave agora. Por segurança, ela não será mostrada de novo.',
    });

    await page.goto('/organizacao/api');

    await expect(page.getByRole('link', { name: 'Documentação da API' })).toHaveAttribute(
      'href',
      `${URL_API_SIMULADA}/v1/docs`,
    );
    await expect(page.getByRole('row', { name: /Integração WABAZ/ })).toContainText('Ativa');
    await semViolacoes(page);

    await page.getByRole('button', { name: 'Nova chave de API' }).click();
    const dialogo = page.getByRole('dialog', { name: 'Nova chave de API' });
    await dialogo.getByRole('textbox', { name: /Nome/ }).fill('Meu sistema');
    await dialogo.getByRole('checkbox', { name: 'Consultar pedidos' }).check();
    await semViolacoes(page);
    const envio = page.waitForRequest(
      (pedido) =>
        pedido.method() === 'POST' &&
        pedido.url() === `${URL_API_SIMULADA}/v1/integracoes/chaves-api`,
    );
    await dialogo.getByRole('button', { name: 'Criar chave' }).click();
    expect((await envio).postDataJSON()).toEqual({ nome: 'Meu sistema', escopos: ['PEDIDOS_LER'] });

    const criada = page.getByRole('dialog', { name: 'Chave de API criada' });
    await expect(criada).toContainText(CHAVE_COMPLETA);
    await semViolacoes(page);
    await criada.getByRole('button', { name: 'Já copiei' }).click();
    await expect(criada).toHaveCount(0);
    await expect(page.getByText(CHAVE_COMPLETA)).toHaveCount(0);
  });

  test('webhook: detalhe, entregas e gaveta com o corpo como texto', async ({ page, api }) => {
    await api.entrarComoAdmin();
    await api.responder('GET', '/v1/integracoes/webhooks', 200, { itens: [WEBHOOK] });
    await api.responder('GET', `/v1/integracoes/webhooks/${WEBHOOK.id}`, 200, WEBHOOK);
    await api.responder('GET', `/v1/integracoes/webhooks/${WEBHOOK.id}/entregas`, 200, {
      itens: [ENTREGA],
      total: 1,
      pagina: 1,
      tamanho: 20,
    });
    await api.responder(
      'GET',
      `/v1/integracoes/webhooks/${WEBHOOK.id}/entregas/${ENTREGA.id}`,
      200,
      ENTREGA_DETALHE,
    );

    await page.goto('/organizacao/api?aba=webhooks');
    await page.getByRole('row', { name: /exemplo\.com\.br/ }).click();

    await expect(page).toHaveURL(new RegExp(`/organizacao/api/webhooks/${WEBHOOK.id}$`));
    await expect(page.getByRole('switch', { name: 'Ativo' })).toBeChecked();
    await expect(page.getByText(/X-WabazSMS-Assinatura/)).toBeVisible();
    await semViolacoes(page);

    await page.getByRole('row', { name: /Falhou/ }).click();
    const gaveta = page.getByRole('dialog', { name: 'Entrega do webhook' });
    await expect(gaveta.locator('pre')).toContainText('<b>negrito</b>');
    await expect(gaveta.locator('b', { hasText: 'negrito' })).toHaveCount(0);
    await semViolacoes(page);
  });
});
