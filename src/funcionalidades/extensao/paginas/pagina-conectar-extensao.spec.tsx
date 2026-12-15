import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { chaveSessao } from '@/compartilhado/api/sessao';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import {
  MENSAGEM_ABRIR_PELA_EXTENSAO,
  MENSAGEM_AUTORIZADO,
  MENSAGEM_CANCELADO,
  MENSAGEM_RETORNO_INVALIDO,
  PaginaConectarExtensao,
} from './pagina-conectar-extensao';

const ID = 'abcdefghijklmnopabcdefghijklmnop';
const DESAFIO = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
const ESTADO = 'estado-da-extensao-0123456789';
const CODIGO = 'codigo-secreto-de-uso-unico';
const RETORNO = `https://${ID}.chromiumapp.org/conectar?codigo=${CODIGO}&estado=${ESTADO}`;
const CAMINHO = `/extensao/conectar?extensao=${ID}&desafio=${DESAFIO}&estado=${ESTADO}`;

function simular(
  responder: () => Response = () =>
    HttpResponse.json(
      { enderecoRetorno: RETORNO, expiraEm: '2026-12-15T12:01:00.000Z' },
      { status: 201 },
    ),
) {
  const corpos: unknown[] = [];
  servidor.use(
    http.post(`${URL_API}/v1/extensao/autorizacoes`, async ({ request }) => {
      corpos.push(await request.json());
      return responder();
    }),
  );
  return corpos;
}

function abrir(caminho = CAMINHO) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(chaveSessao(), sessaoDeTeste());
  const atribuir = vi.fn();
  vi.stubGlobal('location', { assign: atribuir });
  return { ...renderizar(<PaginaConectarExtensao />, { caminho, cliente }), atribuir };
}

describe('PaginaConectarExtensao (spec 010)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('mostra conta, organização, permissões, duração e os dois avisos, sem chamar a API', () => {
    const corpos = simular();
    abrir();
    for (const texto of [
      'Ana Souza',
      'ana@empresa.com.br',
      'Empresa X',
      'Ver os números com pedido aberto e os códigos recebidos',
      'Comprar, cancelar ou ver seu saldo',
      'Até 7 dias, ou 24 horas sem uso',
      'Só autorize se foi você quem clicou em Conectar na extensão.',
      'Sair do app não desconecta a extensão. Use Sessões para encerrar.',
    ]) {
      expect(screen.getByText(texto)).toBeInTheDocument();
    }
    expect(corpos).toEqual([]);
  });

  it('o foco começa no título: Enter não autoriza; Tab chega aos botões (RNF03)', async () => {
    const corpos = simular();
    const { usuario } = abrir();
    expect(screen.getByRole('heading', { name: 'Conectar a extensão' })).toHaveFocus();
    await usuario.keyboard('{Enter}');
    expect(corpos).toEqual([]);
    await usuario.tab();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
    await usuario.tab();
    expect(screen.getByRole('button', { name: 'Autorizar' })).toHaveFocus();
  });

  it('dois cliques em "Autorizar" fazem uma chamada e navegam uma vez (RF04)', async () => {
    const corpos = simular();
    const { usuario, atribuir } = abrir();
    await usuario.dblClick(screen.getByRole('button', { name: 'Autorizar' }));
    expect(await screen.findByText(MENSAGEM_AUTORIZADO)).toBeInTheDocument();
    expect(corpos).toEqual([{ extensaoId: ID, desafio: DESAFIO, estado: ESTADO }]);
    expect(atribuir.mock.calls).toEqual([[RETORNO]]);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('não deixa código, desafio nem estado no cache, no armazenamento ou no console (RNF01)', async () => {
    const saidas = (['log', 'info', 'warn', 'error', 'debug'] as const).map((metodo) =>
      vi.spyOn(console, metodo).mockImplementation(() => undefined),
    );
    simular();
    const { usuario, cliente } = abrir();
    await usuario.click(screen.getByRole('button', { name: 'Autorizar' }));
    await screen.findByText(MENSAGEM_AUTORIZADO);
    await vi.waitFor(() => {
      expect(cliente.getMutationCache().getAll()).toEqual([]);
    });
    const guardado = JSON.stringify([
      cliente
        .getQueryCache()
        .getAll()
        .map(({ queryKey, state }) => [queryKey, state.data]),
      Object.entries(window.localStorage),
      Object.entries(window.sessionStorage),
      saidas.map((saida) => saida.mock.calls),
    ]);
    for (const segredo of [CODIGO, DESAFIO, ESTADO]) expect(guardado).not.toContain(segredo);
  });

  it('endereço que não é da extensão não navega e mostra o erro (RF05)', async () => {
    simular(() =>
      HttpResponse.json(
        { enderecoRetorno: 'https://exemplo.com/?codigo=x', expiraEm: '2026-12-15T12:01:00.000Z' },
        { status: 201 },
      ),
    );
    const { usuario, atribuir } = abrir();
    await usuario.click(screen.getByRole('button', { name: 'Autorizar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(MENSAGEM_RETORNO_INVALIDO);
    expect(atribuir).not.toHaveBeenCalled();
  });

  it('"Cancelar" avisa que nada foi autorizado, sem chamar a API (RF06)', async () => {
    const corpos = simular();
    const { usuario } = abrir();
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByText(MENSAGEM_CANCELADO)).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
    expect(corpos).toEqual([]);
  });

  it.each(['extensao', 'desafio', 'estado'])(
    'sem `%s`, orienta e não oferece autorizar',
    (nome) => {
      const url = new URL(CAMINHO, 'http://app.test');
      url.searchParams.delete(nome);
      abrir(`${url.pathname}${url.search}`);
      expect(screen.getByText(MENSAGEM_ABRIR_PELA_EXTENSAO)).toBeInTheDocument();
      expect(screen.queryByRole('button')).toBeNull();
    },
  );

  it('extensão não reconhecida mostra o detail e o rastreio, sem nova tentativa (RF08)', async () => {
    simular(() =>
      HttpResponse.json(
        {
          detail: 'Esta extensão não é reconhecida.',
          codigo: 'EXTENSAO_NAO_RECONHECIDA',
          rastreio: 'r-1',
        },
        { status: 403 },
      ),
    );
    const { usuario } = abrir();
    await usuario.click(screen.getByRole('button', { name: 'Autorizar' }));
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Esta extensão não é reconhecida.');
    expect(
      within(alerta).getByRole('button', { name: 'Copiar código de rastreio' }),
    ).toBeInTheDocument();
    expect(alerta).toHaveTextContent('r-1');
    expect(screen.queryByRole('button', { name: /Autorizar|Tentar de novo/ })).toBeNull();
  });

  it('outro erro (429) deixa tentar de novo, e a nova tentativa conecta (RF08)', async () => {
    let chamadas = 0;
    simular(() => {
      chamadas += 1;
      return chamadas === 1
        ? HttpResponse.json(
            { detail: 'Muitas tentativas.', codigo: 'LIMITE_REQUISICOES_EXCEDIDO' },
            { status: 429 },
          )
        : HttpResponse.json(
            { enderecoRetorno: RETORNO, expiraEm: '2026-12-15T12:01:00.000Z' },
            { status: 201 },
          );
    });
    const { usuario, atribuir } = abrir();
    await usuario.click(screen.getByRole('button', { name: 'Autorizar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas.');
    await usuario.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    await vi.waitFor(() => {
      expect(atribuir).toHaveBeenCalledWith(RETORNO);
    });
  });
});
