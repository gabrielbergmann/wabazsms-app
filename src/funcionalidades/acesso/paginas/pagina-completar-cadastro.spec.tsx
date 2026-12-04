import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaCompletarCadastro } from './pagina-completar-cadastro';

function incompleta() {
  const sessao = sessaoDeTeste();
  sessao.usuario.cadastroCompleto = false;
  return sessao;
}

function montar(sessao = incompleta()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<PaginaCompletarCadastro />, {
    caminho: '/completar-cadastro',
    cliente,
    rotasExtras: [{ path: '/', element: <h1>Início</h1> }],
  });
}

describe('PaginaCompletarCadastro (RF28)', () => {
  it('envia o documento, grava a sessão e vai ao início', async () => {
    const corpos: unknown[] = [];
    servidor.use(
      http.post(`${URL_API}/v1/conta/completar-cadastro`, async ({ request }) => {
        corpos.push(await request.json());
        return HttpResponse.json(sessaoDeTeste());
      }),
    );
    const { usuario, cliente } = montar();
    await usuario.type(await screen.findByLabelText(/CPF ou CNPJ/), '11222333000181');
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    await screen.findByRole('heading', { name: 'Início' });
    expect(corpos).toEqual([{ documento: '11.222.333/0001-81' }]);
    expect(cliente.getQueryData(getObterSessaoAtualQueryKey())).toEqual(sessaoDeTeste());
  });

  it('documento com dígito errado não vai à API', async () => {
    const { usuario } = montar();
    await usuario.type(await screen.findByLabelText(/CPF ou CNPJ/), '11111111111');
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(await screen.findByText(/os dígitos não batem/)).toBeInTheDocument();
  });

  it('cadastro já completo na API recarrega a sessão e vai ao início', async () => {
    servidor.use(
      http.post(`${URL_API}/v1/conta/completar-cadastro`, () =>
        HttpResponse.json(
          { detail: 'x', codigo: 'IDENTIDADE_CADASTRO_JA_COMPLETO' },
          { status: 409 },
        ),
      ),
      http.get(`${URL_API}/v1/sessao`, () => HttpResponse.json(sessaoDeTeste())),
    );
    const { usuario } = montar();
    await usuario.type(await screen.findByLabelText(/CPF ou CNPJ/), '52998224725');
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(await screen.findByRole('heading', { name: 'Início' })).toBeInTheDocument();
  });

  it('erro de campo e erro geral', async () => {
    let vez = 0;
    servidor.use(
      http.post(`${URL_API}/v1/conta/completar-cadastro`, () => {
        vez += 1;
        return vez === 1
          ? HttpResponse.json(
              {
                detail: 'x',
                codigo: 'VALIDACAO',
                erros: [{ campo: 'documento', mensagem: 'Documento já usado.' }],
              },
              { status: 400 },
            )
          : HttpResponse.json({ detail: 'Falhou.', rastreio: 'r-3' }, { status: 500 });
      }),
    );
    const { usuario } = montar();
    await usuario.type(await screen.findByLabelText(/CPF ou CNPJ/), '52998224725');
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(await screen.findByText('Documento já usado.')).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Falhou.');
  });

  it('cadastro já completo leva ao início sem mostrar o formulário', async () => {
    montar(sessaoDeTeste());
    expect(await screen.findByRole('heading', { name: 'Início' })).toBeInTheDocument();
  });
});
