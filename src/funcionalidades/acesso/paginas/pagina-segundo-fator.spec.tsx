import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { MENSAGEM_DESAFIO_EXPIRADO, PaginaSegundoFator } from './pagina-segundo-fator';

function simular(resposta: () => Response) {
  const corpos: unknown[] = [];
  servidor.use(
    http.post(`${URL_API}/v1/autenticacao/segundo-fator`, async ({ request }) => {
      corpos.push(await request.json());
      return resposta();
    }),
  );
  return corpos;
}

function montar() {
  return renderizar(<PaginaSegundoFator />, {
    caminho: '/entrar/segundo-fator?voltar=%2Fpedidos',
    rotasExtras: [
      { path: '/pedidos', element: <h1>Meus pedidos</h1> },
      { path: '/carteira', element: <h1>Carteira</h1> },
      { path: '/entrar', element: <h1>Entrar</h1> },
    ],
  });
}

describe('PaginaSegundoFator', () => {
  it('código do aplicativo conclui a entrada e vai para o voltar', async () => {
    const corpos = simular(() => HttpResponse.json({ resultado: 'AUTENTICADO', retorno: null }));
    const { usuario, roteador } = montar();
    const campo = screen.getByLabelText(/Código do aplicativo/);
    expect(campo).toHaveAttribute('inputmode', 'numeric');
    expect(campo).toHaveAttribute('autocomplete', 'one-time-code');
    await usuario.type(campo, '123456');
    await usuario.click(screen.getByRole('button', { name: 'Verificar e entrar' }));
    await screen.findByRole('heading', { name: 'Meus pedidos' });
    expect(roteador.state.location.pathname).toBe('/pedidos');
    expect(corpos).toEqual([{ codigo: '123456' }]);
  });

  it('código de recuperação vai em maiúsculas; o retorno do Google tem prioridade', async () => {
    const corpos = simular(() =>
      HttpResponse.json({ resultado: 'AUTENTICADO', retorno: '/carteira' }),
    );
    const { usuario } = montar();
    await usuario.click(screen.getByRole('button', { name: 'Código de recuperação' }));
    const campo = screen.getByLabelText(/Código de recuperação/, { selector: 'input' });
    expect(campo).toHaveFocus();
    await usuario.type(campo, 'abcde-fghij');
    await usuario.click(screen.getByRole('button', { name: 'Verificar e entrar' }));
    await screen.findByRole('heading', { name: 'Carteira' });
    expect(corpos).toEqual([{ codigoRecuperacao: 'ABCDE-FGHIJ' }]);
  });

  it('código errado mostra o detail no campo, limpo e focado (RF24)', async () => {
    simular(() =>
      HttpResponse.json(
        { detail: 'Código inválido.', codigo: 'IDENTIDADE_CODIGO_2FA_INVALIDO' },
        { status: 401 },
      ),
    );
    const { usuario } = montar();
    await usuario.type(screen.getByLabelText(/Código do aplicativo/), '000000');
    await usuario.click(screen.getByRole('button', { name: 'Verificar e entrar' }));
    expect(await screen.findByText('Código inválido.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Código do aplicativo/)).toHaveValue('');
    expect(screen.getByLabelText(/Código do aplicativo/)).toHaveFocus();
  });

  it('desafio vencido volta à entrada com o voltar e avisa', async () => {
    simular(() =>
      HttpResponse.json({ detail: 'x', codigo: 'IDENTIDADE_DESAFIO_INVALIDO' }, { status: 401 }),
    );
    const { usuario, roteador } = montar();
    await usuario.type(screen.getByLabelText(/Código do aplicativo/), '000000');
    await usuario.click(screen.getByRole('button', { name: 'Verificar e entrar' }));
    await screen.findByRole('heading', { name: 'Entrar' });
    expect(roteador.state.location.search).toBe('?voltar=%2Fpedidos');
    expect(MENSAGEM_DESAFIO_EXPIRADO).toBe('A verificação expirou. Entre de novo.');
  });

  it('outro erro aparece no aviso; formato errado nem chega à API', async () => {
    const corpos = simular(() =>
      HttpResponse.json({ detail: 'Muitas tentativas.', codigo: 'LIMITE' }, { status: 429 }),
    );
    const { usuario } = montar();
    await usuario.type(screen.getByLabelText(/Código do aplicativo/), '12');
    await usuario.click(screen.getByRole('button', { name: 'Verificar e entrar' }));
    expect(await screen.findByText(/Informe os 6 números/)).toBeInTheDocument();
    expect(corpos).toEqual([]);
    await usuario.type(screen.getByLabelText(/Código do aplicativo/), '3456');
    await usuario.click(screen.getByRole('button', { name: 'Verificar e entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas.');
  });
});
