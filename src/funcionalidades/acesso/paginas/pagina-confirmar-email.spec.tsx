import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import * as toast from '@/compartilhado/ui/toast';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import {
  MENSAGEM_AINDA_NAO_CONFIRMADO,
  MENSAGEM_LINK_CONFIRMACAO_INVALIDO,
  PaginaConfirmarEmail,
} from './pagina-confirmar-email';

const TOKEN = 't'.repeat(43);
const rotasExtras = [
  { path: '/', element: <h1>Início</h1> },
  { path: '/entrar', element: <h1>Entrar</h1> },
];

function semConfirmacao() {
  const sessao = sessaoDeTeste();
  sessao.usuario.emailConfirmado = false;
  return sessao;
}

describe('PaginaConfirmarEmail com token (RF13, RF14)', () => {
  it('confirma uma única vez no modo estrito e oferece "Entrar" sem sessão', async () => {
    let confirmacoes = 0;
    servidor.use(
      http.get(`${URL_API}/v1/sessao`, () => HttpResponse.json({ detail: 'x' }, { status: 401 })),
      http.post(`${URL_API}/v1/autenticacao/email/confirmar`, () => {
        confirmacoes += 1;
        return HttpResponse.json({ emailConfirmado: true, cadastroCompleto: true });
      }),
    );
    renderizar(
      <StrictMode>
        <PaginaConfirmarEmail />
      </StrictMode>,
      { caminho: `/confirmar-email?token=${TOKEN}`, rotasExtras },
    );
    expect(await screen.findByText('E-mail confirmado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
    expect(confirmacoes).toBe(1);
  });

  it('com sessão oferece "Continuar"', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/sessao`, () => HttpResponse.json(sessaoDeTeste())),
      http.post(`${URL_API}/v1/autenticacao/email/confirmar`, () =>
        HttpResponse.json({ emailConfirmado: true, cadastroCompleto: true }),
      ),
    );
    renderizar(<PaginaConfirmarEmail />, {
      caminho: `/confirmar-email?token=${TOKEN}`,
      rotasExtras,
    });
    expect(await screen.findByRole('link', { name: 'Continuar' })).toHaveAttribute('href', '/');
  });

  it('link inválido sem sessão leva a entrar para pedir outro', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/sessao`, () => HttpResponse.json({ detail: 'x' }, { status: 401 })),
      http.post(`${URL_API}/v1/autenticacao/email/confirmar`, () =>
        HttpResponse.json({ detail: 'x', codigo: 'IDENTIDADE_TOKEN_INVALIDO' }, { status: 400 }),
      ),
    );
    renderizar(<PaginaConfirmarEmail />, {
      caminho: `/confirmar-email?token=${TOKEN}`,
      rotasExtras,
    });
    expect(await screen.findByText(MENSAGEM_LINK_CONFIRMACAO_INVALIDO)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Entrar para pedir um novo link' })).toHaveAttribute(
      'href',
      '/entrar?voltar=%2Fconfirmar-email',
    );
  });

  it('link inválido com sessão permite reenviar; outros erros vão para o aviso', async () => {
    const exibir = vi.spyOn(toast, 'exibirToast');
    servidor.use(
      http.get(`${URL_API}/v1/sessao`, () => HttpResponse.json(semConfirmacao())),
      http.post(`${URL_API}/v1/autenticacao/email/confirmar`, () =>
        HttpResponse.json({ detail: 'x', codigo: 'IDENTIDADE_TOKEN_INVALIDO' }, { status: 400 }),
      ),
      http.post(
        `${URL_API}/v1/autenticacao/email/reenviar-confirmacao`,
        () => new HttpResponse(null, { status: 202 }),
      ),
    );
    const { usuario } = renderizar(<PaginaConfirmarEmail />, {
      caminho: `/confirmar-email?token=${TOKEN}`,
      rotasExtras,
    });
    await usuario.click(await screen.findByRole('button', { name: 'Reenviar e-mail' }));
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({
        tom: 'sucesso',
        titulo: 'Enviamos um novo link para seu e-mail.',
      });
    });
  });

  it('erro inesperado aparece no aviso', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/sessao`, () => HttpResponse.json({ detail: 'x' }, { status: 401 })),
      http.post(`${URL_API}/v1/autenticacao/email/confirmar`, () =>
        HttpResponse.json({ detail: 'Falhou do nosso lado.', rastreio: 'r-2' }, { status: 500 }),
      ),
    );
    renderizar(<PaginaConfirmarEmail />, {
      caminho: `/confirmar-email?token=${TOKEN}`,
      rotasExtras,
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Falhou do nosso lado.');
  });
});

describe('PaginaConfirmarEmail sem token (RF15, RF16)', () => {
  function montar(sessao = semConfirmacao()) {
    const cliente = criarClienteTeste();
    cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
    return renderizar(<PaginaConfirmarEmail />, {
      caminho: '/confirmar-email',
      cliente,
      rotasExtras,
    });
  }

  it('mostra o e-mail; "Já confirmei" ainda sem confirmação avisa', async () => {
    const exibir = vi.spyOn(toast, 'exibirToast');
    servidor.use(http.get(`${URL_API}/v1/sessao`, () => HttpResponse.json(semConfirmacao())));
    const { usuario } = montar();
    expect(await screen.findByText('ana@empresa.com.br')).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Já confirmei' }));
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({ tom: 'info', titulo: MENSAGEM_AINDA_NAO_CONFIRMADO });
    });
  });

  it('"Já confirmei" com e-mail confirmado vai para o início', async () => {
    servidor.use(http.get(`${URL_API}/v1/sessao`, () => HttpResponse.json(sessaoDeTeste())));
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Já confirmei' }));
    expect(await screen.findByRole('heading', { name: 'Início' })).toBeInTheDocument();
  });

  it('limite de reenvio aparece no aviso; já confirmado vai ao início', async () => {
    let vez = 0;
    servidor.use(
      http.get(`${URL_API}/v1/sessao`, () => HttpResponse.json(semConfirmacao())),
      http.post(`${URL_API}/v1/autenticacao/email/reenviar-confirmacao`, () => {
        vez += 1;
        return vez === 1
          ? HttpResponse.json(
              { detail: 'Você já pediu 3 vezes.', codigo: 'IDENTIDADE_LIMITE_REENVIO' },
              { status: 429 },
            )
          : HttpResponse.json(
              { detail: 'x', codigo: 'IDENTIDADE_EMAIL_JA_CONFIRMADO' },
              { status: 409 },
            );
      }),
    );
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Reenviar e-mail' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Você já pediu 3 vezes.');
    await usuario.click(screen.getByRole('button', { name: 'Reenviar e-mail' }));
    expect(await screen.findByRole('heading', { name: 'Início' })).toBeInTheDocument();
  });

  it('"Sair" encerra a sessão e vai para a entrada', async () => {
    let saiu = false;
    servidor.use(
      http.post(`${URL_API}/v1/autenticacao/sair`, () => {
        saiu = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Sair' }));
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(saiu).toBe(true);
  });

  it('com o e-mail já confirmado, vai direto ao início', async () => {
    montar(sessaoDeTeste());
    expect(await screen.findByRole('heading', { name: 'Início' })).toBeInTheDocument();
  });
});
