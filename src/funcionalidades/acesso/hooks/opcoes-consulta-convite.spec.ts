import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { criarClienteTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { opcoesConsultaConvite } from './opcoes-consulta-convite';

describe('consulta do convite', () => {
  it('manda o token no corpo e não guarda o resultado', async () => {
    let corpo: unknown = null;
    servidor.use(
      http.post(`${URL_API}/v1/convites/consultar`, async ({ request }) => {
        corpo = await request.json();
        return HttpResponse.json({ organizacaoNome: 'Loja' });
      }),
    );
    const token = 't'.repeat(43);
    const opcoes = opcoesConsultaConvite(token);
    expect(opcoes.queryKey).toEqual(['/v1/convites/consultar', { token }]);
    expect(opcoes.meta).toEqual({ erroTratadoNaTela: true });
    expect(opcoes.gcTime).toBe(0);
    await criarClienteTeste().query(opcoes);
    expect(corpo).toEqual({ token });
  });
});
