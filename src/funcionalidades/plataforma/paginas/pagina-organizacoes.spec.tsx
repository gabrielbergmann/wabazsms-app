import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import {
  ID_ORGANIZACAO,
  organizacaoResumoDeTeste,
  pagina,
  problema,
  sessaoPlataforma,
} from '@/testes/plataforma';
import { criarClienteTeste, renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaOrganizacoes } from './pagina-organizacoes';

function simular(responder?: () => Response) {
  const buscas: URLSearchParams[] = [];
  servidor.use(
    http.get(`${URL_API}/v1/plataforma/organizacoes`, ({ request }) => {
      buscas.push(new URL(request.url).searchParams);
      return (
        responder?.() ??
        HttpResponse.json(
          pagina(
            [
              organizacaoResumoDeTeste(),
              organizacaoResumoDeTeste({
                id: '0193a3f2-1111-7000-8000-000000000002',
                nome: 'Loja Y',
                status: 'BLOQUEADA',
              }),
            ],
            45,
          ),
        )
      );
    }),
  );
  return buscas;
}

function montar(caminho = '/plataforma/organizacoes') {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoPlataforma());
  return renderizar(<p>fora</p>, {
    caminho,
    cliente,
    rotasExtras: [
      { path: '/plataforma/organizacoes', element: <PaginaOrganizacoes /> },
      { path: '/plataforma/organizacoes/:id', element: <h1>Detalhe da organização</h1> },
    ],
  });
}

function url(roteador: ReturnType<typeof montar>['roteador']) {
  return new URLSearchParams(roteador.state.location.search);
}

describe('PaginaOrganizacoes', () => {
  it('lista com documento mascarado e status com texto', async () => {
    simular();
    montar();

    const tabela = await screen.findByRole('table', { name: 'Organizações' });
    const linhas = within(tabela).getAllByRole('row');
    expect(within(linhas[1]!).getByText('Empresa X')).toBeVisible();
    expect(within(linhas[1]!).getByText('CNPJ **.***.***/0001-**')).toBeVisible();
    expect(within(linhas[1]!).getByText('Ativa')).toBeVisible();
    expect(within(linhas[2]!).getByText('Bloqueada')).toBeVisible();
  });

  it('a busca vai para a URL e gera uma só requisição com pagina e tamanho (RF19, RNF01)', async () => {
    const buscas = simular();
    const { usuario, roteador } = montar();
    await screen.findByRole('table', { name: 'Organizações' });
    expect(buscas).toHaveLength(1);
    expect(buscas[0]!.get('pagina')).toBe('1');
    expect(buscas[0]!.get('tamanho')).toBe('20');
    expect(buscas[0]!.has('busca')).toBe(false);

    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar organização' }), 'empresa');

    await vi.waitFor(() => {
      expect(url(roteador).get('busca')).toBe('empresa');
    });
    await vi.waitFor(() => {
      expect(buscas).toHaveLength(2);
    });
    expect(buscas[1]!.get('busca')).toBe('empresa');
    expect(buscas[1]!.get('pagina')).toBe('1');
    expect(buscas[1]!.get('tamanho')).toBe('20');
  });

  it('o status vai para a URL e para a query', async () => {
    const buscas = simular();
    const { usuario, roteador } = montar();
    await screen.findByRole('table', { name: 'Organizações' });

    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'BLOQUEADA');

    expect(url(roteador).get('status')).toBe('BLOQUEADA');
    await vi.waitFor(() => {
      expect(buscas.at(-1)!.get('status')).toBe('BLOQUEADA');
    });
  });

  it('pagina no servidor e abre o detalhe ao clicar na linha', async () => {
    const buscas = simular();
    const { usuario, roteador } = montar();
    await screen.findByRole('table', { name: 'Organizações' });

    await usuario.click(screen.getByRole('button', { name: 'Próxima página' }));
    expect(url(roteador).get('pagina')).toBe('2');
    await vi.waitFor(() => {
      expect(buscas.at(-1)!.get('pagina')).toBe('2');
    });

    await usuario.click(await screen.findByText('Empresa X'));
    expect(await screen.findByRole('heading', { name: 'Detalhe da organização' })).toBeVisible();
    expect(roteador.state.location.pathname).toBe(`/plataforma/organizacoes/${ID_ORGANIZACAO}`);
  });

  it('lista vazia e erro', async () => {
    simular(() => HttpResponse.json(pagina([])));
    montar();
    expect(await screen.findByText('Nenhuma organização encontrada')).toBeVisible();
  });

  it('erro mostra o detail', async () => {
    simular(() => problema(403, 'PLATAFORMA_ACESSO_NEGADO', 'Sem acesso à plataforma.'));
    montar();
    expect(await screen.findByText('Sem acesso à plataforma.')).toBeVisible();
  });
});
