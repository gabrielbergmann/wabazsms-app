import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import { PaginaDetalheRecarga } from '@/funcionalidades/carteira/paginas/pagina-detalhe-recarga';
import { ID_RECARGA, recargaDeTeste } from '@/testes/carteira';
import { FonteFalsa } from '@/testes/fonte-eventos-falsa';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { ligarEventosAoCache } from './use-eventos-tempo-real';

afterEach(() => {
  vi.useRealTimers();
});

describe('recarga em tempo real', () => {
  it('carteira.atualizada relê a recarga aberta e a tela mostra a confirmação (RF15)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-03T13:10:00.000Z'));
    let recarga = recargaDeTeste();
    let leituras = 0;
    servidor.use(
      http.get(`${URL_API}/v1/recargas/:id`, () => {
        leituras += 1;
        return HttpResponse.json(recarga);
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
      caminho: `/carteira/recargas/${ID_RECARGA}`,
      cliente,
      rotasExtras: [{ path: '/carteira/recargas/:idRecarga', element: <PaginaDetalheRecarga /> }],
    });
    expect(await screen.findByText(`PIX-SIMULADO-${ID_RECARGA}`)).toBeVisible();

    recarga = recargaDeTeste({ status: 'CONFIRMADA', confirmadaEm: '2026-12-03T13:10:01.000Z' });
    fonte.emitir(
      'carteira.atualizada',
      JSON.stringify({ saldoDisponivelCentavos: 23_450, saldoReservadoCentavos: 1_300 }),
    );

    expect(
      await screen.findByText('Recarga confirmada. R$ 50,00 entrou no seu saldo.'),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Ver extrato' })).toBeVisible();
    expect(screen.queryByText(`PIX-SIMULADO-${ID_RECARGA}`)).not.toBeInTheDocument();
    expect(leituras).toBe(2);
    encerrar();
  });
});
