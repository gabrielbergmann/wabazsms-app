import { fireEvent, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import {
  ID_ORGANIZACAO,
  pagina,
  problema,
  recargaPlataformaDeTeste,
  sessaoPlataforma,
} from '@/testes/plataforma';
import { criarClienteTeste, renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaRecargas } from './pagina-recargas';

const OUTRA = recargaPlataformaDeTeste({
  id: 'outra',
  status: 'CONFIRMADA',
  confirmadaEm: '2026-12-03T13:01:00.000Z',
  valorPagoCentavos: null,
});

function simular(responder?: () => Response) {
  const buscas: URLSearchParams[] = [];
  servidor.use(
    http.get(`${URL_API}/v1/plataforma/recargas`, ({ request }) => {
      buscas.push(new URL(request.url).searchParams);
      return (
        responder?.() ?? HttpResponse.json(pagina([recargaPlataformaDeTeste({ id: 'abc' }), OUTRA]))
      );
    }),
  );
  return buscas;
}

function montar(caminho = '/plataforma/recargas') {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoPlataforma());
  return renderizar(<p>fora</p>, {
    caminho,
    cliente,
    rotasExtras: [{ path: '/plataforma/recargas', element: <PaginaRecargas /> }],
  });
}

function url(roteador: ReturnType<typeof montar>['roteador']) {
  return new URLSearchParams(roteador.state.location.search);
}

describe('PaginaRecargas', () => {
  it('com ?destaque=abc na página realça a linha com aria-current (RF30)', async () => {
    const buscas = simular();
    montar('/plataforma/recargas?status=EM_ANALISE&destaque=abc');

    const tabela = await screen.findByRole('table', { name: 'Recargas da plataforma' });
    const [, destacada, outra] = within(tabela).getAllByRole('row');
    expect(destacada).toHaveAttribute('aria-current', 'true');
    expect(within(destacada!).getByText('Em análise')).toBeVisible();
    expect(outra).not.toHaveAttribute('aria-current');
    expect(screen.queryByText(/não está nesta página/)).not.toBeInTheDocument();
    expect(buscas[0]!.get('status')).toBe('EM_ANALISE');
    expect(buscas[0]!.has('destaque')).toBe(false);
  });

  it('com o destaque fora da página mostra o Aviso com o id (RF30)', async () => {
    simular(() => HttpResponse.json(pagina([OUTRA])));
    montar('/plataforma/recargas?destaque=abc');

    const aviso = await screen.findByText(/não está nesta página da lista/);
    expect(within(aviso).getByText('abc')).toBeVisible();
  });

  it('organização, status e período vão para a URL e a query, mantendo o destaque (RF30)', async () => {
    const buscas = simular();
    const { usuario, roteador } = montar('/plataforma/recargas?destaque=abc');
    await screen.findByRole('table', { name: 'Recargas da plataforma' });

    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'CONFIRMADA');
    fireEvent.change(screen.getByLabelText('De'), { target: { value: '2026-12-01' } });
    await usuario.type(screen.getByRole('textbox', { name: 'Organização (id)' }), ID_ORGANIZACAO);

    await vi.waitFor(() => {
      expect(url(roteador).get('organizacaoId')).toBe(ID_ORGANIZACAO);
    });
    expect(url(roteador).get('status')).toBe('CONFIRMADA');
    expect(url(roteador).get('de')).toBe('2026-12-01');
    expect(url(roteador).get('destaque')).toBe('abc');
    await vi.waitFor(() => {
      expect(buscas.at(-1)!.get('organizacaoId')).toBe(ID_ORGANIZACAO);
    });
    expect(buscas.at(-1)!.get('de')).toBe('2026-12-01');
  });

  it('período invertido não chama a API', async () => {
    const buscas = simular();
    montar('/plataforma/recargas?de=2026-12-07&ate=2026-12-01');

    expect(await screen.findByText('Período inválido')).toBeVisible();
    expect(buscas).toHaveLength(0);
  });

  it('vazio e erro', async () => {
    simular(() => HttpResponse.json(pagina([])));
    montar();
    expect(await screen.findByText('Nenhuma recarga encontrada')).toBeVisible();
  });

  it('erro mostra o detail', async () => {
    simular(() => problema(403, 'PLATAFORMA_ACESSO_NEGADO', 'Sem acesso à plataforma.'));
    montar();
    expect(await screen.findByText('Sem acesso à plataforma.')).toBeVisible();
  });
});
