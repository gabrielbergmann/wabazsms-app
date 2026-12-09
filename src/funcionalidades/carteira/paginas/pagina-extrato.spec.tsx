import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { PaginaLancamentos } from '@/compartilhado/api/gerado/modelos';
import { MENSAGEM_ERRO_INESPERADO } from '@/compartilhado/api/mensagens-padrao';
import * as toast from '@/compartilhado/ui/toast';
import * as arquivo from '@/compartilhado/utilitarios/arquivo';
import { ID_RECARGA, lancamentoDeTeste, paginaLancamentos } from '@/testes/carteira';
import { ID_PEDIDO } from '@/testes/pedidos';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaExtrato } from './pagina-extrato';

const CAPTURA = lancamentoDeTeste({
  id: '0193a3f2-4444-7000-8000-000000000002',
  tipo: 'CAPTURA',
  valorCentavos: 1_300,
  efeitoDisponivelCentavos: 0,
  efeitoReservadoCentavos: -1_300,
  saldoDisponivelAposCentavos: 13_450,
  referencia: { tipo: 'PEDIDO', id: ID_PEDIDO },
  descricao: 'Compra de número Silver',
});
const AJUSTE = lancamentoDeTeste({
  id: '0193a3f2-4444-7000-8000-000000000003',
  tipo: 'AJUSTE',
  referencia: { tipo: 'AJUSTE', id: '0193a3f2-5555-7000-8000-000000000001' },
  descricao: 'Ajuste da plataforma',
});

function simular({
  pagina = paginaLancamentos([lancamentoDeTeste(), CAPTURA, AJUSTE]),
  csv,
}: { pagina?: PaginaLancamentos; csv?: () => Response | Promise<Response> } = {}) {
  const chamadas = { buscas: [] as URLSearchParams[], exportacoes: [] as URLSearchParams[] };
  servidor.use(
    http.get(`${URL_API}/v1/carteira/lancamentos`, ({ request }) => {
      chamadas.buscas.push(new URL(request.url).searchParams);
      return HttpResponse.json(pagina);
    }),
    http.get(`${URL_API}/v1/carteira/lancamentos.csv`, async ({ request }) => {
      chamadas.exportacoes.push(new URL(request.url).searchParams);
      if (csv !== undefined) return await csv();
      return new HttpResponse('\uFEFFdata;tipo\n', {
        headers: { 'Content-Type': 'text/csv; charset=utf-8' },
      });
    }),
  );
  return chamadas;
}

function montar(caminho = '/carteira/extrato') {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoDeTeste());
  return renderizar(<p>fora</p>, {
    caminho,
    cliente,
    rotasExtras: [{ path: '/carteira/extrato', element: <PaginaExtrato /> }],
  });
}

function parametrosDaUrl(roteador: ReturnType<typeof montar>['roteador']) {
  return new URLSearchParams(roteador.state.location.search);
}

