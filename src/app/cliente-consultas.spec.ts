import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { clienteHttp } from '@/compartilhado/api/cliente-http';
import { ErroApi } from '@/compartilhado/api/erro-api';
import * as toast from '@/compartilhado/ui/toast';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { criarClienteConsultas, deveTentarDeNovo, queryClient } from './cliente-consultas';

const erro = (status: number) => new ErroApi({ status, codigo: 'X', detail: 'x' });

describe('cliente de consultas', () => {
  it('tenta de novo só em falha de rede ou 5xx, até 2 vezes', () => {
    expect(deveTentarDeNovo(0, erro(503))).toBe(true);
    expect(deveTentarDeNovo(0, ErroApi.semConexao(new Error('x')))).toBe(true);
    expect(deveTentarDeNovo(2, erro(503))).toBe(false);
    expect(deveTentarDeNovo(0, erro(400))).toBe(false);
    expect(deveTentarDeNovo(0, new Error('x'))).toBe(false);
  });

  it('tem staleTime de 30 s e mutações sem nova tentativa', () => {
    expect(queryClient.getDefaultOptions().queries?.staleTime).toBe(30_000);
    expect(queryClient.getDefaultOptions().mutations?.retry).toBe(false);
  });

  it('erro de consulta e de mutação passa pelo tratamento global', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/x`, () =>
        HttpResponse.json({ detail: 'Falhou a leitura.' }, { status: 400 }),
      ),
      http.post(`${URL_API}/v1/x`, () =>
        HttpResponse.json({ detail: 'Falhou o envio.' }, { status: 400 }),
      ),
      http.get(`${URL_API}/v1/sair`, () => new HttpResponse(null, { status: 401 })),
    );
    const exibir = vi.spyOn(toast, 'exibirToast');
    const navegar = vi.fn(() => Promise.resolve());
    const cliente = criarClienteConsultas({ navegar });
    await cliente
      .query({ queryKey: ['/v1/x'], queryFn: () => clienteHttp('/v1/x') })
      .catch(() => undefined);
    expect(exibir).toHaveBeenLastCalledWith(
      expect.objectContaining({ titulo: 'Falhou a leitura.' }),
    );
    await cliente
      .getMutationCache()
      .build(cliente, { mutationFn: () => clienteHttp('/v1/x', { method: 'POST' }) })
      .execute(undefined)
      .catch(() => undefined);
    expect(exibir).toHaveBeenLastCalledWith(expect.objectContaining({ titulo: 'Falhou o envio.' }));
    await cliente
      .query({ queryKey: ['/v1/sair'], queryFn: () => clienteHttp('/v1/sair') })
      .catch(() => undefined);
    await vi.waitFor(() => {
      expect(navegar).toHaveBeenCalledWith('/entrar?voltar=%2F');
    });
  });
});
