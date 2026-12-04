import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { criarClienteTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { opcoesConsultaSaldo } from './contrato-provisorio';

describe('contrato provisório (spec 004 da API)', () => {
  it('consulta o saldo com a chave no formato do Orval', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/carteira`, () =>
        HttpResponse.json({ saldoDisponivelCentavos: 15000, saldoReservadoCentavos: 0 }),
      ),
    );
    expect(opcoesConsultaSaldo().queryKey).toEqual(['/v1/carteira']);
    await expect(criarClienteTeste().query(opcoesConsultaSaldo())).resolves.toMatchObject({
      saldoDisponivelCentavos: 15000,
    });
  });
});
