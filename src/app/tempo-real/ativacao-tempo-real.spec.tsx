import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import { PaginaDetalhePedido } from '@/funcionalidades/pedidos/paginas/pagina-detalhe-pedido';
import { FonteFalsa } from '@/testes/fonte-eventos-falsa';
import { ativacaoDeTeste, ID_WABA, wabaDeTeste } from '@/testes/meta';
import { ID_PEDIDO, pedidoDeTeste } from '@/testes/pedidos';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { ligarEventosAoCache } from './use-eventos-tempo-real';

/** RNF04 da spec 006: do evento à etapa nova na tela, no máximo 2 s. */
const LIMITE_TEMPO_REAL_MS = 2_000;

describe('ativação na WABA em tempo real (spec 006)', () => {
  it('(RF21, RNF04) pedido.atualizado relê a ativação e o cartão mostra a etapa nova', async () => {
    let ativacao = ativacaoDeTeste();
    let leituras = 0;
    servidor.use(
      http.get(`${URL_API}/v1/pedidos/:id`, () =>
        HttpResponse.json(
          pedidoDeTeste({ ativacaoWaba: { wabaId: ID_WABA, nomeExibicao: 'Loja Exemplo' } }),
        ),
      ),
      http.get(`${URL_API}/v1/meta/ativacoes`, () => {
        leituras += 1;
        return HttpResponse.json({ itens: [ativacao], total: 1, pagina: 1, tamanho: 20 });
      }),
      http.get(`${URL_API}/v1/meta/wabas`, () => HttpResponse.json({ itens: [wabaDeTeste()] })),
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
    const etapas = await screen.findByRole('list', { name: 'Etapas da ativação na WABA' });
    expect(within(etapas).getAllByRole('listitem')[2]).toHaveAttribute('aria-current', 'step');

    ativacao = ativacaoDeTeste({
      etapa: 'CODIGO_RECEBIDO',
      etapas: { ...ativacao.etapas, codigoRecebidoEm: '2026-12-03T15:00:09.000Z' },
    });
    const inicio = performance.now();
    fonte.emitir('pedido.atualizado', JSON.stringify({ id: ID_PEDIDO }));

    await vi.waitFor(
      () => {
        const itens = within(
          screen.getByRole('list', { name: 'Etapas da ativação na WABA' }),
        ).getAllByRole('listitem');
        expect(itens[2]).toHaveTextContent('Código recebido (concluída)');
        expect(itens[3]).toHaveAttribute('aria-current', 'step');
      },
      { timeout: LIMITE_TEMPO_REAL_MS },
    );
    expect(performance.now() - inicio).toBeLessThan(LIMITE_TEMPO_REAL_MS);
    expect(leituras).toBe(2);
    encerrar();
  });
});
