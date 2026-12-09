import { fireEvent, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import {
  ID_ORGANIZACAO,
  ID_PEDIDO_PLATAFORMA,
  pagina,
  pedidoResumoDeTeste,
  problema,
  sessaoPlataforma,
} from '@/testes/plataforma';
import { criarClienteTeste, renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaPedidos } from './pagina-pedidos';

function simular(responder?: () => Response) {
  const buscas: URLSearchParams[] = [];
  servidor.use(
    http.get(`${URL_API}/v1/plataforma/pedidos`, ({ request }) => {
      buscas.push(new URL(request.url).searchParams);
      return (
        responder?.() ??
        HttpResponse.json(
          pagina([
            pedidoResumoDeTeste(),
            pedidoResumoDeTeste({
              id: '0193a3f2-6666-7000-8000-000000000002',
              status: 'AGUARDANDO_CODIGO',
              provedorFinal: null,
              finalizadoEm: null,
            }),
          ]),
        )
      );
    }),
  );
  return buscas;
}

function montar(caminho = '/plataforma/pedidos') {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoPlataforma());
  return renderizar(<p>fora</p>, {
    caminho,
    cliente,
    rotasExtras: [
      { path: '/plataforma/pedidos', element: <PaginaPedidos /> },
      { path: '/plataforma/pedidos/:id', element: <h1>Detalhe do pedido</h1> },
    ],
  });
}

function url(roteador: ReturnType<typeof montar>['roteador']) {
  return new URLSearchParams(roteador.state.location.search);
}

describe('PaginaPedidos', () => {
  it('mostra organização, nível, status e os valores (RF26, RF35)', async () => {
    simular();
    montar();

    const tabela = await screen.findByRole('table', { name: 'Pedidos da plataforma' });
    const linhas = within(tabela).getAllByRole('row');
    const primeira = linhas[1]!;
    expect(within(primeira).getByText('Empresa X')).toBeVisible();
    expect(within(primeira).getByText('Silver')).toBeVisible();
    expect(within(primeira).getAllByText('R$ 15,00')).toHaveLength(2);
    expect(within(primeira).getByText('R$ 5,00')).toBeVisible();
    expect(within(primeira).getByText('R$ 6,00')).toBeVisible();
    expect(within(primeira).getByText('R$ 4,00')).toBeVisible();
    expect(within(primeira).getByText('SMS24h')).toBeVisible();
    expect(within(linhas[2]!).getByText('Em andamento')).toBeVisible();
  });

  it('a organização do atalho, status, nível e período vão para a URL e a query (RF26)', async () => {
    const buscas = simular();
    const { usuario, roteador } = montar(`/plataforma/pedidos?organizacaoId=${ID_ORGANIZACAO}`);
    await screen.findByRole('table', { name: 'Pedidos da plataforma' });
    expect(buscas[0]!.get('organizacaoId')).toBe(ID_ORGANIZACAO);
    expect(screen.getByRole('textbox', { name: 'Organização (id)' })).toHaveValue(ID_ORGANIZACAO);

    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'CONCLUIDO');
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Nível' }), 'GOLD');
    fireEvent.change(screen.getByLabelText('De'), { target: { value: '2026-12-01' } });
    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-12-07' } });

    expect(Object.fromEntries(url(roteador))).toEqual({
      organizacaoId: ID_ORGANIZACAO,
      status: 'CONCLUIDO',
      nivel: 'GOLD',
      de: '2026-12-01',
      ate: '2026-12-07',
    });
    await vi.waitFor(() => {
      expect(Object.fromEntries(buscas.at(-1)!)).toEqual({
        pagina: '1',
        tamanho: '20',
        organizacaoId: ID_ORGANIZACAO,
        status: 'CONCLUIDO',
        nivel: 'GOLD',
        de: '2026-12-01',
        ate: '2026-12-07',
      });
    });
  });

  it('digitar a organização vai para a URL depois de parar', async () => {
    simular();
    const { usuario, roteador } = montar();
    await screen.findByRole('table', { name: 'Pedidos da plataforma' });

    await usuario.type(screen.getByRole('textbox', { name: 'Organização (id)' }), ID_ORGANIZACAO);

    await vi.waitFor(() => {
      expect(url(roteador).get('organizacaoId')).toBe(ID_ORGANIZACAO);
    });
  });

  it('período invertido mostra o erro e não chama a API', async () => {
    const buscas = simular();
    montar('/plataforma/pedidos?de=2026-12-07&ate=2026-12-01');

    expect(await screen.findByText('Período inválido')).toBeVisible();
    expect(buscas).toHaveLength(0);
  });

  it('abre o detalhe ao clicar', async () => {
    simular();
    const { usuario, roteador } = montar();

    const tabela = await screen.findByRole('table', { name: 'Pedidos da plataforma' });
    await usuario.click(within(tabela).getAllByText('Empresa X')[0]!);

    expect(await screen.findByRole('heading', { name: 'Detalhe do pedido' })).toBeVisible();
    expect(roteador.state.location.pathname).toBe(`/plataforma/pedidos/${ID_PEDIDO_PLATAFORMA}`);
  });

  it('vazio', async () => {
    simular(() => HttpResponse.json(pagina([])));
    montar();
    expect(await screen.findByText('Nenhum pedido encontrado')).toBeVisible();
  });

  it('erro mostra o detail', async () => {
    simular(() => problema(400, 'REQUISICAO_INVALIDA', 'Id da organização inválido.'));
    montar('/plataforma/pedidos?organizacaoId=abc');
    expect(await screen.findByText('Id da organização inválido.')).toBeVisible();
  });
});
