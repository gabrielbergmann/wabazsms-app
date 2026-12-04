import { QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FonteFalsa } from '@/testes/fonte-eventos-falsa';
import { abrirFluxoEventos, esperaReconexao, invalidarRecurso } from './sse';

describe('sse', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FonteFalsa.criadas = [];
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('calcula a espera crescente até 30 s', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(esperaReconexao)).toEqual([
      1000, 2000, 4000, 8000, 16000, 30000, 30000,
    ]);
  });

  it('entrega os eventos pedidos e reconecta com espera quando a conexão fecha', () => {
    const eventos: string[] = [];
    const conexoes: boolean[] = [];
    const encerrar = abrirFluxoEventos({
      url: 'http://api/v1/eventos',
      tipos: ['pedido.atualizado'],
      aoEvento: (tipo, dados) => eventos.push(`${tipo}:${dados}`),
      aoConectar: (reconexao) => conexoes.push(reconexao),
      criarFonte: (url) => new FonteFalsa(url),
    });
    const primeira = FonteFalsa.criadas[0]!;
    expect(primeira.url).toBe('http://api/v1/eventos');
    primeira.abrir();
    primeira.emitir('pedido.atualizado', '{"id":"1"}');
    expect(eventos).toEqual(['pedido.atualizado:{"id":"1"}']);

    primeira.cair(false);
    expect(FonteFalsa.criadas).toHaveLength(1);
    primeira.cair(true);
    expect(primeira.fechada).toBe(true);
    vi.advanceTimersByTime(999);
    expect(FonteFalsa.criadas).toHaveLength(1);
    vi.advanceTimersByTime(1);
    const segunda = FonteFalsa.criadas[1]!;
    segunda.cair(true);
    vi.advanceTimersByTime(2000);
    const terceira = FonteFalsa.criadas[2]!;
    terceira.abrir();
    expect(conexoes).toEqual([false, true]);

    terceira.cair(true);
    encerrar();
    vi.advanceTimersByTime(60_000);
    expect(FonteFalsa.criadas).toHaveLength(3);
    expect(terceira.fechada).toBe(true);
  });

  it('não reconecta depois de encerrado', () => {
    const encerrar = abrirFluxoEventos({
      url: 'x',
      tipos: [],
      aoEvento: vi.fn(),
      criarFonte: (url) => new FonteFalsa(url),
    });
    const fonte = FonteFalsa.criadas[0]!;
    encerrar();
    fonte.cair(true);
    vi.advanceTimersByTime(60_000);
    expect(FonteFalsa.criadas).toHaveLength(1);
  });

  it('usa EventSource com cookie por padrão', () => {
    const construtor = vi.fn(function (this: FonteFalsa, url: string) {
      return new FonteFalsa(url);
    });
    vi.stubGlobal('EventSource', construtor);
    const encerrar = abrirFluxoEventos({
      url: 'http://api/v1/eventos',
      tipos: [],
      aoEvento: vi.fn(),
    });
    expect(construtor).toHaveBeenCalledWith('http://api/v1/eventos', { withCredentials: true });
    encerrar();
    vi.unstubAllGlobals();
  });

  it('invalida as consultas pelo prefixo do caminho', async () => {
    const cliente = new QueryClient();
    cliente.setQueryData(['/v1/pedidos', { pagina: 1 }], 1);
    cliente.setQueryData(['/v1/pedidos/0193'], 2);
    cliente.setQueryData(['/v1/carteira/saldo'], 3);
    cliente.setQueryData([{ outro: true }], 4);
    await invalidarRecurso(cliente, '/v1/pedidos');
    const invalidadas = cliente
      .getQueryCache()
      .getAll()
      .filter((consulta) => consulta.state.isInvalidated)
      .map((consulta) => consulta.queryKey[0]);
    expect(invalidadas).toEqual(['/v1/pedidos', '/v1/pedidos/0193']);
  });
});
