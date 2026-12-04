import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { criarClienteTeste, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { chaveSessao, opcoesConsultaSessao } from './sessao';

describe('consulta da sessão', () => {
  it('usa a chave gerada e não aciona o tratamento global de 401', async () => {
    servidor.use(http.get(`${URL_API}/v1/sessao`, () => HttpResponse.json(sessaoDeTeste())));
    const opcoes = opcoesConsultaSessao();
    expect(opcoes.queryKey).toEqual(chaveSessao());
    expect(opcoes.queryKey).toEqual(['/v1/sessao']);
    expect(opcoes.meta).toEqual({ sessaoPeloRoteador: true });
    await expect(criarClienteTeste().query(opcoes)).resolves.toMatchObject({
      usuario: { nome: 'Ana Souza' },
    });
  });
});
