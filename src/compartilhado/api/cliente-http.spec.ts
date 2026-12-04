import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { cabecalhoIdempotencia, clienteHttp } from './cliente-http';
import { ErroApi } from './erro-api';
import {
  MENSAGEM_ERRO_INESPERADO,
  MENSAGEM_MUITAS_TENTATIVAS,
  MENSAGEM_SEM_PERMISSAO,
} from './mensagens-padrao';

const problema = (status: number, extra: Record<string, unknown> = {}) =>
  HttpResponse.json(
    { type: 'about:blank', title: 'Erro', status, detail: 'Mensagem amigável.', ...extra },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );

async function capturarErro(promessa: Promise<unknown>): Promise<ErroApi> {
  try {
    await promessa;
  } catch (erro) {
    if (erro instanceof ErroApi) return erro;
    throw erro;
  }
  throw new Error('a promessa deveria falhar');
}

describe('clienteHttp', () => {
  it('prefixa a URL da API, envia o cookie e devolve o JSON', async () => {
    servidor.use(http.get(`${URL_API}/v1/sessao`, () => HttpResponse.json({ ok: true })));
    const espiao = vi.spyOn(globalThis, 'fetch');
    await expect(clienteHttp('/v1/sessao', { method: 'GET' })).resolves.toEqual({ ok: true });
    expect(espiao).toHaveBeenCalledWith(
      `${URL_API}/v1/sessao`,
      expect.objectContaining({ credentials: 'include' }),
    );
    espiao.mockRestore();
  });

  it('mantém a Idempotency-Key e define o Content-Type do corpo', async () => {
    let chave: string | null = null;
    let tipo: string | null = null;
    servidor.use(
      http.post(`${URL_API}/v1/carteira/recargas`, ({ request }) => {
        chave = request.headers.get('Idempotency-Key');
        tipo = request.headers.get('Content-Type');
        return HttpResponse.json({ id: '1' }, { status: 201 });
      }),
    );
    await clienteHttp('/v1/carteira/recargas', {
      method: 'POST',
      body: JSON.stringify({ valorCentavos: 1000 }),
      ...cabecalhoIdempotencia('chave-1'),
    });
    expect(chave).toBe('chave-1');
    expect(tipo).toBe('application/json');
  });

  it('devolve undefined em 204 e em corpo vazio', async () => {
    servidor.use(
      http.delete(`${URL_API}/v1/sessao`, () => new HttpResponse(null, { status: 204 })),
      http.get(`${URL_API}/v1/vazio`, () => new HttpResponse('', { status: 200 })),
    );
    await expect(clienteHttp('/v1/sessao', { method: 'DELETE' })).resolves.toBeUndefined();
    await expect(clienteHttp('/v1/vazio')).resolves.toBeUndefined();
  });

  it('converte Problem Details 400 em ErroApi com erros por campo', async () => {
    servidor.use(
      http.post(`${URL_API}/v1/x`, () =>
        problema(400, {
          codigo: 'VALIDACAO',
          rastreio: 'abc123',
          erros: [{ campo: 'email', mensagem: 'Informe um e-mail válido.' }],
        }),
      ),
    );
    const erro = await capturarErro(clienteHttp('/v1/x', { method: 'POST', body: '{}' }));
    expect(erro.status).toBe(400);
    expect(erro.codigo).toBe('VALIDACAO');
    expect(erro.detail).toBe('Mensagem amigável.');
    expect(erro.titulo).toBe('Erro');
    expect(erro.rastreio).toBe('abc123');
    expect(erro.errosPorCampo).toEqual({ email: 'Informe um e-mail válido.' });
    expect(erro.semConexao).toBe(false);
  });

  it('usa a mensagem padrão quando a resposta não é Problem Details', async () => {
    servidor.use(
      http.get(
        `${URL_API}/v1/html`,
        () => new HttpResponse('<html>Bad gateway</html>', { status: 502 }),
      ),
      http.get(`${URL_API}/v1/sem-detail`, () =>
        HttpResponse.json({ title: 'x' }, { status: 500 }),
      ),
    );
    const erroHtml = await capturarErro(clienteHttp('/v1/html'));
    expect(erroHtml.detail).toBe(MENSAGEM_ERRO_INESPERADO);
    expect(erroHtml.codigo).toBe('ERRO_INESPERADO');
    expect(erroHtml.erros).toEqual([]);
    const erroSemDetail = await capturarErro(clienteHttp('/v1/sem-detail'));
    expect(erroSemDetail.detail).toBe(MENSAGEM_ERRO_INESPERADO);
  });

  it('trata 429 com Retry-After e 403 sem corpo', async () => {
    servidor.use(
      http.get(
        `${URL_API}/v1/limite`,
        () => new HttpResponse(null, { status: 429, headers: { 'Retry-After': '30' } }),
      ),
      http.get(
        `${URL_API}/v1/limite-data`,
        () =>
          new HttpResponse(null, {
            status: 429,
            headers: { 'Retry-After': new Date(Date.now() + 10_000).toUTCString() },
          }),
      ),
      http.get(
        `${URL_API}/v1/limite-invalido`,
        () => new HttpResponse(null, { status: 429, headers: { 'Retry-After': 'nunca' } }),
      ),
      http.get(`${URL_API}/v1/proibido`, () => new HttpResponse(null, { status: 403 })),
      http.get(`${URL_API}/v1/proibido-com-codigo`, () => problema(403)),
    );
    const limite = await capturarErro(clienteHttp('/v1/limite'));
    expect(limite.detail).toBe(MENSAGEM_MUITAS_TENTATIVAS);
    expect(limite.segundosParaTentarDeNovo).toBe(30);
    const limiteData = await capturarErro(clienteHttp('/v1/limite-data'));
    expect(limiteData.segundosParaTentarDeNovo).toBeGreaterThan(0);
    const limiteInvalido = await capturarErro(clienteHttp('/v1/limite-invalido'));
    expect(limiteInvalido.segundosParaTentarDeNovo).toBeUndefined();
    const proibido = await capturarErro(clienteHttp('/v1/proibido'));
    expect(proibido.detail).toBe(MENSAGEM_SEM_PERMISSAO);
    const proibidoComCodigo = await capturarErro(clienteHttp('/v1/proibido-com-codigo'));
    expect(proibidoComCodigo.codigo).toBe('ERRO_INESPERADO');
    expect(proibidoComCodigo.detail).toBe('Mensagem amigável.');
  });

  it('converte falha de rede em ErroApi sem conexão', async () => {
    servidor.use(http.get(`${URL_API}/v1/rede`, () => HttpResponse.error()));
    const erro = await capturarErro(clienteHttp('/v1/rede'));
    expect(erro.semConexao).toBe(true);
    expect(erro.status).toBe(0);
  });

  it('repassa o cancelamento sem convertê-lo', async () => {
    servidor.use(http.get(`${URL_API}/v1/lento`, () => HttpResponse.json({})));
    const controle = new AbortController();
    controle.abort();
    await expect(clienteHttp('/v1/lento', { signal: controle.signal })).rejects.toMatchObject({
      name: 'AbortError',
    });
  });
});
