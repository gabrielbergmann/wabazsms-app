import { fireEvent, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { PainelPlataforma } from '@/compartilhado/api/gerado/modelos';
import { cotacaoDeTeste, painelDeTeste, problema, sessaoPlataforma } from '@/testes/plataforma';
import { criarClienteTeste, renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaPainel } from './pagina-painel';

function simular(responder: () => Response = () => HttpResponse.json(painelDeTeste())) {
  const buscas: URLSearchParams[] = [];
  servidor.use(
    http.get(`${URL_API}/v1/plataforma/painel`, ({ request }) => {
      buscas.push(new URL(request.url).searchParams);
      return responder();
    }),
  );
  return buscas;
}

function montar(caminho = '/plataforma') {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoPlataforma());
  return renderizar(<p>fora</p>, {
    caminho,
    cliente,
    rotasExtras: [{ path: '/plataforma', element: <PaginaPainel /> }],
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe('PaginaPainel', () => {
  it('busca os últimos 30 dias em São Paulo e formata margem e receita (RF06, RF35)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-08T15:00:00.000Z'));
    const buscas = simular();
    montar();

    expect(await screen.findByText('50,88% da receita de pedidos')).toBeVisible();
    expect(screen.getAllByText('R$ 12.881,00').length).toBeGreaterThan(0);
    expect(buscas).toHaveLength(1);
    expect(buscas[0]!.get('de')).toBe('2026-11-09T03:00:00.000Z');
    expect(buscas[0]!.get('ate')).toBe('2026-12-09T03:00:00.000Z');
    expect(screen.getByLabelText('De')).toHaveValue('2026-11-09');
    expect(screen.getByLabelText('Até')).toHaveValue('2026-12-08');
  });

  it('mostra a composição da receita, pedidos, recargas e provedores (RF06, RF07)', async () => {
    simular();
    montar('/plataforma?de=2026-12-01&ate=2026-12-07');

    const tabela = await screen.findByRole('table', { name: 'Provedores no período' });
    const linhas = within(tabela).getAllByRole('row');
    expect(within(linhas[1]!).getByText('SMS24h')).toBeVisible();
    expect(within(linhas[1]!).getByText('88,00%')).toBeVisible();
    expect(within(linhas[1]!).getByText('1 min 12 s')).toBeVisible();
    expect(within(linhas[1]!).getByText('Ativo')).toBeVisible();
    expect(within(linhas[1]!).getByText(/lido em 08\/12\/2026/)).toBeVisible();
    expect(within(linhas[2]!).getByText(/Fora do roteamento até/)).toBeVisible();
    expect(within(linhas[2]!).getByText('Sem leitura')).toBeVisible();
    expect(screen.getByText('− R$ 39,00')).toBeVisible();
    expect(screen.getByText('1.100')).toBeVisible();
    expect(screen.getByText('42 recargas')).toBeVisible();
  });

  it('avisa a cotação desatualizada com link para os preços (RF08)', async () => {
    simular(() =>
      HttpResponse.json(painelDeTeste({ cotacaoDolar: cotacaoDeTeste({ desatualizada: true }) })),
    );
    montar();

    expect(await screen.findByText('A cotação do dólar está desatualizada.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Atualizar a cotação' })).toHaveAttribute(
      'href',
      '/plataforma/precos',
    );
  });

  it('mostra o detail de PLATAFORMA_PERIODO_INVALIDO junto do filtro (RF09)', async () => {
    simular(() => problema(400, 'PLATAFORMA_PERIODO_INVALIDO', 'O período passa de 366 dias.'));
    montar();

    expect(await screen.findByText('O período passa de 366 dias.')).toBeVisible();
    expect(screen.getByLabelText('Até')).toHaveAttribute('aria-invalid', 'true');
  });

  it('período invertido mostra o erro no campo e não chama a API', async () => {
    const buscas = simular();
    montar('/plataforma?de=2026-12-07&ate=2026-12-01');

    expect(
      await screen.findByText('A data inicial deve ser igual ou anterior à final.'),
    ).toBeVisible();
    expect(screen.getByText('Período inválido')).toBeVisible();
    expect(buscas).toHaveLength(0);
  });

  it('mudar o período vai para a URL', async () => {
    const buscas = simular();
    const { roteador } = montar('/plataforma?de=2026-12-01&ate=2026-12-07');
    await screen.findByText('50,88% da receita de pedidos');

    fireEvent.change(screen.getByLabelText('De'), { target: { value: '2026-12-02' } });

    expect(new URLSearchParams(roteador.state.location.search).get('de')).toBe('2026-12-02');
    await vi.waitFor(() => {
      expect(buscas.at(-1)!.get('de')).toBe('2026-12-02T03:00:00.000Z');
    });
  });

  it('erro de acesso aparece com o detail (RF03)', async () => {
    simular(() => problema(403, 'PLATAFORMA_ACESSO_NEGADO', 'Sem acesso à plataforma.'));
    montar();

    expect(await screen.findByText('Sem acesso à plataforma.')).toBeVisible();
  });

  it('painel sem provedores mostra a tabela vazia', async () => {
    const vazio: PainelPlataforma = painelDeTeste({ provedores: [] });
    simular(() => HttpResponse.json(vazio));
    montar();

    expect(await screen.findByText('Nada por aqui.')).toBeVisible();
  });
});
