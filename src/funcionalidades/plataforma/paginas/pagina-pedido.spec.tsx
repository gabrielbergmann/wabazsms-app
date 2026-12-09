import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { PedidoPlataformaDetalhe } from '@/compartilhado/api/gerado/modelos';
import {
  ID_ORGANIZACAO,
  ID_PEDIDO_PLATAFORMA,
  pedidoDetalheDeTeste,
  problema,
  sessaoPlataforma,
} from '@/testes/plataforma';
import { criarClienteTeste, renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaPedido } from './pagina-pedido';

const MOTIVO = 'Código não chegou ao cliente';

function simular({
  pedido = pedidoDetalheDeTeste(),
  estornar,
}: { pedido?: PedidoPlataformaDetalhe; estornar?: () => Response | undefined } = {}) {
  const chamadas = {
    leituras: 0,
    estornos: [] as { caminho: string; corpo: unknown; chave: string | null }[],
  };
  servidor.use(
    http.get(`${URL_API}/v1/plataforma/pedidos/:id`, () => {
      chamadas.leituras += 1;
      return HttpResponse.json(pedido);
    }),
    http.post(
      `${URL_API}/v1/plataforma/organizacoes/:organizacaoId/pedidos/:pedidoId/estornos`,
      async ({ request }) => {
        chamadas.estornos.push({
          caminho: new URL(request.url).pathname,
          corpo: await request.json(),
          chave: request.headers.get('Idempotency-Key'),
        });
        return (
          estornar?.() ??
          HttpResponse.json(
            {
              lancamentoId: '0193a3f2-4444-7000-8000-000000000009',
              valorEstornadoTotalCentavos: 1_500,
              saldoDisponivelCentavos: 11_000,
            },
            { status: 201 },
          )
        );
      },
    ),
  );
  return chamadas;
}

function montar(sessao = sessaoPlataforma()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<p>fora</p>, {
    caminho: `/plataforma/pedidos/${ID_PEDIDO_PLATAFORMA}`,
    cliente,
    rotasExtras: [{ path: '/plataforma/pedidos/:idPedido', element: <PaginaPedido /> }],
  });
}

