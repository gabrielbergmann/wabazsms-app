import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { PedidoResumo, SessaoAtual } from '@/compartilhado/api/gerado/modelos';
import { carteiraDeTeste, resumoDeTeste } from '@/testes/pedidos';
import {
  criarClienteTeste,
  organizacaoDeTeste,
  renderizar,
  sessaoDeTeste,
} from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { DICA_SEM_FINALIZADOS, PaginaVisaoGeral } from './pagina-visao-geral';

interface Cenario {
  emAndamento?: PedidoResumo[];
  ultimos?: PedidoResumo[];
  comCodigo?: number;
  finalizados?: number;
}

/** Responde cada consulta da visão geral pelo filtro de status que ela manda. */
function simular({
  emAndamento = [resumoDeTeste()],
  ultimos = [resumoDeTeste({ status: 'CONCLUIDO', codigoRecebido: '482915' })],
  comCodigo = 9,
  finalizados = 12,
}: Cenario = {}) {
  const buscas: URLSearchParams[] = [];
  servidor.use(
    http.get(`${URL_API}/v1/carteira`, () =>
      HttpResponse.json(
        carteiraDeTeste({ saldoDisponivelCentavos: 18450, saldoReservadoCentavos: 1300 }),
      ),
    ),
    http.get(`${URL_API}/v1/pedidos`, ({ request }) => {
      const parametros = new URL(request.url).searchParams;
      buscas.push(parametros);
      const pagina = (itens: PedidoResumo[], total = itens.length) =>
        HttpResponse.json({ itens, pagina: 1, tamanho: 5, total });
      switch (parametros.get('status')) {
        case 'CRIADO,AGUARDANDO_CODIGO':
          return pagina(emAndamento);
        case 'CODIGO_RECEBIDO,CONCLUIDO':
          return pagina([], comCodigo);
        case 'CODIGO_RECEBIDO,CONCLUIDO,EXPIRADO,CANCELADO':
          return pagina([], finalizados);
        default:
          return pagina(ultimos);
      }
    }),
  );
  return buscas;
}

function sessaoCom(perfil: 'ADMIN' | 'OPERADOR' | 'FINANCEIRO'): SessaoAtual {
  const base = sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste(perfil) });
  return { ...base, usuario: { ...base.usuario, nome: 'Maria Souza' } };
}

function montar(sessao = sessaoCom('ADMIN')) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<PaginaVisaoGeral />, {
    cliente,
    rotasExtras: [{ path: '/pedidos/:idPedido', element: <h1>Detalhe aberto</h1> }],
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('PaginaVisaoGeral', () => {
  it('saúda pelo primeiro nome e mostra saldo com reservado (RF01)', async () => {
    simular();
    montar();

    expect(screen.getByRole('heading', { level: 1, name: 'Olá, Maria' })).toBeVisible();
    expect(screen.getByText('Resumo da operação da sua organização.')).toBeVisible();
    const saldo = screen.getByRole('heading', { name: 'Saldo disponível' }).closest('section')!;
    expect(await within(saldo).findByText(/R\$\s184,50/)).toBeVisible();
    expect(within(saldo).getByText(/Reservado: R\$\s13,00/)).toBeVisible();
    const andamento = screen
      .getByRole('heading', { name: 'Pedidos em andamento' })
      .closest('section')!;
    expect(await within(andamento).findByText('1')).toBeVisible();
  });

  it('calcula a taxa com duas contagens de 30 dias e tamanho 1 (RF02)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-03T15:00:00.000Z'));
    const buscas = simular({ comCodigo: 9, finalizados: 12 });
    montar();

    const taxa = screen
      .getByRole('heading', { name: 'Taxa de sucesso (30 dias)' })
      .closest('section')!;
    expect(await within(taxa).findByText('75%')).toBeVisible();
    const contagens = buscas.filter((busca) => busca.get('de') !== null);
    expect(contagens.map((busca) => busca.get('status')).sort()).toEqual([
      'CODIGO_RECEBIDO,CONCLUIDO',
      'CODIGO_RECEBIDO,CONCLUIDO,EXPIRADO,CANCELADO',
    ]);
    for (const busca of contagens) {
      expect(busca.get('tamanho')).toBe('1');
      expect(busca.get('de')).toBe('2026-11-04');
      expect(busca.get('ate')).toBe('2026-12-03');
    }
    expect(buscas).toHaveLength(4);
  });

  it('sem finalizados mostra "—" com a dica (RF02)', async () => {
    simular({ comCodigo: 0, finalizados: 0 });
    montar();
    expect(await screen.findByText(DICA_SEM_FINALIZADOS)).toBeVisible();
    const taxa = screen
      .getByRole('heading', { name: 'Taxa de sucesso (30 dias)' })
      .closest('section')!;
    expect(within(taxa).getByText('—')).toBeVisible();
  });

  it('lista em andamento e últimos; a linha abre o detalhe (RF03)', async () => {
    simular();
    const { usuario } = montar();

    const andamento = await screen.findByRole('table', { name: 'Pedidos em andamento' });
    expect(await within(andamento).findByText('Aguardando código')).toBeVisible();
    const ultimos = screen.getByRole('table', { name: 'Últimos pedidos' });
    expect(await within(ultimos).findByText('Concluído')).toBeVisible();
    expect(within(ultimos).getByText(/R\$\s13,00/)).toBeVisible();

    await usuario.click(within(andamento).getByText('Aguardando código'));
    expect(await screen.findByRole('heading', { name: 'Detalhe aberto' })).toBeVisible();
  });

  it('sem pedidos, o vazio oferece "Comprar número" ao Operador (RF03)', async () => {
    simular({ emAndamento: [], ultimos: [], comCodigo: 0, finalizados: 0 });
    montar(sessaoCom('OPERADOR'));

    const vazio = (await screen.findByText('Nenhum pedido ainda')).parentElement!;
    expect(within(vazio).getByRole('link', { name: 'Comprar número' })).toHaveAttribute(
      'href',
      '/pedidos/novo',
    );
  });

  it('sem pedidos, o Financeiro não vê "Comprar número" (RF03)', async () => {
    simular({ emAndamento: [], ultimos: [], comCodigo: 0, finalizados: 0 });
    montar(sessaoCom('FINANCEIRO'));

    expect(await screen.findByText('Nenhum pedido ainda')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Comprar número' })).not.toBeInTheDocument();
  });

  it('Financeiro vê "Adicionar saldo" e não vê o cartão de compra (RF04)', async () => {
    simular();
    montar(sessaoCom('FINANCEIRO'));

    expect(screen.getByRole('link', { name: 'Adicionar saldo' })).toHaveAttribute(
      'href',
      '/carteira/recarga',
    );
    expect(screen.queryByRole('heading', { name: 'Comprar um número' })).not.toBeInTheDocument();
    await screen.findByRole('table', { name: 'Últimos pedidos' });
  });

  it('Operador vê o cartão de compra e não vê "Adicionar saldo" (RF04)', async () => {
    simular();
    montar(sessaoCom('OPERADOR'));

    const cartao = screen.getByRole('heading', { name: 'Comprar um número' }).closest('section')!;
    expect(
      within(cartao).getByText('Compre um número e receba o código de verificação na tela.'),
    ).toBeVisible();
    expect(within(cartao).getByRole('link', { name: 'Comprar número' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Adicionar saldo' })).not.toBeInTheDocument();
    await screen.findByRole('table', { name: 'Últimos pedidos' });
  });
});
