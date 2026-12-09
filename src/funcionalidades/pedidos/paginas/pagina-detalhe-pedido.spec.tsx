import { act, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { PedidoDetalhe } from '@/compartilhado/api/gerado/modelos';
import { tipoEventoPedido } from '@/compartilhado/dominio/tipo-evento-pedido';
import * as toast from '@/compartilhado/ui/toast';
import { ID_PEDIDO, pedidoDeTeste } from '@/testes/pedidos';
import {
  criarClienteTeste,
  organizacaoDeTeste,
  renderizar,
  sessaoDeTeste,
} from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { TEXTO_CODIGO_APAGADO, TEXTOS_SITUACAO } from '../dominio/situacao-pedido';
import { MENSAGEM_NOVO_SMS, MENSAGEM_PEDIDO_CANCELADO } from '../hooks/use-acoes-pedido';
import { PaginaDetalhePedido } from './pagina-detalhe-pedido';

/** Resposta forçada; `undefined` segue o comportamento normal da API simulada. */
type Responder = (() => Response | undefined) | undefined;

function problema(status: number, codigo: string, detail: string) {
  return () => HttpResponse.json({ detail, codigo, rastreio: 'r-pedido' }, { status });
}

function simular(
  inicial: PedidoDetalhe,
  respostas: { obter?: Responder; cancelar?: Responder; novoSms?: Responder } = {},
) {
  let pedido = inicial;
  const chamadas = {
    leituras: 0,
    cancelamentos: [] as (string | null)[],
    novosSms: [] as (string | null)[],
  };
  servidor.use(
    http.get(`${URL_API}/v1/pedidos/:id`, () => {
      chamadas.leituras += 1;
      const forcada = respostas.obter?.();
      if (forcada !== undefined) return forcada;
      return HttpResponse.json(pedido);
    }),
    http.post(`${URL_API}/v1/pedidos/:id/cancelar`, ({ request }) => {
      chamadas.cancelamentos.push(request.headers.get('Idempotency-Key'));
      const forcada = respostas.cancelar?.();
      if (forcada !== undefined) return forcada;
      pedido = { ...pedido, status: 'CANCELADO', motivoCancelamento: 'CLIENTE' };
      return HttpResponse.json(pedido);
    }),
    http.post(`${URL_API}/v1/pedidos/:id/novo-sms`, ({ request }) => {
      chamadas.novosSms.push(request.headers.get('Idempotency-Key'));
      const forcada = respostas.novoSms?.();
      if (forcada !== undefined) return forcada;
      return HttpResponse.json(pedido);
    }),
    http.get(`${URL_API}/v1/pedidos`, () =>
      HttpResponse.json({ itens: [], pagina: 1, tamanho: 20, total: 0 }),
    ),
    http.get(`${URL_API}/v1/carteira`, () => HttpResponse.json({})),
  );
  return chamadas;
}

function montar(sessao = sessaoDeTeste(), id = ID_PEDIDO) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<p>fora</p>, {
    caminho: `/pedidos/${id}`,
    cliente,
    rotasExtras: [{ path: '/pedidos/:idPedido', element: <PaginaDetalhePedido /> }],
  });
}

