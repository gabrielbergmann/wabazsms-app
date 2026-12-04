import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import { renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import {
  instalarTurnstileFalso,
  removerTurnstileFalso,
  TOKEN_TURNSTILE_TESTE,
} from '@/testes/turnstile-falso';
import { MENSAGEM_CONVITE_INVALIDO_CADASTRO, PaginaCadastro } from './pagina-cadastro';

const TOKEN_CONVITE = 'c'.repeat(43);

function simular(resposta: () => Response, convite?: () => Response) {
  const corpos: unknown[] = [];
  servidor.use(
    http.get(`${URL_API}/v1/autenticacao/opcoes`, () =>
      HttpResponse.json({ googleHabilitado: false }),
    ),
    http.post(`${URL_API}/v1/autenticacao/cadastro`, async ({ request }) => {
      corpos.push(await request.json());
      return resposta();
    }),
    ...(convite === undefined ? [] : [http.post(`${URL_API}/v1/convites/consultar`, convite)]),
  );
  return corpos;
}

function montar(caminho = '/cadastro') {
  return renderizar(<PaginaCadastro />, {
    caminho,
    rotasExtras: [
      { path: '/confirmar-email', element: <h1>Confirme seu e-mail</h1> },
      { path: '/', element: <h1>Início</h1> },
    ],
  });
}

async function preencher(usuario: ReturnType<typeof montar>['usuario'], email = true) {
  await usuario.type(screen.getByLabelText(/^Nome/), 'Ana Souza');
  if (email) await usuario.type(screen.getByLabelText(/^E-mail/), 'ana@empresa.com.br');
  await usuario.type(screen.getByLabelText(/^Senha/), 'uma senha bem longa');
  await usuario.type(screen.getByLabelText(/CPF ou CNPJ/), '52998224725');
  await screen.findByRole('button', { name: 'Criar conta' });
}

describe('PaginaCadastro', () => {
  beforeEach(() => {
    instalarTurnstileFalso();
  });
  afterEach(() => {
    removerTurnstileFalso();
  });

  it('cria a conta, grava a sessão e vai confirmar o e-mail (RF10)', async () => {
    const sessao = sessaoDeTeste();
    sessao.usuario.emailConfirmado = false;
    const corpos = simular(() => HttpResponse.json(sessao, { status: 201 }));
    const { usuario, roteador, cliente } = montar();
    await preencher(usuario);
    expect(screen.getByLabelText(/CPF ou CNPJ/)).toHaveValue('529.982.247-25');
    await usuario.click(screen.getByRole('button', { name: 'Criar conta' }));
    await screen.findByRole('heading', { name: 'Confirme seu e-mail' });
    expect(roteador.state.location.pathname).toBe('/confirmar-email');
    expect(cliente.getQueryData(getObterSessaoAtualQueryKey())).toEqual(sessao);
    expect(corpos).toEqual([
      {
        nome: 'Ana Souza',
        email: 'ana@empresa.com.br',
        senha: 'uma senha bem longa',
        documento: '529.982.247-25',
        tokenTurnstile: TOKEN_TURNSTILE_TESTE,
      },
    ]);
  });

  it('e-mail já cadastrado mostra o erro no campo com Entrar e Esqueci (RF11)', async () => {
    simular(() =>
      HttpResponse.json(
        { detail: 'Este e-mail já tem conta.', codigo: 'IDENTIDADE_EMAIL_JA_CADASTRADO' },
        { status: 409 },
      ),
    );
    const { usuario } = montar();
    await preencher(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(await screen.findByText('Este e-mail já tem conta.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^E-mail/)).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Esqueci minha senha' })).toHaveAttribute(
      'href',
      '/esqueci-senha',
    );
  });

  it('robô não confirmado mostra o detail; erros[] vão para os campos', async () => {
    let vez = 0;
    simular(() => {
      vez += 1;
      return vez === 1
        ? HttpResponse.json(
            {
              detail: 'Confirme que você não é um robô.',
              codigo: 'IDENTIDADE_ROBO_NAO_CONFIRMADO',
            },
            { status: 403 },
          )
        : HttpResponse.json(
            {
              detail: 'Dados inválidos.',
              codigo: 'VALIDACAO',
              erros: [{ campo: 'documento', mensagem: 'Documento recusado.' }],
            },
            { status: 400 },
          );
    });
    const { usuario } = montar();
    await preencher(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Confirme que você não é um robô.');
    await usuario.click(await screen.findByRole('button', { name: 'Criar conta' }));
    expect(await screen.findByText('Documento recusado.')).toBeInTheDocument();
  });

  it('com convite válido mostra a organização, trava o e-mail e envia o token (RF12)', async () => {
    const sessao = sessaoDeTeste();
    const corpos = simular(
      () => HttpResponse.json(sessao, { status: 201 }),
      () =>
        HttpResponse.json({
          organizacaoNome: 'Loja Exemplo',
          perfil: 'OPERADOR',
          email: 'ana@empresa.com.br',
          expiraEm: '2026-12-10T03:00:00.000Z',
          contaExistente: false,
        }),
    );
    const { usuario } = montar(`/cadastro?convite=${TOKEN_CONVITE}`);
    const aviso = await screen.findByText('Convite para Loja Exemplo');
    expect(
      within(aviso.closest('[role="status"]') ?? document.body).getByText(/Operador/),
    ).toBeInTheDocument();
    const email = screen.getByLabelText(/^E-mail/);
    await vi.waitFor(() => {
      expect(email).toHaveValue('ana@empresa.com.br');
    });
    expect(email).toHaveAttribute('readonly');
    await preencher(usuario, false);
    await usuario.click(screen.getByRole('button', { name: 'Criar conta' }));
    await screen.findByRole('heading', { name: 'Início' });
    expect(corpos[0]).toMatchObject({ tokenConvite: TOKEN_CONVITE });
  });

  it('convite inválido avisa e segue como cadastro comum', async () => {
    const corpos = simular(
      () => HttpResponse.json(sessaoDeTeste(), { status: 201 }),
      () =>
        HttpResponse.json({ detail: 'x', codigo: 'ORGANIZACAO_CONVITE_INVALIDO' }, { status: 400 }),
    );
    const { usuario } = montar(`/cadastro?convite=${TOKEN_CONVITE}`);
    expect(await screen.findByText(MENSAGEM_CONVITE_INVALIDO_CADASTRO)).toBeInTheDocument();
    await preencher(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Criar conta' }));
    await screen.findByRole('heading', { name: 'Início' });
    expect(corpos[0]).not.toHaveProperty('tokenConvite');
  });
});
