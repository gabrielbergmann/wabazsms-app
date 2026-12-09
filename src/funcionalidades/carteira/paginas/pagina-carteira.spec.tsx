import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type {
  CarteiraResumo,
  PaginaLancamentos,
  PaginaRecargas,
} from '@/compartilhado/api/gerado/modelos';
import {
  lancamentoDeTeste,
  paginaLancamentos,
  paginaRecargas,
  recargaDeTeste,
  resumoCarteiraDeTeste,
} from '@/testes/carteira';
import {
  criarClienteTeste,
  organizacaoDeTeste,
  renderizar,
  sessaoDeTeste,
} from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { TEXTO_SALDO_SEM_DEVOLUCAO } from '../componentes/passo-termos';
import { PaginaCarteira, TEXTO_ACEITE_PENDENTE } from './pagina-carteira';

const ID_PENDENTE = '0193a3f2-3333-7000-8000-0000000000a1';

function idDe(prefixo: string, indice: number) {
  return `0193a3f2-${prefixo}-7000-8000-00000000000${String(indice)}`;
}

const CINCO_LANCAMENTOS = Array.from({ length: 5 }, (_, indice) =>
  lancamentoDeTeste({ id: idDe('4444', indice), descricao: `Movimento ${String(indice + 1)}` }),
);
const CINCO_RECARGAS = [
  recargaDeTeste({ id: ID_PENDENTE, expiraEm: '2026-12-03T13:30:00.000Z' }),
  recargaDeTeste({ id: idDe('3333', 2), expiraEm: '2026-12-03T12:00:00.000Z' }),
  ...Array.from({ length: 3 }, (_, indice) =>
    recargaDeTeste({
      id: idDe('3333', indice + 3),
      status: 'CONFIRMADA',
      confirmadaEm: '2026-12-02T15:00:00.000Z',
    }),
  ),
];

function simular({
  carteira = resumoCarteiraDeTeste(),
  lancamentos = paginaLancamentos(CINCO_LANCAMENTOS),
  recargas = paginaRecargas(CINCO_RECARGAS),
}: {
  carteira?: CarteiraResumo;
  lancamentos?: PaginaLancamentos;
  recargas?: PaginaRecargas;
} = {}) {
  const chamadas = { requisicoes: [] as URL[] };
  servidor.use(
    http.get(`${URL_API}/v1/carteira`, ({ request }) => {
      chamadas.requisicoes.push(new URL(request.url));
      return HttpResponse.json(carteira);
    }),
    http.get(`${URL_API}/v1/carteira/lancamentos`, ({ request }) => {
      chamadas.requisicoes.push(new URL(request.url));
      return HttpResponse.json(lancamentos);
    }),
    http.get(`${URL_API}/v1/recargas`, ({ request }) => {
      chamadas.requisicoes.push(new URL(request.url));
      return HttpResponse.json(recargas);
    }),
  );
  return chamadas;
}

function montar(sessao = sessaoDeTeste()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<p>fora</p>, {
    caminho: '/carteira',
    cliente,
    rotasExtras: [{ path: '/carteira', element: <PaginaCarteira /> }],
  });
}

const SESSAO_SEM_RECARGA = sessaoDeTeste(
  {},
  { permissoes: ['organizacao:ler', 'carteira:ler-saldo'] },
);

afterEach(() => {
  vi.useRealTimers();
});