const SESSAO_FINANCEIRO = sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste('FINANCEIRO') });

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('PaginaDetalhePedido', () => {
  it('mostra número formatado, código aguardado, tentativa e dados do pedido (RF12)', async () => {
    simular(pedidoDeTeste());
    montar();

    expect(await screen.findByRole('heading', { level: 1, name: 'Pedido Silver' })).toBeVisible();
    expect(screen.getByText('+55 11 98842-7310')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Copiar número' })).toBeVisible();
    expect(screen.getAllByText('Aguardando o código…').length).toBeGreaterThan(0);
    expect(screen.getByText('Tentativa 1 de 2')).toBeVisible();
    const origem = screen.getByText('Origem');
    expect(origem.nextElementSibling).toHaveTextContent('App');
    expect(screen.getByText('Ana Souza')).toBeVisible();
  });

  it('mostra o código recebido com copiar', async () => {
    simular(pedidoDeTeste({ status: 'CODIGO_RECEBIDO', codigoRecebido: '482915' }));
    montar();

    expect(await screen.findByText('482915')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Copiar código' })).toBeVisible();
    expect(screen.queryByText('Aguardando o código…')).not.toBeInTheDocument();
  });

  it('mostra finalizado em e a WABA de ativação nos dados do pedido', async () => {
    simular(
      pedidoDeTeste({
        status: 'CONCLUIDO',
        codigoRecebido: '482915',
        origem: 'API',
        finalizadoEm: '2026-12-03T15:10:00.000Z',
        ativacaoWaba: { wabaId: 'w1', nomeExibicao: 'Loja Centro' },
      }),
    );
    montar();

    const finalizado = await screen.findByText('Finalizado em');
    expect(finalizado.nextElementSibling).toHaveTextContent('03/12/2026, 12:10');
    expect(screen.getByText('Origem').nextElementSibling).toHaveTextContent('API');
    expect(screen.getByText('Ativar na WABA').nextElementSibling).toHaveTextContent('Loja Centro');
  });

  it('conta a janela em mm:ss de segundo em segundo (RF13)', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    vi.setSystemTime(new Date(Date.parse('2026-12-03T15:20:00.000Z') - 125_000));
    simular(pedidoDeTeste({ status: 'CODIGO_RECEBIDO', codigoRecebido: '482915' }));
    montar();

    const relogio = await screen.findByRole('timer');
    expect(relogio).toHaveTextContent('02:05');
    expect(relogio).toHaveAttribute('aria-live', 'off');
    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(relogio).toHaveTextContent('02:04');
    expect(screen.getByRole('progressbar', { name: 'Tempo restante da janela' })).toBeVisible();
  });

  it('rotula a linha do tempo em português, na ordem da API (RF14)', async () => {
    simular(pedidoDeTeste());
    montar();

    const lista = await screen.findByRole('list', { name: 'Andamento do pedido' });
    const itens = within(lista).getAllByRole('listitem');
    expect(itens.map((item) => item.textContent)).toEqual([
      expect.stringContaining(tipoEventoPedido.CRIADO),
      expect.stringContaining(tipoEventoPedido.NUMERO_OBTIDO),
      expect.stringContaining(tipoEventoPedido.AGUARDANDO_CODIGO),
    ]);
    expect(within(lista).getByText('Número reservado no provedor.')).toBeVisible();
  });

  it.each([
    [
      pedidoDeTeste({
        status: 'CANCELADO',
        motivoCancelamento: 'SEM_NUMERO_DISPONIVEL',
        numeroTelefone: null,
      }),
      TEXTOS_SITUACAO.semNumero,
    ],
    [pedidoDeTeste({ status: 'EXPIRADO' }), TEXTOS_SITUACAO.expirado],
    [pedidoDeTeste({ status: 'CONCLUIDO', codigoRecebido: '482915' }), TEXTOS_SITUACAO.concluido],
  ])('mostra o desfecho do pedido (RF16): %#', async (pedido, texto) => {
    simular(pedido);
    montar();
    expect(await screen.findByText(texto)).toBeVisible();
    expect(screen.queryByText('Aguardando o número…')).not.toBeInTheDocument();
  });

  it('mostra o estorno com valor e data (RF16)', async () => {
    simular(
      pedidoDeTeste({
        status: 'EXPIRADO',
        estorno: { valorCentavos: 1300, estornadoEm: '2026-12-03T15:20:05.000Z' },
      }),
    );
    montar();
    expect(await screen.findByText(/^Estornado: R\$\s13,00 em 03\/12\/2026/)).toBeVisible();
  });

  it('código apagado pela retenção não aparece (RF17)', async () => {
    simular(pedidoDeTeste({ status: 'CONCLUIDO', codigoApagado: true, codigoRecebido: null }));
    montar();
    expect(await screen.findByText(TEXTO_CODIGO_APAGADO)).toBeVisible();
    expect(screen.queryByText('Código recebido')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copiar código' })).not.toBeInTheDocument();
  });

  it('habilita o cancelamento sozinho quando passa de cancelavelApos (RF18)', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    vi.setSystemTime(new Date('2026-12-03T15:00:00.000Z'));
    const chamadas = simular(pedidoDeTeste());
    montar();

    const botao = await screen.findByRole('button', { name: 'Cancelar pedido' });
    expect(botao).toBeDisabled();
    const dica = screen.getByText('Cancelamento disponível em 00:30');
    expect(botao).toHaveAttribute('aria-describedby', dica.id);
    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(botao).toBeEnabled();
    expect(screen.queryByText(/Cancelamento disponível em/)).not.toBeInTheDocument();
    expect(chamadas.leituras).toBe(1);
  });

  it('cancela com Idempotency-Key e avisa (RF19)', async () => {
    const exibir = vi.spyOn(toast, 'exibirToast');
    const chamadas = simular(pedidoDeTeste({ cancelavelApos: '2026-01-01T00:00:00.000Z' }));
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Cancelar pedido' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Cancelar pedido?' });
    expect(
      within(dialogo).getByText(/O valor de R\$\s13,00 volta inteiro para o seu saldo\./),
    ).toBeVisible();
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar pedido' }));

    expect(await screen.findByText(TEXTOS_SITUACAO.canceladoCliente)).toBeVisible();
    expect(chamadas.cancelamentos).toHaveLength(1);
    expect(chamadas.cancelamentos[0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_PEDIDO_CANCELADO });
  });

  it('falha passageira no cancelamento repete com a mesma chave (RF19)', async () => {
    let falhar = true;
    const chamadas = simular(pedidoDeTeste({ cancelavelApos: '2026-01-01T00:00:00.000Z' }), {
      cancelar: () => {
        if (!falhar) return undefined;
        falhar = false;
        return problema(503, 'PROVEDOR_INDISPONIVEL', 'Provedor fora do ar.')();
      },
    });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Cancelar pedido' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Cancelar pedido?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar pedido' }));
    expect(await within(dialogo).findByText('Provedor fora do ar.')).toBeVisible();
    expect(chamadas.cancelamentos).toHaveLength(1);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText(TEXTOS_SITUACAO.canceladoCliente)).toBeVisible();
    expect(chamadas.cancelamentos).toHaveLength(2);
    expect(chamadas.cancelamentos[1]).toBe(chamadas.cancelamentos[0]);
  });

  it('fechar e reabrir a confirmação gera outra chave', async () => {
    const chamadas = simular(pedidoDeTeste({ cancelavelApos: '2026-01-01T00:00:00.000Z' }), {
      cancelar: problema(503, 'PROVEDOR_INDISPONIVEL', 'Provedor fora do ar.'),
    });
    const { usuario } = montar();

    for (const _ of [1, 2]) {
      await usuario.click(await screen.findByRole('button', { name: 'Cancelar pedido' }));
      const dialogo = await screen.findByRole('dialog', { name: 'Cancelar pedido?' });
      await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar pedido' }));
      await within(dialogo).findByText('Provedor fora do ar.');
      await usuario.click(within(dialogo).getByRole('button', { name: 'Voltar' }));
    }
    expect(chamadas.cancelamentos).toHaveLength(2);
    expect(chamadas.cancelamentos[1]).not.toBe(chamadas.cancelamentos[0]);
  });

  it('recusa por código já recebido mostra o detail e recarrega o pedido (RF20)', async () => {
    const chamadas = simular(pedidoDeTeste({ cancelavelApos: '2026-01-01T00:00:00.000Z' }), {
      cancelar: problema(409, 'PEDIDO_CODIGO_JA_RECEBIDO', 'O código já chegou.'),
    });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Cancelar pedido' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Cancelar pedido?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar pedido' }));

    expect(await screen.findByText('O código já chegou.')).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await vi.waitFor(() => {
      expect(chamadas.leituras).toBe(2);
    });
  });

  it('pede novo SMS sem Idempotency-Key e avisa (RF21)', async () => {
    const exibir = vi.spyOn(toast, 'exibirToast');
    const chamadas = simular(
      pedidoDeTeste({
        status: 'CODIGO_RECEBIDO',
        codigoRecebido: '482915',
        podeSolicitarNovoSms: true,
      }),
    );
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Pedir novo SMS' }));
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_NOVO_SMS });
    });
    expect(chamadas.novosSms).toEqual([null]);
    expect(screen.queryByRole('button', { name: 'Cancelar pedido' })).not.toBeInTheDocument();
  });

  it('novo SMS indisponível mostra o detail (RF21)', async () => {
    simular(
      pedidoDeTeste({
        status: 'CODIGO_RECEBIDO',
        codigoRecebido: '482915',
        podeSolicitarNovoSms: true,
      }),
      { novoSms: problema(422, 'PEDIDO_NOVO_SMS_INDISPONIVEL', 'A janela fechou.') },
    );
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Pedir novo SMS' }));
    expect(await screen.findByText('A janela fechou.')).toBeVisible();
    expect(screen.getByText('r-pedido')).toBeVisible();
  });

  it('Financeiro não vê cancelar nem novo SMS (RF22)', async () => {
    simular(pedidoDeTeste({ podeSolicitarNovoSms: true }));
    montar(SESSAO_FINANCEIRO);

    expect(await screen.findByText('+55 11 98842-7310')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Cancelar pedido' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pedir novo SMS' })).not.toBeInTheDocument();
  });

  it.each([
    [404, 'PEDIDO_NAO_ENCONTRADO'],
    [400, 'VALIDACAO_FALHOU'],
  ])('%i %s mostra "Pedido não encontrado" (RF23)', async (status, codigo) => {
    simular(pedidoDeTeste(), { obter: problema(status, codigo, 'Pedido não encontrado.') });
    montar();

    expect(await screen.findByRole('heading', { name: 'Pedido não encontrado' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Voltar para pedidos' })).toHaveAttribute(
      'href',
      '/pedidos',
    );
  });

  it('erro inesperado mostra o aviso com rastreio', async () => {
    simular(pedidoDeTeste(), { obter: problema(500, 'ERRO_INTERNO', 'Falhou aqui.') });
    montar();
    expect(await screen.findByText('Falhou aqui.')).toBeVisible();
  });

  it('não leva número nem código ao título nem ao console (RNF04)', async () => {
    const espioes = (['log', 'info', 'warn', 'error', 'debug'] as const).map((metodo) =>
      vi.spyOn(console, metodo),
    );
    simular(pedidoDeTeste({ status: 'CODIGO_RECEBIDO', codigoRecebido: '482915' }));
    montar();

    expect(await screen.findByText('482915')).toBeVisible();
    expect(document.title).toContain('Pedido Silver');
    expect(document.title).not.toMatch(/98842|482915/);
    for (const espiao of espioes) {
      for (const chamada of espiao.mock.calls) {
        expect(JSON.stringify(chamada)).not.toMatch(/98842|482915/);
      }
    }
  });
});
