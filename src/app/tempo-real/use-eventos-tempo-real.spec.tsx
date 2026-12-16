import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chaveSessao } from '@/compartilhado/api/sessao';
import { lerMotivoSessaoEncerrada } from '@/compartilhado/api/sse';
import * as toast from '@/compartilhado/ui/toast';
import { FonteFalsa } from '@/testes/fonte-eventos-falsa';
import { organizacaoDeTeste, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import {
  ligarEventosAoCache,
  MENSAGENS_SESSAO_ENCERRADA,
  useEventosTempoReal,
} from './use-eventos-tempo-real';

function invalidadas(cliente: QueryClient) {
  return cliente
    .getQueryCache()
    .getAll()
    .filter((consulta) => consulta.state.isInvalidated)
    .map((consulta) => String(consulta.queryKey[0]))
    .sort();
}

function preparar() {
  FonteFalsa.criadas = [];
  const cliente = new QueryClient();
  const navegar = vi.fn(() => Promise.resolve());
  const encerrar = ligarEventosAoCache(cliente, {
    navegar,
    criarFonte: (url) => new FonteFalsa(url),
  });
  const fonte = FonteFalsa.criadas[0]!;
  fonte.abrir();
  return { cliente, navegar, encerrar, fonte };
}

describe('eventos em tempo real', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('cada tipo de evento invalida os recursos afetados', async () => {
    const { cliente, encerrar, fonte } = preparar();
    for (const chave of [
      '/v1/pedidos',
      '/v1/carteira',
      '/v1/notificacoes',
      '/v1/organizacoes',
      '/v1/meta/ativacoes',
    ]) {
      cliente.setQueryData([chave], 1);
    }
    expect(fonte.url).toBe('http://localhost:3333/v1/eventos');
    expect(invalidadas(cliente)).toEqual([]);

    fonte.emitir('notificacao.criada', '{"id":"1"}');
    await Promise.resolve();
    expect(invalidadas(cliente)).toEqual(['/v1/notificacoes']);

    fonte.emitir('pedido.atualizado', '{"id":"2"}');
    await Promise.resolve();
    // A ativação na WABA também avança por `pedido.atualizado` (spec 006, RF21).
    expect(invalidadas(cliente)).toEqual([
      '/v1/carteira',
      '/v1/meta/ativacoes',
      '/v1/notificacoes',
      '/v1/pedidos',
    ]);
    encerrar();
  });

  it('carteira.atualizada invalida saldo, extrato e recargas (spec 004, RF04)', async () => {
    const { cliente, encerrar, fonte } = preparar();
    for (const chave of [
      '/v1/carteira',
      '/v1/carteira/lancamentos',
      '/v1/recargas',
      '/v1/recargas/0193a3f2-3333-7000-8000-000000000001',
      '/v1/pedidos',
    ]) {
      cliente.setQueryData([chave], 1);
    }
    fonte.emitir(
      'carteira.atualizada',
      '{"saldoDisponivelCentavos":5000,"saldoReservadoCentavos":0}',
    );
    await Promise.resolve();
    expect(invalidadas(cliente)).toEqual([
      '/v1/carteira',
      '/v1/carteira/lancamentos',
      '/v1/recargas',
      '/v1/recargas/0193a3f2-3333-7000-8000-000000000001',
    ]);
    encerrar();
  });

  it('ao reconectar invalida todos os recursos do fluxo', async () => {
    const { cliente, encerrar, fonte } = preparar();
    cliente.setQueryData(['/v1/carteira'], 1);
    fonte.onopen?.(new Event('open'));
    await Promise.resolve();
    expect(invalidadas(cliente)).toEqual(['/v1/carteira']);
    encerrar();
  });

  it('organizacao.atualizada invalida sessão, organização e membros', async () => {
    const { cliente, encerrar, fonte } = preparar();
    for (const chave of ['/v1/sessao', '/v1/organizacao', '/v1/membros', '/v1/convites']) {
      cliente.setQueryData([chave], 1);
    }
    fonte.emitir('organizacao.atualizada', '{"id":"o1"}');
    await Promise.resolve();
    expect(invalidadas(cliente)).toEqual(['/v1/membros', '/v1/organizacao', '/v1/sessao']);
    encerrar();
  });

  it('meta.bm_sincronizada invalida BMs, WABAs e números (spec 006, RF21a)', async () => {
    const { cliente, encerrar, fonte } = preparar();
    for (const chave of [
      '/v1/meta/bms',
      '/v1/meta/bms/b1',
      '/v1/meta/wabas',
      '/v1/meta/wabas/w1/numeros',
      '/v1/meta/ativacoes',
      '/v1/meta/configuracao',
    ]) {
      cliente.setQueryData([chave], 1);
    }
    fonte.emitir('meta.bm_sincronizada', '{"id":"b1"}');
    await Promise.resolve();
    expect(invalidadas(cliente)).toEqual([
      '/v1/meta/bms',
      '/v1/meta/bms/b1',
      '/v1/meta/wabas',
      '/v1/meta/wabas/w1/numeros',
    ]);
    encerrar();
  });

  it('sessao.encerrada com SESSAO vai para a entrada em até 2 s e limpa o cache', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/sessao`, () =>
        HttpResponse.json({ detail: 'Entre de novo.' }, { status: 401 }),
      ),
    );
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { cliente, navegar, encerrar, fonte } = preparar();
    cliente.setQueryData(['/v1/pedidos'], 1);
    fonte.emitir('sessao.encerrada', '{"motivo":"SESSAO"}');
    await vi.advanceTimersByTimeAsync(2_000);
    expect(navegar).toHaveBeenCalledWith('/entrar');
    expect(cliente.getQueryCache().getAll()).toHaveLength(0);
    expect(exibir).toHaveBeenCalledWith({ tom: 'erro', titulo: MENSAGENS_SESSAO_ENCERRADA.SESSAO });
    encerrar();
  });

  it('sessao.encerrada com SESSAO não desloga quando o cookie atual ainda vale (2FA ativada)', async () => {
    const nova = sessaoDeTeste({ sessao: { id: 'sessao-nova', expiraEm: '2026-12-10T12:00:00Z' } });
    servidor.use(http.get(`${URL_API}/v1/sessao`, () => HttpResponse.json(nova)));
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { cliente, navegar, encerrar, fonte } = preparar();
    cliente.setQueryData(['/v1/pedidos'], 1);
    fonte.emitir('sessao.encerrada', '{"motivo":"SESSAO"}');
    await vi.advanceTimersByTimeAsync(2_000);
    expect(navegar).not.toHaveBeenCalled();
    expect(exibir).not.toHaveBeenCalled();
    expect(cliente.getQueryData(chaveSessao())).toEqual(nova);
    expect(cliente.getQueryData(['/v1/pedidos'])).toBe(1);
    encerrar();
  });

  it('sessao.encerrada com MEMBRO recarrega a sessão e vai para o início', async () => {
    const { cliente, navegar, encerrar, fonte } = preparar();
    cliente.setQueryData(['/v1/sessao'], 1);
    cliente.setQueryData(['/v1/pedidos'], 1);
    fonte.emitir('sessao.encerrada', '{"motivo":"MEMBRO"}');
    await vi.advanceTimersByTimeAsync(10);
    expect(navegar).toHaveBeenCalledWith('/');
    expect(cliente.getQueryData(['/v1/sessao'])).toBeUndefined();
    expect(invalidadas(cliente)).toEqual(['/v1/pedidos']);
    encerrar();
  });

  it('sessao.encerrada com ORGANIZACAO_TROCADA invalida tudo e avisa', async () => {
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { cliente, navegar, encerrar, fonte } = preparar();
    cliente.setQueryData(['/v1/sessao'], 1);
    cliente.setQueryData(['/v1/carteira'], 1);
    fonte.emitir('sessao.encerrada', '{"motivo":"ORGANIZACAO_TROCADA"}');
    await vi.advanceTimersByTimeAsync(10);
    expect(navegar).not.toHaveBeenCalled();
    expect(invalidadas(cliente)).toEqual(['/v1/carteira', '/v1/sessao']);
    expect(exibir).toHaveBeenCalledWith({
      tom: 'info',
      titulo: 'A organização ativa mudou em outra aba.',
    });
    encerrar();
  });

  it('corpo fora do contrato vale como sessão encerrada', () => {
    expect(lerMotivoSessaoEncerrada('{"motivo":"OUTRO"}')).toBe('SESSAO');
    expect(lerMotivoSessaoEncerrada('não é json')).toBe('SESSAO');
    expect(lerMotivoSessaoEncerrada('{"motivo":"MEMBRO"}')).toBe('MEMBRO');
  });
});

describe('useEventosTempoReal', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reabre o fluxo quando a sessão ou a organização ativa mudam nesta aba', async () => {
    FonteFalsa.criadas = [];
    vi.stubGlobal('EventSource', FonteFalsa);
    const cliente = new QueryClient();
    cliente.setQueryData(chaveSessao(), sessaoDeTeste());
    function Ouvinte() {
      useEventosTempoReal();
      return null;
    }
    const rotas = createMemoryRouter([{ path: '*', Component: Ouvinte }]);
    const { unmount } = render(
      <QueryClientProvider client={cliente}>
        <RouterProvider router={rotas} />
      </QueryClientProvider>,
    );
    expect(FonteFalsa.criadas).toHaveLength(1);

    act(() => {
      cliente.setQueryData(
        chaveSessao(),
        sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste('OPERADOR', { id: 'outra' }) }),
      );
    });
    await vi.waitFor(() => {
      expect(FonteFalsa.criadas).toHaveLength(2);
    });
    expect(FonteFalsa.criadas[0]?.fechada).toBe(true);

    act(() => {
      cliente.setQueryData(
        chaveSessao(),
        sessaoDeTeste({
          organizacaoAtiva: organizacaoDeTeste('OPERADOR', { id: 'outra' }),
          sessao: { id: 'sessao-nova', expiraEm: '2026-12-10T12:00:00Z' },
        }),
      );
    });
    await vi.waitFor(() => {
      expect(FonteFalsa.criadas).toHaveLength(3);
    });
    unmount();
    expect(FonteFalsa.criadas[2]?.fechada).toBe(true);
  });
});
