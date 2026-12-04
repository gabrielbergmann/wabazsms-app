import { screen, waitFor } from '@testing-library/react';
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
import { PaginaEntrar } from './pagina-entrar';

let turnstile: TurnstileFalso;
let corpos: unknown[];

function simular({
  googleHabilitado = false,
  resposta,
}: {
  googleHabilitado?: boolean;
  resposta: () => Response;
}) {
  corpos = [];
  servidor.use(
    http.get(`${URL_API}/v1/autenticacao/opcoes`, () => HttpResponse.json({ googleHabilitado })),
    http.post(`${URL_API}/v1/autenticacao/login`, async ({ request }) => {
      corpos.push(await request.json());
      return resposta();
    }),
  );
}

function montar(caminho = '/entrar?voltar=%2Fpedidos') {
  return renderizar(<PaginaEntrar />, {
    caminho,
    rotasExtras: [
      { path: '/pedidos', element: <h1>Meus pedidos</h1> },
      { path: '/entrar/segundo-fator', element: <h1>Segundo fator</h1> },
    ],
  });
}

async function preencher(usuario: ReturnType<typeof montar>['usuario']) {
  await usuario.type(screen.getByLabelText(/E-mail/), 'ana@empresa.com.br');
  await usuario.type(screen.getByLabelText(/^Senha/), 'senha-certa-123');
  await screen.findByRole('button', { name: 'Entrar' });
}

describe('PaginaEntrar', () => {
  beforeEach(() => {
    turnstile = instalarTurnstileFalso();
  });
  afterEach(() => {
    removerTurnstileFalso();
  });

  it('sem token o botão fica desabilitado com o texto do RF06', async () => {
    removerTurnstileFalso();
    turnstile = instalarTurnstileFalso({ automatico: false });
    simular({ resposta: () => HttpResponse.json({ resultado: 'AUTENTICADO' }) });
    montar();
    const botao = screen.getByRole('button', { name: 'Conclua a verificação de segurança' });
    expect(botao).toBeDisabled();
    await waitFor(() => {
      expect(turnstile.widgets.size).toBe(1);
    });
  });

  it('autenticado vai para o voltar, com o token no corpo', async () => {
    simular({ resposta: () => HttpResponse.json({ resultado: 'AUTENTICADO' }) });
    const { usuario, roteador } = montar();
    await preencher(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('heading', { name: 'Meus pedidos' })).toBeInTheDocument();
    expect(roteador.state.location.pathname).toBe('/pedidos');
    expect(corpos).toEqual([
      {
        email: 'ana@empresa.com.br',
        senha: 'senha-certa-123',
        tokenTurnstile: TOKEN_TURNSTILE_TESTE,
      },
    ]);
    expect(turnstile.reinicios).toBe(1);
  });

  it('segundo fator exigido leva à verificação mantendo o voltar', async () => {
    simular({ resposta: () => HttpResponse.json({ resultado: 'SEGUNDO_FATOR_EXIGIDO' }) });
    const { usuario, roteador } = montar();
    await preencher(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }));
    await screen.findByRole('heading', { name: 'Segundo fator' });
    expect(roteador.state.location.search).toBe('?voltar=%2Fpedidos');
  });

  it('credencial errada mostra o detail, limpa e foca a senha (RF18)', async () => {
    simular({
      resposta: () =>
        HttpResponse.json(
          {
            detail: 'E-mail ou senha incorretos.',
            codigo: 'IDENTIDADE_CREDENCIAIS_INVALIDAS',
            rastreio: 'r-9',
          },
          { status: 401 },
        ),
    });
    const { usuario } = montar();
    await preencher(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.');
    const senha = screen.getByLabelText(/^Senha/);
    expect(senha).toHaveValue('');
    expect(senha).toHaveFocus();
  });

  it('conta bloqueada leva o foco ao aviso', async () => {
    simular({
      resposta: () =>
        HttpResponse.json(
          { detail: 'Conta bloqueada.', codigo: 'IDENTIDADE_USUARIO_BLOQUEADO' },
          { status: 403 },
        ),
    });
    const { usuario } = montar();
    await preencher(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }));
    const aviso = await screen.findByRole('alert');
    await waitFor(() => {
      expect(aviso.parentElement).toHaveFocus();
    });
  });

  it('erros[] do 400 vão para os campos', async () => {
    simular({
      resposta: () =>
        HttpResponse.json(
          {
            detail: 'Dados inválidos.',
            codigo: 'VALIDACAO',
            erros: [{ campo: 'email', mensagem: 'E-mail muito longo.' }],
          },
          { status: 400 },
        ),
    });
    const { usuario } = montar();
    await preencher(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('E-mail muito longo.')).toBeInTheDocument();
  });

  it('valida no navegador antes de enviar', async () => {
    simular({ resposta: () => HttpResponse.json({ resultado: 'AUTENTICADO' }) });
    const { usuario } = montar();
    await screen.findByRole('button', { name: 'Entrar' });
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText(/Informe um e-mail válido/)).toBeInTheDocument();
    expect(corpos).toEqual([]);
  });

  it('erro do Google vem traduzido e o botão do Google aparece habilitado (RF19, RF20)', async () => {
    simular({ googleHabilitado: true, resposta: () => HttpResponse.json({}) });
    montar('/entrar?erro=GOOGLE_FALHOU&voltar=%2Fcarteira');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível entrar com o Google. Tente de novo.',
    );
    expect(await screen.findByRole('button', { name: 'Continuar com Google' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Criar conta' })).toHaveAttribute(
      'href',
      '/cadastro?voltar=%2Fcarteira',
    );
  });

  it('sem Google habilitado o botão não existe', async () => {
    simular({ resposta: () => HttpResponse.json({}) });
    montar();
    await screen.findByRole('button', { name: 'Entrar' });
    expect(screen.queryByRole('button', { name: 'Continuar com Google' })).toBeNull();
  });
});
