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

  it('envia FormData sem Content-Type, para o navegador pôr o boundary (spec 007, ADR-005)', async () => {
    // O FormData do jsdom não atravessa o fetch do Node: o teste lê o que o mutator entrega ao fetch.
    const espiao = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json({ id: 'img-1' }, { status: 201 }));
    const corpo = new FormData();
    corpo.append('arquivo', new File(['png'], 'logo.png', { type: 'image/png' }));
    corpo.append('uso', 'LOGO');

    await expect(
      clienteHttp('/v1/landings/l-1/imagens', { method: 'POST', body: corpo }),
    ).resolves.toEqual({ id: 'img-1' });

    const [url, opcoes] = espiao.mock.calls[0]!;
    expect(url).toBe(`${URL_API}/v1/landings/l-1/imagens`);
    expect(opcoes?.body).toBe(corpo);
    const cabecalhos = new Headers(opcoes?.headers);
    expect(cabecalhos.has('Content-Type')).toBe(false);
    expect(cabecalhos.get('Accept')).toBe('application/json');
    expect(opcoes?.credentials).toBe('include');
    espiao.mockRestore();
  });

  it('devolve undefined em 204 e em corpo vazio', async () => {
    servidor.use(
      http.delete(`${URL_API}/v1/sessao`, () => new HttpResponse(null, { status: 204 })),
      http.get(`${URL_API}/v1/vazio`, () => new HttpResponse('', { status: 200 })),
    );
    await expect(clienteHttp('/v1/sessao', { method: 'DELETE' })).resolves.toBeUndefined();
    await expect(clienteHttp('/v1/vazio')).resolves.toBeUndefined();
  });

  it('devolve Blob quando a resposta não é JSON e respeita o Accept pedido (ADR-005)', async () => {
    let aceito: string | null = null;
    servidor.use(
      http.get(`${URL_API}/v1/carteira/lancamentos.csv`, ({ request }) => {
        aceito = request.headers.get('Accept');
        return new HttpResponse('\uFEFFdata;tipo\n', {
          headers: { 'Content-Type': 'text/csv; charset=utf-8' },
        });
      }),
      http.get(`${URL_API}/v1/json-charset`, () =>
        HttpResponse.text('{"ok":true}', {
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        }),
      ),
    );
    const arquivo = await clienteHttp<Blob>('/v1/carteira/lancamentos.csv', {
      headers: { Accept: 'text/csv' },
    });
    expect(arquivo).toBeInstanceOf(Blob);
    expect(arquivo.type).toContain('text/csv');
    // Os bytes chegam intactos, com o BOM do UTF-8 (o `text()` o descarta ao decodificar).
    const bytes = new Uint8Array(await arquivo.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(await arquivo.text()).toBe('data;tipo\n');
    expect(aceito).toBe('text/csv');
    await expect(clienteHttp('/v1/json-charset')).resolves.toEqual({ ok: true });
  });

  it('erro de rota de arquivo continua virando ErroApi', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/carteira/lancamentos.csv`, () =>
        problema(422, { codigo: 'CARTEIRA_EXPORTACAO_GRANDE_DEMAIS' }),
      ),
    );
    const erro = await capturarErro(
      clienteHttp('/v1/carteira/lancamentos.csv', { headers: { Accept: 'text/csv' } }),
    );
    expect(erro.codigo).toBe('CARTEIRA_EXPORTACAO_GRANDE_DEMAIS');
    expect(erro.detail).toBe('Mensagem amigável.');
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
    expect(erro.faltaCentavos).toBeUndefined();
  });

  it('lê o faltaCentavos do saldo insuficiente (spec 003 do app, RF10)', async () => {
    servidor.use(
      http.post(`${URL_API}/v1/pedidos`, () =>
        problema(422, { codigo: 'CARTEIRA_SALDO_INSUFICIENTE', faltaCentavos: 350 }),
      ),
    );
    const erro = await capturarErro(clienteHttp('/v1/pedidos', { method: 'POST', body: '{}' }));
    expect(erro.codigo).toBe('CARTEIRA_SALDO_INSUFICIENTE');
    expect(erro.faltaCentavos).toBe(350);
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
