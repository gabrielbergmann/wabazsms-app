import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { Membro, PedidoResumo } from '@/compartilhado/api/gerado/modelos';
import { ID_PEDIDO, resumoDeTeste } from '@/testes/pedidos';
import {
  criarClienteTeste,
  organizacaoDeTeste,
  renderizar,
  sessaoDeTeste,
} from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaPedidos } from './pagina-pedidos';

const ID_JOAO = '0193a1b2-0000-7000-8000-0000000000bb';

function membro(alteracoes: Partial<Membro>): Membro {
  return {
    id: 'm-1',
    usuarioId: ID_JOAO,
    nome: 'João Lima',
    email: 'joao@empresa.com.br',
    perfil: 'OPERADOR',
    status: 'ATIVO',
    ultimoAcessoEm: null,
    criadoEm: '2026-11-01T12:00:00.000Z',
    voce: false,
    ...alteracoes,
  };
}

function simular({
  itens = [
    resumoDeTeste({ codigoRecebido: '482915', status: 'CODIGO_RECEBIDO' }),
  ] as PedidoResumo[],
  membros = (() =>
    HttpResponse.json({
      itens: [membro({})],
      pagina: 1,
      tamanho: 100,
      total: 1,
    })) as () => Response,
} = {}) {
  const chamadas = { buscas: [] as URLSearchParams[], membros: [] as URLSearchParams[] };
  servidor.use(
    http.get(`${URL_API}/v1/pedidos`, ({ request }) => {
      chamadas.buscas.push(new URL(request.url).searchParams);
      return HttpResponse.json({ itens, pagina: 1, tamanho: 20, total: itens.length });
    }),
    http.get(`${URL_API}/v1/membros`, ({ request }) => {
      chamadas.membros.push(new URL(request.url).searchParams);
      return membros();
    }),
  );
  return chamadas;
}

function montar(caminho = '/pedidos', sessao = sessaoDeTeste()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<p>fora</p>, {
    caminho,
    cliente,
    rotasExtras: [
      { path: '/pedidos', element: <PaginaPedidos /> },
      { path: '/pedidos/:idPedido', element: <h1>Detalhe aberto</h1> },
    ],
  });
}

const SESSAO_OPERADOR = sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste('OPERADOR') });