describe('PaginaCarteira', () => {
  it('mostra saldo disponível, reservado com a dica e o texto fixo (RF01)', async () => {
    simular();
    montar();

    expect(await screen.findByText('R$ 184,50')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Saldo disponível' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Saldo reservado' })).toBeVisible();
    expect(screen.getByText('R$ 13,00')).toBeVisible();
    expect(screen.getByText('Valor separado para pedidos em andamento')).toBeVisible();
    expect(screen.getByText(TEXTO_SALDO_SEM_DEVOLUCAO)).toBeVisible();
  });

  it('lista 5 lançamentos e 5 recargas, com "Continuar pagamento" no Pix válido (RF02, RNF03)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-03T13:10:00.000Z'));
    const chamadas = simular();
    montar();

    const movimentos = await screen.findByRole('table', { name: 'Movimentações recentes' });
    expect(await within(movimentos).findByText('Movimento 5')).toBeVisible();
    expect(within(movimentos).getAllByRole('row')).toHaveLength(6);
    const recargas = screen.getByRole('table', { name: 'Recargas recentes' });
    expect(within(recargas).getAllByRole('row')).toHaveLength(6);

    const continuar = within(recargas).getAllByRole('link', { name: /Continuar pagamento/ });
    expect(continuar).toHaveLength(1);
    expect(continuar[0]).toHaveAttribute('href', `/carteira/recargas/${ID_PENDENTE}`);
    expect(screen.getByRole('link', { name: 'Ver extrato completo' })).toHaveAttribute(
      'href',
      '/carteira/extrato',
    );
    expect(screen.getByRole('link', { name: 'Ver todas as recargas' })).toHaveAttribute(
      'href',
      '/carteira/recargas',
    );

    // No máximo 3 consultas, as listas com tamanho=5.
    expect(chamadas.requisicoes).toHaveLength(3);
    const listas = chamadas.requisicoes.filter((url) => url.pathname !== '/v1/carteira');
    for (const url of listas) expect(url.searchParams.get('tamanho')).toBe('5');
  });

  it('Termos pendentes: Admin vê o aviso com atalho e "Adicionar saldo" (RF03)', async () => {
    simular({
      carteira: resumoCarteiraDeTeste({
        termos: { versaoAtual: '2026-11', url: 'https://wabazsms.test/termos', aceitos: false },
      }),
    });
    montar();

    expect(await screen.findByText(TEXTO_ACEITE_PENDENTE)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Ler e aceitar os Termos' })).toHaveAttribute(
      'href',
      '/carteira/recarga',
    );
    expect(screen.getByRole('link', { name: 'Adicionar saldo' })).toHaveAttribute(
      'href',
      '/carteira/recarga',
    );
  });

  it('sem carteira:recarregar não há aviso dos Termos nem "Adicionar saldo" (RF03)', async () => {
    simular({
      carteira: resumoCarteiraDeTeste({
        termos: { versaoAtual: '2026-11', url: 'https://wabazsms.test/termos', aceitos: false },
      }),
    });
    montar(SESSAO_SEM_RECARGA);

    expect(await screen.findByText('R$ 184,50')).toBeVisible();
    expect(screen.queryByText(TEXTO_ACEITE_PENDENTE)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Adicionar saldo' })).not.toBeInTheDocument();
    // Sem carteira:ler-extrato, também não há listas recentes nem "Ver extrato".
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ver extrato' })).not.toBeInTheDocument();
  });

  it('Financeiro vê as ações da carteira', async () => {
    simular();
    montar(sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste('FINANCEIRO') }));

    expect(await screen.findByRole('link', { name: 'Adicionar saldo' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Ver extrato' })).toBeVisible();
  });

  it('listas vazias mostram os estados vazios', async () => {
    simular({ lancamentos: paginaLancamentos([]), recargas: paginaRecargas([]) });
    montar();

    expect(await screen.findByText('Nenhuma movimentação ainda')).toBeVisible();
    expect(await screen.findByText('Nenhuma recarga ainda')).toBeVisible();
  });

  it('erros de leitura aparecem em cada bloco', async () => {
    const erro = (detail: string) => () =>
      HttpResponse.json({ detail, codigo: 'ERRO_INTERNO', rastreio: 'r' }, { status: 500 });
    servidor.use(
      http.get(`${URL_API}/v1/carteira`, erro('Falhou o saldo.')),
      http.get(`${URL_API}/v1/carteira/lancamentos`, erro('Falhou o extrato.')),
      http.get(`${URL_API}/v1/recargas`, erro('Falhou as recargas.')),
    );
    montar();

    expect(await screen.findByText('Falhou o saldo.')).toBeVisible();
    expect(await screen.findByText('Falhou o extrato.')).toBeVisible();
    expect(await screen.findByText('Falhou as recargas.')).toBeVisible();
  });
});
