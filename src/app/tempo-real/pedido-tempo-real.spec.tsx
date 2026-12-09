import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import { PaginaDetalhePedido } from '@/funcionalidades/pedidos/paginas/pagina-detalhe-pedido';
import { FonteFalsa } from '@/testes/fonte-eventos-falsa';
import { ID_PEDIDO, pedidoDeTeste } from '@/testes/pedidos';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { ligarEventosAoCache } from './use-eventos-tempo-real';

describe('pedido em tempo real', () => {
  it('pedido.atualizado invalida o detalhe aberto e a tela mostra o código novo (RF15)', async () => {
    let pedido = pedidoDeTeste();
    let leituras = 0;
    servidor.use(
      http.get(`${URL_API}/v1/pedidos/:id`, () => {
        leituras += 1;
        return HttpResponse.json(pedido);
      }),
    );
    const cliente = criarClienteTeste();
    cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoDeTeste());
    FonteFalsa.criadas = [];
    const encerrar = ligarEventosAoCache(cliente, {
      navegar: vi.fn(),
      criarFonte: (url) => new FonteFalsa(url),
    });
    const fonte = FonteFalsa.criadas[0]!;
    fonte.abrir();
    renderizar(<p>fora</p>, {
      caminho: `/pedidos/${ID_PEDIDO}`,
      cliente,
      rotasExtras: [{ path: '/pedidos/:idPedido', element: <PaginaDetalhePedido /> }],
    });
    expect((await screen.findAllByText('Aguardando o código…')).length).toBeGreaterThan(0);

    pedido = pedidoDeTeste({
      status: 'CODIGO_RECEBIDO',
      codigoRecebido: '482915',
      codigoRecebidoEm: '2026-12-03T15:00:08.000Z',
    });
    fonte.emitir('pedido.atualizado', JSON.stringify({ id: ID_PEDIDO }));

    expect(await screen.findByText('482915')).toBeVisible();
    expect(leituras).toBe(2);
    encerrar();
  });
});