function parametrosDaUrl(roteador: ReturnType<typeof montar>['roteador']) {
  return new URLSearchParams(roteador.state.location.search);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PaginaPedidos', () => {
  it('lista com as colunas do RF24 e a linha abre o detalhe', async () => {
    const chamadas = simular();
    const { usuario, roteador } = montar();

    const tabela = await screen.findByRole('table', { name: 'Pedidos da organização' });
    const titulos = within(tabela)
      .getAllByRole('columnheader')
      .map((celula) => celula.textContent);
    expect(titulos).toEqual([
      'Criado em',
      'Número',
      'Nível',
      'Status',
      'Código',
      'Valor',
      'Criado por',
      'Ações',
    ]);
    expect(await within(tabela).findByText('+55 11 98842-7310')).toBeVisible();
    expect(within(tabela).getByText('482915')).toBeVisible();
    expect(chamadas.buscas[0]?.get('tamanho')).toBe('20');
    expect(chamadas.buscas[0]?.get('pagina')).toBe('1');

    await usuario.click(within(tabela).getByText('+55 11 98842-7310'));
    expect(await screen.findByRole('heading', { name: 'Detalhe aberto' })).toBeVisible();
    expect(roteador.state.location.pathname).toBe(`/pedidos/${ID_PEDIDO}`);
  });

  it('o menu da linha não abre o detalhe e copia o número', async () => {
    simular();
    const { usuario, roteador } = montar();
    const copiar = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

    await usuario.click(await screen.findByRole('button', { name: /^Ações do pedido Silver/ }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Copiar número' }));
    expect(copiar).toHaveBeenCalledWith('+5511988427310');
    expect(roteador.state.location.pathname).toBe('/pedidos');
  });

  it('o menu copia o código e abre o detalhe', async () => {
    simular();
    const { usuario, roteador } = montar();
    const copiar = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

    await usuario.click(await screen.findByRole('button', { name: /^Ações do pedido Silver/ }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Copiar código' }));
    expect(copiar).toHaveBeenCalledWith('482915');
    await usuario.click(screen.getByRole('button', { name: /^Ações do pedido Silver/ }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Ver detalhes' }));
    await vi.waitFor(() => {
      expect(roteador.state.location.pathname).toBe(`/pedidos/${ID_PEDIDO}`);
    });
  });

  it('sem número nem código, a linha mostra "—" e o menu só tem "Ver detalhes"', async () => {
    simular({ itens: [resumoDeTeste({ status: 'CRIADO', numeroTelefone: null })] });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: /^Ações do pedido Silver/ }));
    const menu = await screen.findByRole('menu');
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Ver detalhes']);
  });

  it('trocar o nível e as datas vai para a URL', async () => {
    simular();
    const { usuario, roteador } = montar();

    await usuario.selectOptions(await screen.findByRole('combobox', { name: 'Nível' }), 'BRONZE');
    await vi.waitFor(() => {
      expect(parametrosDaUrl(roteador).get('nivel')).toBe('BRONZE');
    });
    await usuario.type(screen.getByLabelText('De'), '2026-11-01');
    await vi.waitFor(() => {
      expect(parametrosDaUrl(roteador).get('de')).toBe('2026-11-01');
    });
    await usuario.type(screen.getByLabelText('Até'), '2026-11-30');
    await vi.waitFor(() => {
      expect(parametrosDaUrl(roteador).get('ate')).toBe('2026-11-30');
    });
  });

  it('paginação muda a página na URL', async () => {
    const itens = Array.from({ length: 20 }, (_, indice) =>
      resumoDeTeste({ id: `0193a3f2-2222-7000-8000-0000000000${String(indice).padStart(2, '0')}` }),
    );
    servidor.use(
      http.get(`${URL_API}/v1/pedidos`, () =>
        HttpResponse.json({ itens, pagina: 1, tamanho: 20, total: 45 }),
      ),
    );
    const { usuario, roteador } = montar();

    await usuario.click(await screen.findByRole('button', { name: /Próxima/ }));
    await vi.waitFor(() => {
      expect(parametrosDaUrl(roteador).get('pagina')).toBe('2');
    });
  });

  it('erro da API mostra o aviso com rastreio', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/pedidos`, () =>
        HttpResponse.json(
          { detail: 'Falhou a lista.', codigo: 'ERRO_INTERNO', rastreio: 'r-lista' },
          { status: 500 },
        ),
      ),
      http.get(`${URL_API}/v1/membros`, () =>
        HttpResponse.json({ itens: [], pagina: 1, tamanho: 100, total: 0 }),
      ),
    );
    montar();
    expect(await screen.findByText('Falhou a lista.')).toBeVisible();
    expect(screen.getByText('r-lista')).toBeVisible();
  });

  it('status múltiplo vai para a URL e para a chamada no formato da API (RF25)', async () => {
    const chamadas = simular();
    const { usuario, roteador } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Status: Todos' }));
    await usuario.click(await screen.findByRole('checkbox', { name: 'Aguardando código' }));
    await usuario.click(screen.getByRole('checkbox', { name: 'Expirado' }));

    await vi.waitFor(() => {
      expect(parametrosDaUrl(roteador).get('status')).toBe('AGUARDANDO_CODIGO,EXPIRADO');
    });
    await vi.waitFor(() => {
      expect(chamadas.buscas.at(-1)?.get('status')).toBe('AGUARDANDO_CODIGO,EXPIRADO');
    });
  });

  it('nível e período vão para a chamada', async () => {
    const chamadas = simular();
    montar('/pedidos?nivel=GOLD&de=2026-11-01&ate=2026-11-30');

    await screen.findByRole('table');
    expect(chamadas.buscas[0]?.get('nivel')).toBe('GOLD');
    expect(chamadas.buscas[0]?.get('de')).toBe('2026-11-01');
    expect(chamadas.buscas[0]?.get('ate')).toBe('2026-11-30');
    expect(screen.getByRole('combobox', { name: 'Nível' })).toHaveValue('GOLD');
  });

  it('período acima de 366 dias marca o erro no campo e não chama a API (RF25)', async () => {
    const chamadas = simular();
    montar('/pedidos?de=2025-01-01&ate=2026-02-04');

    const ate = await screen.findByLabelText('Até');
    expect(ate).toHaveAttribute('aria-invalid', 'true');
    expect(ate).toHaveAccessibleDescription('Escolha um período de até 366 dias.');
    expect(screen.getByText('Período inválido')).toBeVisible();
    expect(chamadas.buscas).toHaveLength(0);
  });

  it('data inicial depois da final também é erro do campo (RF25)', async () => {
    const chamadas = simular();
    montar('/pedidos?de=2026-12-03&ate=2026-12-01');
    expect(await screen.findByLabelText('Até')).toHaveAccessibleDescription(
      'A data inicial deve ser igual ou anterior à final.',
    );
    expect(chamadas.buscas).toHaveLength(0);
  });

  it('Admin escolhe quem criou na lista de membros (RF26)', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Criado por: Todos' }));
    await usuario.click(await screen.findByRole('radio', { name: 'João Lima' }));
    await vi.waitFor(() => {
      expect(chamadas.buscas.at(-1)?.get('usuarioId')).toBe(ID_JOAO);
    });
    expect(chamadas.membros[0]?.get('tamanho')).toBe('100');
  });

  it('Operador tem só "Todos" e "Criados por mim", que envia o próprio id (RF26)', async () => {
    const chamadas = simular();
    const { usuario } = montar('/pedidos', SESSAO_OPERADOR);

    const grupo = await screen.findByRole('group', { name: 'Criado por' });
    await usuario.click(within(grupo).getByRole('button', { name: 'Criados por mim' }));
    await vi.waitFor(() => {
      expect(chamadas.buscas.at(-1)?.get('usuarioId')).toBe(SESSAO_OPERADOR.usuario.id);
    });
    expect(within(grupo).getByRole('button', { name: 'Criados por mim' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(chamadas.membros).toHaveLength(0);
  });

  it('403 em membros cai no modo simples (RF26)', async () => {
    simular({
      membros: () =>
        HttpResponse.json(
          { detail: 'Sem 2FA.', codigo: 'ACESSO_SEGUNDO_FATOR_OBRIGATORIO', rastreio: 'r' },
          { status: 403 },
        ),
    });
    montar();

    const grupo = await screen.findByRole('group', { name: 'Criado por' });
    expect(within(grupo).getByRole('button', { name: 'Todos' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Criado por: Todos' })).not.toBeInTheDocument();
  });

  it('vazio com filtros oferece "Limpar filtros", que volta a URL sem filtros (RF27)', async () => {
    simular({ itens: [] });
    const { usuario, roteador } = montar('/pedidos?status=EXPIRADO&nivel=GOLD&pagina=2');

    expect(await screen.findByText('Nenhum pedido encontrado')).toBeVisible();
    await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    await vi.waitFor(() => {
      expect(roteador.state.location.search).toBe('');
    });
  });

  it('Financeiro não vê "Comprar número"', async () => {
    simular({ itens: [] });
    montar('/pedidos', sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste('FINANCEIRO') }));
    expect(await screen.findByText('Nenhum pedido ainda')).toBeVisible();
    expect(screen.queryByRole('link', { name: /Comprar número/ })).not.toBeInTheDocument();
  });
});