describe('PaginaPedido', () => {
  it('mostra dados, valores, tentativas e lançamentos, sem código nem SMS (RF27)', async () => {
    simular();
    montar();

    expect(await screen.findByRole('heading', { name: 'Pedido Silver' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Empresa X' })).toHaveAttribute(
      'href',
      `/plataforma/organizacoes/${ID_ORGANIZACAO}`,
    );
    expect(screen.getByText('1 de 3')).toBeVisible();
    expect(screen.getByText('Pedido criado')).toBeVisible();
    const tentativas = screen.getByRole('table', { name: 'Tentativas do pedido' });
    expect(within(tentativas).getByText('Código recebido')).toBeVisible();
    expect(within(tentativas).getByText('R$ 6,00')).toBeVisible();
    expect(within(tentativas).getByText('+5511999990000 (Vivo)')).toBeVisible();
    const lancamentos = screen.getByRole('table', { name: 'Lançamentos do pedido' });
    expect(within(lancamentos).getByText('Cobrança')).toBeVisible();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByText(/Código do SMS|Texto do SMS/i)).not.toBeInTheDocument();
  });

  it('tentativa sem cotação mostra o custo na moeda; sem custo, traço; falha com o motivo', async () => {
    const base = pedidoDetalheDeTeste().historicoTentativas[0]!;
    simular({
      pedido: pedidoDetalheDeTeste({
        provedorFinal: null,
        motivoCancelamento: 'Cancelado pelo cliente',
        historicoTentativas: [
          { ...base, custoBrlCentavos: null, custoCentavos: 110, custoMoeda: 'USD' },
          {
            ...base,
            id: '0193a3f2-bbbb-7000-8000-000000000002',
            ordem: 2,
            status: 'FALHOU',
            recebeuCodigo: false,
            motivoFalha: 'Provedor sem números',
            custoBrlCentavos: null,
            custoCentavos: null,
            numeroTelefone: null,
            finalizadaEm: null,
          },
        ],
        linhaDoTempo: [],
      }),
    });
    montar();

    const tentativas = await screen.findByRole('table', { name: 'Tentativas do pedido' });
    expect(within(tentativas).getByText('USD 1,10')).toBeVisible();
    expect(within(tentativas).getByText('FALHOU')).toBeVisible();
    expect(within(tentativas).getByText('Provedor sem números')).toBeVisible();
    expect(within(tentativas).getByText('Em andamento')).toBeVisible();
    expect(screen.getByText('Cancelado pelo cliente')).toBeVisible();
    expect(screen.queryByText('Linha do tempo')).not.toBeInTheDocument();
  });

  it('capturado 1500 e estornado 500 sugere R$ 10,00 e envia com Idempotency-Key (RF28, RNF04)', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Estornar' }));
    const modal = await screen.findByRole('dialog', { name: 'Estornar pedido' });
    const valor = within(modal).getByRole('textbox', { name: /Valor do estorno/ });
    expect(valor).toHaveValue('10,00');
    expect(valor).toHaveAccessibleDescription('Em reais. Máximo: R$ 10,00.');
    await usuario.type(within(modal).getByRole('textbox', { name: /Motivo/ }), MOTIVO);
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));

    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar estorno' });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Estornar R$ 10,00' }));

    await vi.waitFor(() => {
      expect(chamadas.estornos).toHaveLength(1);
    });
    expect(chamadas.estornos[0]).toEqual({
      caminho: `/v1/plataforma/organizacoes/${ID_ORGANIZACAO}/pedidos/${ID_PEDIDO_PLATAFORMA}/estornos`,
      corpo: { valorCentavos: 1000, motivo: MOTIVO },
      chave: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
    });
    await vi.waitFor(() => {
      expect(chamadas.leituras).toBe(2);
    });
  });

  it('nova tentativa após 500 usa a mesma Idempotency-Key (RNF04)', async () => {
    let tentativa = 0;
    const chamadas = simular({
      estornar: () => {
        tentativa += 1;
        return tentativa === 1 ? problema(500, 'ERRO_INTERNO', 'Falha inesperada.') : undefined;
      },
    });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Estornar' }));
    const modal = await screen.findByRole('dialog', { name: 'Estornar pedido' });
    await usuario.type(within(modal).getByRole('textbox', { name: /Motivo/ }), MOTIVO);
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar estorno' });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Estornar R$ 10,00' }));
    expect(await within(confirmacao).findByText('Falha inesperada.')).toBeVisible();
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Tentar de novo' }));

    await vi.waitFor(() => {
      expect(chamadas.estornos).toHaveLength(2);
    });
    expect(chamadas.estornos[1]!.chave).toBe(chamadas.estornos[0]!.chave);
  });

  it('capturado igual ao estornado não oferece "Estornar" (RF28)', async () => {
    simular({
      pedido: pedidoDetalheDeTeste({ valorCapturadoCentavos: 1_500, estornadoCentavos: 1_500 }),
    });
    montar();

    expect(await screen.findByRole('heading', { name: 'Pedido Silver' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Estornar' })).not.toBeInTheDocument();
  });

  it('valor acima do máximo mostra o erro no campo (RNF02)', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Estornar' }));
    const modal = await screen.findByRole('dialog', { name: 'Estornar pedido' });
    const valor = within(modal).getByRole('textbox', { name: /Valor do estorno/ });
    await usuario.clear(valor);
    await usuario.type(valor, '2000');
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));

    expect(valor).toHaveAttribute('aria-invalid', 'true');
    expect(valor).toHaveAccessibleDescription(/R\$ 10,00/);
    expect(within(modal).getByRole('textbox', { name: /Motivo/ })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(chamadas.estornos).toHaveLength(0);
  });

  it('422 PLATAFORMA_ESTORNO_INVALIDO mostra o detail no campo de valor (RF29)', async () => {
    simular({
      estornar: () =>
        problema(422, 'PLATAFORMA_ESTORNO_INVALIDO', 'O máximo estornável é R$ 8,00.'),
    });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Estornar' }));
    const modal = await screen.findByRole('dialog', { name: 'Estornar pedido' });
    await usuario.type(within(modal).getByRole('textbox', { name: /Motivo/ }), MOTIVO);
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar estorno' });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Estornar R$ 10,00' }));

    const reaberto = await screen.findByRole('dialog', { name: 'Estornar pedido' });
    const valor = within(reaberto).getByRole('textbox', { name: /Valor do estorno/ });
    await vi.waitFor(() => {
      expect(valor).toHaveAccessibleDescription(/O máximo estornável é R\$ 8,00\./);
    });
    expect(valor).toHaveAttribute('aria-invalid', 'true');
  });

  it('"Cancelar" fecha o modal sem chamar a API', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Estornar' }));
    const modal = await screen.findByRole('dialog', { name: 'Estornar pedido' });
    await usuario.click(within(modal).getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(chamadas.estornos).toHaveLength(0);
  });

  it('só leitura: sem "Estornar" (RF04)', async () => {
    simular();
    montar(sessaoPlataforma({ perfil: 'SUPORTE', permissoes: ['plataforma:ler'] }));

    expect(await screen.findByRole('heading', { name: 'Pedido Silver' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Estornar' })).not.toBeInTheDocument();
  });

  it('404 PLATAFORMA_PEDIDO_NAO_ENCONTRADO mostra "Não encontrado" com link para a lista (RF34)', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/plataforma/pedidos/:id`, () =>
        problema(404, 'PLATAFORMA_PEDIDO_NAO_ENCONTRADO', 'Pedido não encontrado.'),
      ),
    );
    montar();

    expect(await screen.findByText('Não encontrado')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Voltar para pedidos' })).toHaveAttribute(
      'href',
      '/plataforma/pedidos',
    );
  });

  it('outro erro mostra o aviso com o detail', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/plataforma/pedidos/:id`, () =>
        problema(403, 'PLATAFORMA_SOMENTE_LEITURA', 'Seu perfil só pode consultar.'),
      ),
    );
    montar();

    expect(await screen.findByText('Seu perfil só pode consultar.')).toBeVisible();
  });
});
