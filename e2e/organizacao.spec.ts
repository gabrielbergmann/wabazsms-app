import type { Convite, Membro, Organizacao } from '../src/compartilhado/api/gerado/modelos';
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

  test('API e webhooks: em breve, com o link da documentação', async ({ page, api }) => {
    await api.entrarComoAdmin();

    await page.goto('/organizacao/api');

    await expect(page.getByText('Chaves de API e webhooks em breve')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Documentação da API' })).toHaveAttribute(
      'href',
      `${URL_API_SIMULADA}/v1/docs`,
    );
    await semViolacoes(page);
  });
});
