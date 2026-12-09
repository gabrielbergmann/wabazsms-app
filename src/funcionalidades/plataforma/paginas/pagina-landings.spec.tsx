import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import {
  ID_LANDING,
  ID_ORGANIZACAO,
  landingResumoDeTeste,
  pagina,
  problema,
  sessaoPlataforma,
} from '@/testes/plataforma';
import { criarClienteTeste, renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaLandings } from './pagina-landings';

function simular(responder?: () => Response) {
  const buscas: URLSearchParams[] = [];
  servidor.use(
    http.get(`${URL_API}/v1/plataforma/landings`, ({ request }) => {
      buscas.push(new URL(request.url).searchParams);
      return (
        responder?.() ??
        HttpResponse.json(
          pagina([
            landingResumoDeTeste(),
            landingResumoDeTeste({
              id: '0193a3f2-8888-7000-8000-000000000002',
              nome: 'Rascunho',
              slug: null,
              status: 'RASCUNHO',
              venceEm: null,
            }),
          ]),
        )
      );
    }),
  );
  return buscas;
}

function montar(caminho = '/plataforma/landings') {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoPlataforma());
  return renderizar(<p>fora</p>, {
    caminho,
    cliente,
    rotasExtras: [
      { path: '/plataforma/landings', element: <PaginaLandings /> },
      { path: '/plataforma/landings/:id', element: <h1>Detalhe da landing</h1> },
    ],
  });
}

function url(roteador: ReturnType<typeof montar>['roteador']) {
  return new URLSearchParams(roteador.state.location.search);
}

describe('PaginaLandings', () => {
  it('lista nome, slug e status com o mapa de status-landing (RF31)', async () => {
    simular();
    montar();

    const tabela = await screen.findByRole('table', { name: 'Landings da plataforma' });
    const linhas = within(tabela).getAllByRole('row');
    expect(within(linhas[1]!).getByText('promo-natal')).toBeVisible();
    expect(within(linhas[1]!).getByText('Publicada')).toBeVisible();
    expect(within(linhas[2]!).getByText('sem endereço')).toBeVisible();
    expect(within(linhas[2]!).getAllByText('Rascunho')).toHaveLength(2);
  });

  it('organização, status e slug vão para a URL e a query (RF31)', async () => {
    const buscas = simular();
    const { usuario, roteador } = montar(`/plataforma/landings?organizacaoId=${ID_ORGANIZACAO}`);
    await screen.findByRole('table', { name: 'Landings da plataforma' });
    expect(buscas[0]!.get('organizacaoId')).toBe(ID_ORGANIZACAO);

    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'RETIRADA');
    await usuario.type(screen.getByRole('textbox', { name: 'Slug' }), 'promo');

    await vi.waitFor(() => {
      expect(url(roteador).get('slug')).toBe('promo');
    });
    expect(url(roteador).get('status')).toBe('RETIRADA');
    await vi.waitFor(() => {
      expect(buscas.at(-1)!.get('slug')).toBe('promo');
    });
    expect(buscas.at(-1)!.get('status')).toBe('RETIRADA');
    expect(buscas.at(-1)!.get('organizacaoId')).toBe(ID_ORGANIZACAO);
  });

  it('abre o detalhe ao clicar', async () => {
    simular();
    const { usuario, roteador } = montar();

    await usuario.click(await screen.findByText('Promo de Natal'));

    expect(await screen.findByRole('heading', { name: 'Detalhe da landing' })).toBeVisible();
    expect(roteador.state.location.pathname).toBe(`/plataforma/landings/${ID_LANDING}`);
  });

  it('vazio', async () => {
    simular(() => HttpResponse.json(pagina([])));
    montar();
    expect(await screen.findByText('Nenhuma landing encontrada')).toBeVisible();
  });

  it('erro mostra o detail', async () => {
    simular(() => problema(403, 'PLATAFORMA_ACESSO_NEGADO', 'Sem acesso à plataforma.'));
    montar();
    expect(await screen.findByText('Sem acesso à plataforma.')).toBeVisible();
  });
});