function celula(linha: HTMLElement, coluna: number) {
  return within(linha).getAllByRole('cell')[coluna]!;
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('PaginaExtrato', () => {
  it('mostra as colunas e o efeito com sinal escrito (RF22)', async () => {
    const chamadas = simular();
    montar();

    const tabela = await screen.findByRole('table', { name: 'Movimentações da carteira' });
    const cabecalhos = within(tabela)
      .getAllByRole('columnheader')
      .map((titulo) => titulo.textContent);
    expect(cabecalhos).toEqual(['Data', 'Descrição', 'Tipo', 'Valor', 'Reservado', 'Saldo após']);

    const [, credito, captura] = await within(tabela).findAllByRole('row');
    expect(celula(credito!, 2)).toHaveTextContent('Recarga');
    expect(celula(credito!, 3)).toHaveTextContent(/^\+ R\$\s50,00$/);
    expect(celula(credito!, 4)).toHaveTextContent('—');
    expect(celula(credito!, 5)).toHaveTextContent(/R\$\s184,50/);
    expect(celula(captura!, 2)).toHaveTextContent('Cobrança');
    expect(celula(captura!, 3)).toHaveTextContent(/^R\$\s0,00$/);
    expect(celula(captura!, 4)).toHaveTextContent(/^− R\$\s13,00$/);
    expect(chamadas.buscas[0]?.get('tamanho')).toBe('20');
    expect(chamadas.buscas[0]?.get('pagina')).toBe('1');
  });

  it('descrição liga ao pedido ou à recarga de origem; outro tipo é texto (RF24)', async () => {
    simular();
    montar();

    expect(await screen.findByRole('link', { name: 'Recarga via Pix' })).toHaveAttribute(
      'href',
      `/carteira/recargas/${ID_RECARGA}`,
    );
    expect(screen.getByRole('link', { name: 'Compra de número Silver' })).toHaveAttribute(
      'href',
      `/pedidos/${ID_PEDIDO}`,
    );
    expect(screen.getByText('Ajuste da plataforma').closest('a')).toBeNull();
  });

  it('tipos "Recarga" e "Ajuste" vão para a URL e para a chamada (RF23)', async () => {
    const chamadas = simular();
    const { usuario, roteador } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Tipo: Todos' }));
    await usuario.click(await screen.findByRole('checkbox', { name: 'Ajuste' }));
    await usuario.click(screen.getByRole('checkbox', { name: 'Recarga' }));

    await vi.waitFor(() => {
      expect(parametrosDaUrl(roteador).get('tipo')).toBe('CREDITO,AJUSTE');
    });
    await vi.waitFor(() => {
      expect(chamadas.buscas.at(-1)?.get('tipo')).toBe('CREDITO,AJUSTE');
    });
  });

  it('datas vão para a URL e para a chamada (RF23)', async () => {
    const chamadas = simular();
    const { usuario, roteador } = montar();

    await usuario.type(await screen.findByLabelText('De'), '2026-11-01');
    await usuario.type(screen.getByLabelText('Até'), '2026-11-30');
    await vi.waitFor(() => {
      expect(parametrosDaUrl(roteador).get('ate')).toBe('2026-11-30');
    });
    await vi.waitFor(() => {
      expect(chamadas.buscas.at(-1)?.get('de')).toBe('2026-11-01');
    });
    expect(chamadas.buscas.at(-1)?.get('ate')).toBe('2026-11-30');
  });

  it('de depois de até marca o erro no campo e não chama a API (RF23)', async () => {
    const chamadas = simular();
    montar('/carteira/extrato?de=2026-12-03&ate=2026-12-01');

    const ate = await screen.findByLabelText('Até');
    expect(ate).toHaveAttribute('aria-invalid', 'true');
    expect(ate).toHaveAccessibleDescription('A data inicial deve ser igual ou anterior à final.');
    expect(screen.getByText('Período inválido')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Exportar CSV' })).toBeDisabled();
    expect(chamadas.buscas).toHaveLength(0);
  });

  it('exporta o CSV com os filtros, salva extrato-2026-12-03.csv e avisa (RF25)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-03T15:00:00.000Z'));
    const baixar = vi.spyOn(arquivo, 'baixarArquivo').mockImplementation(() => undefined);
    const exibir = vi.spyOn(toast, 'exibirToast');
    const chamadas = simular();
    const { usuario, cliente } = montar(
      '/carteira/extrato?tipo=CREDITO&de=2026-11-01&ate=2026-11-30',
    );

    await usuario.click(await screen.findByRole('button', { name: 'Exportar CSV' }));

    await vi.waitFor(() => {
      expect(baixar).toHaveBeenCalledTimes(1);
    });
    const [blob, nome] = baixar.mock.calls[0]!;
    expect(blob).toBeInstanceOf(Blob);
    expect(nome).toBe('extrato-2026-12-03.csv');
    expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: 'Exportação gerada' });
    const exportacao = chamadas.exportacoes[0]!;
    expect(exportacao.get('tipo')).toBe('CREDITO');
    expect(exportacao.get('de')).toBe('2026-11-01');
    expect(exportacao.get('ate')).toBe('2026-11-30');
    expect(exportacao.has('pagina')).toBe(false);
    // O arquivo não fica no cache de consultas (RNF03).
    expect(cliente.getQueryCache().findAll({ queryKey: ['/v1/carteira/lancamentos.csv'] })).toEqual(
      [],
    );
  });

  it('cria o link de download com o nome do dia em São Paulo (RF25)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // 01:00 UTC do dia 4 ainda é dia 3 em São Paulo.
    vi.setSystemTime(new Date('2026-12-04T01:00:00.000Z'));
    const criarUrl = vi.fn(() => 'blob:extrato');
    Object.assign(URL, { createObjectURL: criarUrl, revokeObjectURL: vi.fn() });
    const clicar = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.download).toBe('extrato-2026-12-03.csv');
      expect(this.href).toBe('blob:extrato');
    });
    simular();
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Exportar CSV' }));

    await vi.waitFor(() => {
      expect(clicar).toHaveBeenCalledTimes(1);
    });
    expect(criarUrl).toHaveBeenCalledTimes(1);
  });

  it('desabilita o botão com "Gerando…" durante a exportação (RF25)', async () => {
    let liberar: () => void = () => undefined;
    const pronto = new Promise<void>((resolver) => {
      liberar = resolver;
    });
    vi.spyOn(arquivo, 'baixarArquivo').mockImplementation(() => undefined);
    simular({
      csv: async () => {
        await pronto;
        return new HttpResponse('data;tipo\n', { headers: { 'Content-Type': 'text/csv' } });
      },
    });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Exportar CSV' }));
    const gerando = await screen.findByRole('button', { name: 'Gerando…' });
    expect(gerando).toBeDisabled();
    liberar();
    expect(await screen.findByRole('button', { name: 'Exportar CSV' })).toBeEnabled();
  });

  it('extrato grande demais mostra o detail e a dica do período (RF26)', async () => {
    simular({
      csv: () =>
        HttpResponse.json(
          {
            detail: 'O extrato passa de 50.000 linhas.',
            codigo: 'CARTEIRA_EXPORTACAO_GRANDE_DEMAIS',
            rastreio: 'r-csv',
          },
          { status: 422, headers: { 'Content-Type': 'application/problem+json' } },
        ),
    });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Exportar CSV' }));

    expect(await screen.findByText('O extrato passa de 50.000 linhas.')).toBeVisible();
    expect(screen.getByText('Diminua o período e tente de novo.')).toBeVisible();
    expect(screen.getByText('r-csv')).toBeVisible();
  });

  it('outro erro da exportação mostra o aviso da API', async () => {
    simular({
      csv: () =>
        HttpResponse.json(
          { detail: 'Falhou a exportação.', codigo: 'ERRO_INTERNO', rastreio: 'r-csv' },
          { status: 500, headers: { 'Content-Type': 'application/problem+json' } },
        ),
    });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Exportar CSV' }));
    expect(await screen.findByText('Falhou a exportação.')).toBeVisible();
    expect(screen.queryByText('Diminua o período e tente de novo.')).not.toBeInTheDocument();
  });

  it('resposta da exportação que não é arquivo vira erro inesperado', async () => {
    const baixar = vi.spyOn(arquivo, 'baixarArquivo').mockImplementation(() => undefined);
    simular({ csv: () => HttpResponse.json({ itens: [] }) });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Exportar CSV' }));

    expect(await screen.findByText(MENSAGEM_ERRO_INESPERADO)).toBeVisible();
    expect(baixar).not.toHaveBeenCalled();
  });

  it('sem lançamentos mostra "Nenhuma movimentação ainda" (RF27)', async () => {
    simular({ pagina: paginaLancamentos([]) });
    montar();
    expect(await screen.findByText('Nenhuma movimentação ainda')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Limpar filtros' })).not.toBeInTheDocument();
  });

  it('filtro sem resultado mostra "Nenhuma movimentação encontrada" e limpa (RF27)', async () => {
    simular({ pagina: paginaLancamentos([]) });
    const { usuario, roteador } = montar('/carteira/extrato?tipo=AJUSTE&de=2026-11-01');

    expect(await screen.findByText('Nenhuma movimentação encontrada')).toBeVisible();
    await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    await vi.waitFor(() => {
      expect(roteador.state.location.search).toBe('');
    });
  });

  it('paginação muda a página na URL', async () => {
    simular({ pagina: paginaLancamentos([lancamentoDeTeste()], 45) });
    const { usuario, roteador } = montar();

    await usuario.click(await screen.findByRole('button', { name: /Próxima/ }));
    await vi.waitFor(() => {
      expect(parametrosDaUrl(roteador).get('pagina')).toBe('2');
    });
  });

  it('erro da lista mostra o aviso', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/carteira/lancamentos`, () =>
        HttpResponse.json(
          { detail: 'Falhou o extrato.', codigo: 'ERRO_INTERNO', rastreio: 'r-lista' },
          { status: 500 },
        ),
      ),
    );
    montar();
    expect(await screen.findByText('Falhou o extrato.')).toBeVisible();
  });
});
