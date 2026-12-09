import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import type { Notificacao } from '@/compartilhado/api/gerado/modelos';
import { renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaNotificacoes } from './pagina-notificacoes';

function notificacao(alteracoes: Partial<Notificacao>): Notificacao {
  return {
    id: 'n1',
    tipo: 'pedido.codigo_recebido',
    titulo: 'Código recebido',
    mensagem: 'O pedido Silver recebeu o código.',
    link: '/pedidos/abc',
    organizacaoId: null,
    lida: false,
    lidaEm: null,
    criadoEm: '2026-12-03T15:00:00.000Z',
    ...alteracoes,
  };
}

const ITENS = [
  notificacao({}),
  notificacao({ id: 'n2', titulo: 'Link externo', link: '//site.com' }),
  notificacao({ id: 'n3', titulo: 'Recarga confirmada', link: null, lida: true }),
];

function simular(itens = ITENS) {
  const chamadas = {
    buscas: [] as URLSearchParams[],
    lidas: [] as string[],
    todas: 0,
  };
  servidor.use(
    http.get(`${URL_API}/v1/notificacoes`, ({ request }) => {
      const parametros = new URL(request.url).searchParams;
      chamadas.buscas.push(parametros);
      const filtrados =
        parametros.get('apenasNaoLidas') === 'true' ? itens.filter((item) => !item.lida) : itens;
      return HttpResponse.json({
        itens: filtrados,
        total: filtrados.length,
        pagina: 1,
        tamanho: 20,
        totalNaoLidas: itens.filter((item) => !item.lida).length,
      });
    }),
    http.post(`${URL_API}/v1/notificacoes/:id/lida`, ({ params }) => {
      chamadas.lidas.push(String(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(`${URL_API}/v1/notificacoes/marcar-todas-lidas`, () => {
      chamadas.todas += 1;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return chamadas;
}

function montar(caminho = '/notificacoes') {
  return renderizar(<p>fora</p>, {
    caminho,
    rotasExtras: [
      { path: '/notificacoes', element: <PaginaNotificacoes /> },
      { path: '/pedidos/:idPedido', element: <h1>Pedido aberto</h1> },
    ],
  });
}

describe('PaginaNotificacoes', () => {
  it('lista título, mensagem, data e a marca de não lida (RF29)', async () => {
    const chamadas = simular();
    montar();

    const tabela = await screen.findByRole('table', { name: 'Notificações' });
    expect(await within(tabela).findByText('Código recebido')).toBeVisible();
    expect(within(tabela).getAllByText('O pedido Silver recebeu o código.')).toHaveLength(3);
    expect(within(tabela).getAllByText('Não lida')).toHaveLength(2);
    expect(within(tabela).getAllByText('03/12/2026, 12:00')).toHaveLength(3);
    expect(chamadas.buscas[0]?.get('apenasNaoLidas')).toBeNull();
  });

  it('"Só não lidas" vai para a URL e para a chamada (RF29)', async () => {
    const chamadas = simular();
    const { usuario, roteador } = montar();

    await usuario.click(await screen.findByRole('button', { name: /^Só não lidas/ }));
    await vi.waitFor(() => {
      expect(roteador.state.location.search).toBe('?apenasNaoLidas=true');
    });
    await vi.waitFor(() => {
      expect(chamadas.buscas.at(-1)?.get('apenasNaoLidas')).toBe('true');
    });
    expect(await screen.findByText('Link externo')).toBeVisible();
    expect(screen.queryByText('Recarga confirmada')).not.toBeInTheDocument();
  });

  it('clicar marca como lida e segue link interno (RF30)', async () => {
    const chamadas = simular();
    const { usuario, roteador } = montar();

    await usuario.click(await screen.findByText('Código recebido'));
    expect(await screen.findByRole('heading', { name: 'Pedido aberto' })).toBeVisible();
    expect(roteador.state.location.pathname).toBe('/pedidos/abc');
    expect(chamadas.lidas).toEqual(['n1']);
  });

  it('link externo só marca como lida, sem navegar (RF30)', async () => {
    const chamadas = simular();
    const { usuario, roteador } = montar();

    await usuario.click(await screen.findByText('Link externo'));
    await vi.waitFor(() => {
      expect(chamadas.lidas).toEqual(['n2']);
    });
    expect(roteador.state.location.pathname).toBe('/notificacoes');
  });

  it('notificação já lida não chama a API de novo', async () => {
    const chamadas = simular();
    const { usuario, roteador } = montar();

    await usuario.click(await screen.findByText('Recarga confirmada'));
    expect(chamadas.lidas).toEqual([]);
    expect(roteador.state.location.pathname).toBe('/notificacoes');
  });

  it('"Marcar todas como lidas" chama a rota e recarrega a lista (RF30)', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Marcar todas como lidas' }));
    await vi.waitFor(() => {
      expect(chamadas.todas).toBe(1);
    });
    await vi.waitFor(() => {
      expect(chamadas.buscas.length).toBeGreaterThanOrEqual(2);
    });
  });

  it('sem notificações mostra o vazio', async () => {
    simular([]);
    montar('/notificacoes?apenasNaoLidas=true');
    expect(await screen.findByText('Nenhuma notificação não lida')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Marcar todas como lidas' })).toBeDisabled();
  });
});
