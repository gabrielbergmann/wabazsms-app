import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { BotaoGoogle, urlInicioGoogle } from './botao-google';

describe('BotaoGoogle', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('monta o início com o retorno saneado (ADR-004)', () => {
    expect(urlInicioGoogle('/pedidos?x=1')).toBe(
      'http://localhost:3333/v1/autenticacao/google/inicio?retorno=%2Fpedidos%3Fx%3D1',
    );
    expect(urlInicioGoogle('https://mal.example')).toBe(
      'http://localhost:3333/v1/autenticacao/google/inicio?retorno=%2F',
    );
  });

  it('navega a página inteira para a API', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/autenticacao/opcoes`, () =>
        HttpResponse.json({ googleHabilitado: true }),
      ),
    );
    const atribuir = vi.fn();
    vi.stubGlobal('location', { assign: atribuir });
    const { usuario } = renderizar(<BotaoGoogle voltar="/carteira" />);
    await usuario.click(await screen.findByRole('button', { name: 'Continuar com Google' }));
    expect(atribuir).toHaveBeenCalledWith(
      'http://localhost:3333/v1/autenticacao/google/inicio?retorno=%2Fcarteira',
    );
  });

  it('com erro na consulta, o botão não aparece', async () => {
    let chamadas = 0;
    servidor.use(
      http.get(`${URL_API}/v1/autenticacao/opcoes`, () => {
        chamadas += 1;
        return HttpResponse.json({ detail: 'x' }, { status: 500 });
      }),
    );
    renderizar(<BotaoGoogle voltar={null} />);
    await vi.waitFor(() => {
      expect(chamadas).toBe(1);
    });
    expect(screen.queryByRole('button', { name: 'Continuar com Google' })).toBeNull();
  });
});
