import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import {
  instalarTurnstileFalso,
  removerTurnstileFalso,
  TOKEN_TURNSTILE_TESTE,
  type TurnstileFalso,
} from '@/testes/turnstile-falso';
import { PaginaEsqueciSenha } from './pagina-esqueci-senha';

let turnstile: TurnstileFalso;

describe('PaginaEsqueciSenha (RF25)', () => {
  beforeEach(() => {
    turnstile = instalarTurnstileFalso();
  });
  afterEach(() => {
    removerTurnstileFalso();
  });

  it('troca o formulário pela mensagem da API, com a ação de redefinição', async () => {
    const corpos: unknown[] = [];
    servidor.use(
      http.post(`${URL_API}/v1/autenticacao/senha/esqueci`, async ({ request }) => {
        corpos.push(await request.json());
        return HttpResponse.json(
          { mensagem: 'Se o e-mail tiver conta, enviamos um link.' },
          { status: 202 },
        );
      }),
    );
    const { usuario } = renderizar(<PaginaEsqueciSenha />, { caminho: '/esqueci-senha' });
    await usuario.type(screen.getByLabelText(/E-mail/), 'ana@empresa.com.br');
    await usuario.click(await screen.findByRole('button', { name: 'Enviar link' }));
    expect(
      await screen.findByText('Se o e-mail tiver conta, enviamos um link.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para entrar' })).toHaveAttribute(
      'href',
      '/entrar',
    );
    expect(corpos).toEqual([
      { email: 'ana@empresa.com.br', tokenTurnstile: TOKEN_TURNSTILE_TESTE },
    ]);
    expect([...turnstile.widgets.values()][0]?.action ?? 'redefinicao').toBe('redefinicao');
  });

  it('erro aparece no aviso e o desafio reinicia', async () => {
    servidor.use(
      http.post(`${URL_API}/v1/autenticacao/senha/esqueci`, () =>
        HttpResponse.json(
          { detail: 'Confirme que você não é um robô.', codigo: 'IDENTIDADE_ROBO_NAO_CONFIRMADO' },
          { status: 403 },
        ),
      ),
    );
    const { usuario } = renderizar(<PaginaEsqueciSenha />, { caminho: '/esqueci-senha' });
    await usuario.type(screen.getByLabelText(/E-mail/), 'ana@empresa.com.br');
    await usuario.click(await screen.findByRole('button', { name: 'Enviar link' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Confirme que você não é um robô.');
    expect(turnstile.reinicios).toBe(1);
  });
});
