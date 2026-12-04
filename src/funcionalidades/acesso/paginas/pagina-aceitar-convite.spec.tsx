import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import type { SessaoAtual } from '@/compartilhado/api/gerado/modelos';
import * as toast from '@/compartilhado/ui/toast';
import { renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import {
  MENSAGEM_CONVITE_INVALIDO,
  MENSAGEM_JA_MEMBRO,
  PaginaAceitarConvite,
} from './pagina-aceitar-convite';

const TOKEN = 'k'.repeat(43);
const CAMINHO = `/convites/aceitar?token=${TOKEN}`;

const convite = (contaExistente = true) => ({
  organizacaoNome: 'Loja Exemplo',
  perfil: 'OPERADOR',
  email: 'ANA@empresa.com.br',
  expiraEm: '2026-12-10T03:00:00.000Z',
  contaExistente,
});

function simular({
  sessao,
  consulta = () => HttpResponse.json(convite()),
  aceite = () => HttpResponse.json(sessaoDeTeste()),
}: {
  sessao: SessaoAtual | null;
  consulta?: () => Response;
  aceite?: () => Response;
}) {
  const chamadas = { aceites: 0, saidas: 0 };
  servidor.use(
    http.get(`${URL_API}/v1/sessao`, () =>
      sessao === null
        ? HttpResponse.json({ detail: 'x' }, { status: 401 })
        : HttpResponse.json(sessao),
    ),
    http.post(`${URL_API}/v1/convites/consultar`, consulta),
    http.post(`${URL_API}/v1/convites/aceitar`, () => {
      chamadas.aceites += 1;
      return aceite();
    }),
    http.post(`${URL_API}/v1/autenticacao/sair`, () => {
      chamadas.saidas += 1;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return chamadas;
}

function montar(caminho = CAMINHO) {
  return renderizar(<PaginaAceitarConvite />, {
    caminho,
    rotasExtras: [
      { path: '/', element: <h1>Início</h1> },
      { path: '/entrar', element: <h1>Entrar</h1> },
    ],
  });
}

describe('PaginaAceitarConvite (RF37 a RF40)', () => {
  it('mostra o convite e, com o mesmo e-mail, aceita e vai ao início', async () => {
    const exibir = vi.spyOn(toast, 'exibirToast');
    const chamadas = simular({ sessao: sessaoDeTeste() });
    const { usuario } = montar();
    expect(await screen.findByText('Operador')).toBeInTheDocument();
    expect(screen.getByText('ANA@empresa.com.br')).toBeInTheDocument();
    expect(screen.getByText('10/12/2026, 00:00')).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Aceitar convite' }));
    await screen.findByRole('heading', { name: 'Início' });
    expect(chamadas.aceites).toBe(1);
    expect(exibir).toHaveBeenCalledWith({
      tom: 'sucesso',
      titulo: 'Agora você faz parte de Loja Exemplo.',
    });
  });

  it('sem sessão e com conta: "Entrar para aceitar" volta ao convite', async () => {
    simular({ sessao: null });
    montar();
    expect(await screen.findByRole('link', { name: 'Entrar para aceitar' })).toHaveAttribute(
      'href',
      `/entrar?voltar=${encodeURIComponent(CAMINHO)}`,
    );
  });

  it('sem sessão e sem conta: "Criar conta" leva o convite ao cadastro', async () => {
    simular({ sessao: null, consulta: () => HttpResponse.json(convite(false)) });
    montar();
    expect(await screen.findByRole('link', { name: 'Criar conta' })).toHaveAttribute(
      'href',
      `/cadastro?convite=${TOKEN}`,
    );
  });

  it('e-mail diferente oferece sair e entrar com outra conta', async () => {
    const outra = sessaoDeTeste();
    outra.usuario.email = 'bruno@empresa.com.br';
    const chamadas = simular({ sessao: outra });
    const { usuario, roteador } = montar();
    expect(await screen.findByText('Este convite é para outro e-mail')).toBeInTheDocument();
    expect(screen.getByText('bruno@empresa.com.br')).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Sair e entrar com outra conta' }));
    await screen.findByRole('heading', { name: 'Entrar' });
    expect(chamadas.saidas).toBe(1);
    expect(roteador.state.location.search).toBe(`?voltar=${encodeURIComponent(CAMINHO)}`);
  });

  it('convite inválido ou sem token mostra o estado vazio', async () => {
    simular({
      sessao: null,
      consulta: () =>
        HttpResponse.json({ detail: 'x', codigo: 'ORGANIZACAO_CONVITE_INVALIDO' }, { status: 400 }),
    });
    montar();
    expect(await screen.findByText(MENSAGEM_CONVITE_INVALIDO)).toBeInTheDocument();
  });

  it('sem token, convite inválido direto', () => {
    simular({ sessao: null });
    montar('/convites/aceitar');
    expect(screen.getByText(MENSAGEM_CONVITE_INVALIDO)).toBeInTheDocument();
  });

  it('já membro avisa com o link para o início; e-mail divergente no aceite também', async () => {
    let vez = 0;
    simular({
      sessao: sessaoDeTeste(),
      aceite: () => {
        vez += 1;
        return HttpResponse.json(
          { detail: 'x', codigo: 'ORGANIZACAO_CONVITE_JA_MEMBRO' },
          { status: 409 },
        );
      },
    });
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Aceitar convite' }));
    expect(await screen.findByText(MENSAGEM_JA_MEMBRO)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir para o início' })).toHaveAttribute('href', '/');
    expect(vez).toBe(1);
  });

  it('erro na consulta que não é de convite aparece no aviso', async () => {
    simular({
      sessao: null,
      consulta: () => HttpResponse.json({ detail: 'Fora do ar.', rastreio: 'r' }, { status: 503 }),
    });
    montar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Fora do ar.');
  });
});
