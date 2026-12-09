import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { PaginaRecargas as PaginaDeRecargas } from '@/compartilhado/api/gerado/modelos';
import { ID_RECARGA, paginaRecargas, recargaDeTeste } from '@/testes/carteira';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaRecargas } from './pagina-recargas';

function simular(pagina: PaginaDeRecargas = paginaRecargas([recargaDeTeste()])) {
  const chamadas = { buscas: [] as URLSearchParams[] };
  servidor.use(
    http.get(`${URL_API}/v1/recargas`, ({ request }) => {
      chamadas.buscas.push(new URL(request.url).searchParams);
      return HttpResponse.json(pagina);
    }),
  );
  return chamadas;
}

function montar(caminho = '/carteira/recargas', sessao = sessaoDeTeste()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<p>fora</p>, {
    caminho,
    cliente,
    rotasExtras: [
      { path: '/carteira/recargas', element: <PaginaRecargas /> },
      { path: '/carteira/recargas/:idRecarga', element: <h1>Detalhe aberto</h1> },
    ],
  });
}

function parametrosDaUrl(roteador: ReturnType<typeof montar>['roteador']) {
  return new URLSearchParams(roteador.state.location.search);
}

describe('PaginaRecargas', () => {
  it('lista as recargas com Criada em, Valor, Status e Confirmada em, 20 por página (RF20)', async () => {
    const chamadas = simular(
      paginaRecargas([
        recargaDeTeste(),
        recargaDeTeste({
          id: '0193a3f2-3333-7000-8000-000000000002',
          status: 'CONFIRMADA',
          valorCentavos: 10_000,
          confirmadaEm: '2026-12-02T15:00:00.000Z',
        }),
      ]),
    );
    montar();

    const tabela = await screen.findByRole('table', { name: 'Recargas da organização' });
    const cabecalhos = within(tabela)
      .getAllByRole('columnheader')
      .map((celula) => celula.textContent);
    expect(cabecalhos).toEqual(['Criada em', 'Valor', 'Status', 'Confirmada em']);
    expect(await within(tabela).findByText('Aguardando pagamento')).toBeVisible();
    expect(within(tabela).getByText('Confirmada')).toBeVisible();
    expect(within(tabela).getByText('02/12/2026, 12:00')).toBeVisible();
    expect(within(tabela).getByText(/R\$\s100,00/)).toBeVisible();
    expect(chamadas.buscas[0]?.get('tamanho')).toBe('20');
    expect(chamadas.buscas[0]?.get('pagina')).toBe('1');
    expect(chamadas.buscas[0]?.has('status')).toBe(false);
  });

  it('a linha leva ao detalhe (RF20)', async () => {
    simular();
    const { usuario, roteador } = montar();

    await usuario.click(await screen.findByText('Aguardando pagamento'));
    expect(await screen.findByRole('heading', { name: 'Detalhe aberto' })).toBeVisible();
    expect(roteador.state.location.pathname).toBe(`/carteira/recargas/${ID_RECARGA}`);
  });

  it('filtro "Aguardando pagamento" vai para a URL e para a chamada (RF20)', async () => {
    const chamadas = simular();
    const { usuario, roteador } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Status: Todos' }));
    await usuario.click(await screen.findByRole('radio', { name: 'Aguardando pagamento' }));

    await vi.waitFor(() => {
      expect(parametrosDaUrl(roteador).get('status')).toBe('PENDENTE');
    });
    await vi.waitFor(() => {
      expect(chamadas.buscas.at(-1)?.get('status')).toBe('PENDENTE');
    });
  });

  it('sem recargas mostra "Nenhuma recarga ainda" com "Adicionar saldo" (RF21)', async () => {
    simular(paginaRecargas([]));
    montar();

    expect(await screen.findByText('Nenhuma recarga ainda')).toBeVisible();
    const links = screen.getAllByRole('link', { name: 'Adicionar saldo' });
    expect(links.length).toBe(2);
    expect(links[1]).toHaveAttribute('href', '/carteira/recarga');
  });

  it('sem permissão de recarregar não oferece "Adicionar saldo" (RF21)', async () => {
    simular(paginaRecargas([]));
    montar(
      '/carteira/recargas',
      sessaoDeTeste({}, { permissoes: ['organizacao:ler', 'carteira:ler-extrato'] }),
    );

    expect(await screen.findByText('Nenhuma recarga ainda')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Adicionar saldo' })).not.toBeInTheDocument();
  });

  it('filtro sem resultado mostra "Nenhuma recarga encontrada" e limpa (RF21)', async () => {
    simular(paginaRecargas([]));
    const { usuario, roteador } = montar('/carteira/recargas?status=FALHOU');

    expect(await screen.findByText('Nenhuma recarga encontrada')).toBeVisible();
    await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    await vi.waitFor(() => {
      expect(parametrosDaUrl(roteador).has('status')).toBe(false);
    });
  });

  it('paginação muda a página na URL', async () => {
    simular(paginaRecargas([recargaDeTeste()], 45));
    const { usuario, roteador } = montar();

    await usuario.click(await screen.findByRole('button', { name: /Próxima/ }));
    await vi.waitFor(() => {
      expect(parametrosDaUrl(roteador).get('pagina')).toBe('2');
    });
  });

  it('erro da API mostra o aviso', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/recargas`, () =>
        HttpResponse.json(
          { detail: 'Falhou a lista.', codigo: 'ERRO_INTERNO', rastreio: 'r-lista' },
          { status: 500 },
        ),
      ),
    );
    montar();
    expect(await screen.findByText('Falhou a lista.')).toBeVisible();
  });
});
