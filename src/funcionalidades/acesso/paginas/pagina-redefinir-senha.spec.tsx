import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import * as toast from '@/compartilhado/ui/toast';
import { renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import {
  MENSAGEM_LINK_REDEFINICAO_INVALIDO,
  MENSAGEM_SENHA_ALTERADA,
  PaginaRedefinirSenha,
} from './pagina-redefinir-senha';

const TOKEN = 'r'.repeat(43);

function montar(caminho = `/redefinir-senha?token=${TOKEN}`) {
  return renderizar(<PaginaRedefinirSenha />, {
    caminho,
    rotasExtras: [{ path: '/entrar', element: <h1>Entrar</h1> }],
  });
}

async function preencher(
  usuario: ReturnType<typeof montar>['usuario'],
  confirmacao = 'uma senha bem longa',
) {
  await usuario.type(screen.getByLabelText(/^Nova senha/), 'uma senha bem longa');
  await usuario.type(screen.getByLabelText(/Repita a nova senha/), confirmacao);
  await usuario.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
}

describe('PaginaRedefinirSenha (RF26, RF27)', () => {
  it('sem token mostra o link inválido com "Pedir novo link"', () => {
    montar('/redefinir-senha');
    expect(screen.getByText(MENSAGEM_LINK_REDEFINICAO_INVALIDO)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pedir novo link' })).toHaveAttribute(
      'href',
      '/esqueci-senha',
    );
  });

  it('senhas diferentes não vão à API', async () => {
    const { usuario } = montar();
    await preencher(usuario, 'outra senha longa');
    expect(await screen.findByText('As senhas não conferem.')).toBeInTheDocument();
  });

  it('204 limpa o cache, vai para a entrada e avisa', async () => {
    const exibir = vi.spyOn(toast, 'exibirToast');
    const corpos: unknown[] = [];
    servidor.use(
      http.post(`${URL_API}/v1/autenticacao/senha/redefinir`, async ({ request }) => {
        corpos.push(await request.json());
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { usuario, cliente } = montar();
    cliente.setQueryData(['/v1/pedidos'], 1);
    await preencher(usuario);
    await screen.findByRole('heading', { name: 'Entrar' });
    expect(cliente.getQueryData(['/v1/pedidos'])).toBeUndefined();
    expect(corpos).toEqual([{ token: TOKEN, novaSenha: 'uma senha bem longa' }]);
    expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_SENHA_ALTERADA });
  });

  it('token recusado pela API vira link inválido', async () => {
    servidor.use(
      http.post(`${URL_API}/v1/autenticacao/senha/redefinir`, () =>
        HttpResponse.json({ detail: 'x', codigo: 'IDENTIDADE_TOKEN_INVALIDO' }, { status: 400 }),
      ),
    );
    const { usuario } = montar();
    await preencher(usuario);
    expect(await screen.findByText(MENSAGEM_LINK_REDEFINICAO_INVALIDO)).toBeInTheDocument();
  });

  it('erro de novaSenha vai para o campo; outro erro, para o aviso', async () => {
    let vez = 0;
    servidor.use(
      http.post(`${URL_API}/v1/autenticacao/senha/redefinir`, () => {
        vez += 1;
        return vez === 1
          ? HttpResponse.json(
              {
                detail: 'x',
                codigo: 'VALIDACAO',
                erros: [{ campo: 'novaSenha', mensagem: 'A senha não pode ser o e-mail.' }],
              },
              { status: 400 },
            )
          : HttpResponse.json({ detail: 'Muitas tentativas.' }, { status: 429 });
      }),
    );
    const { usuario } = montar();
    await preencher(usuario);
    expect(await screen.findByText('A senha não pode ser o e-mail.')).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas.');
  });
});
