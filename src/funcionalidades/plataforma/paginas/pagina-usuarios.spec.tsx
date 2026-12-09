import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import {
  ID_USUARIO,
  pagina,
  problema,
  sessaoPlataforma,
  usuarioResumoDeTeste,
} from '@/testes/plataforma';
import { criarClienteTeste, renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaUsuarios } from './pagina-usuarios';

function simular(responder?: () => Response) {
  const buscas: URLSearchParams[] = [];
  servidor.use(
    http.get(`${URL_API}/v1/plataforma/usuarios`, ({ request }) => {
      buscas.push(new URL(request.url).searchParams);
      return (
        responder?.() ??
        HttpResponse.json(
          pagina([
            usuarioResumoDeTeste(),
            usuarioResumoDeTeste({
              id: '0193a3f2-2222-7000-8000-000000000002',
              nome: 'Carla Suporte',
              perfilPlataforma: 'SUPORTE',
              doisFatoresAtivo: true,
              status: 'BLOQUEADO',
              ultimoLoginEm: null,
            }),
          ]),
        )
      );
    }),
  );
  return buscas;
}

function montar(caminho = '/plataforma/usuarios') {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoPlataforma());
  return renderizar(<p>fora</p>, {
    caminho,
    cliente,
    rotasExtras: [
      { path: '/plataforma/usuarios', element: <PaginaUsuarios /> },
      { path: '/plataforma/usuarios/:id', element: <h1>Detalhe do usuário</h1> },
    ],
  });
}

function url(roteador: ReturnType<typeof montar>['roteador']) {
  return new URLSearchParams(roteador.state.location.search);
}

describe('PaginaUsuarios', () => {
  it('lista perfil, 2FA, status e último acesso', async () => {
    simular();
    montar();

    const tabela = await screen.findByRole('table', { name: 'Usuários' });
    const linhas = within(tabela).getAllByRole('row');
    expect(within(linhas[1]!).getByText('Bruno Lima')).toBeVisible();
    expect(within(linhas[1]!).getByText('Ativo')).toBeVisible();
    expect(within(linhas[1]!).getByText('Inativa')).toBeVisible();
    expect(within(linhas[2]!).getByText('Suporte')).toBeVisible();
    expect(within(linhas[2]!).getByText('Bloqueado')).toBeVisible();
    expect(within(linhas[2]!).getByText('Ativa')).toBeVisible();
  });

  it('"Perfil de plataforma: Suporte" envia perfilPlataforma=SUPORTE (RF23)', async () => {
    const buscas = simular();
    const { usuario, roteador } = montar();
    await screen.findByRole('table', { name: 'Usuários' });

    await usuario.selectOptions(
      screen.getByRole('combobox', { name: 'Perfil de plataforma' }),
      'Suporte',
    );

    expect(url(roteador).get('perfilPlataforma')).toBe('SUPORTE');
    await vi.waitFor(() => {
      expect(buscas.at(-1)!.get('perfilPlataforma')).toBe('SUPORTE');
    });
  });

  it('busca e status vão para a URL e para a query (RF23)', async () => {
    const buscas = simular();
    const { usuario, roteador } = montar();
    await screen.findByRole('table', { name: 'Usuários' });

    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'BLOQUEADO');
    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar usuário' }), 'bruno');

    await vi.waitFor(() => {
      expect(url(roteador).get('busca')).toBe('bruno');
    });
    expect(url(roteador).get('status')).toBe('BLOQUEADO');
    await vi.waitFor(() => {
      expect(buscas.at(-1)!.get('busca')).toBe('bruno');
    });
    expect(buscas.at(-1)!.get('status')).toBe('BLOQUEADO');
  });

  it('abre o detalhe ao clicar na linha', async () => {
    simular();
    const { usuario, roteador } = montar();

    await usuario.click(await screen.findByText('Bruno Lima'));

    expect(await screen.findByRole('heading', { name: 'Detalhe do usuário' })).toBeVisible();
    expect(roteador.state.location.pathname).toBe(`/plataforma/usuarios/${ID_USUARIO}`);
  });

  it('vazio e erro', async () => {
    simular(() => HttpResponse.json(pagina([])));
    montar();
    expect(await screen.findByText('Nenhum usuário encontrado')).toBeVisible();
  });

  it('erro mostra o detail', async () => {
    simular(() => problema(403, 'PLATAFORMA_ACESSO_NEGADO', 'Sem acesso à plataforma.'));
    montar();
    expect(await screen.findByText('Sem acesso à plataforma.')).toBeVisible();
  });
});
