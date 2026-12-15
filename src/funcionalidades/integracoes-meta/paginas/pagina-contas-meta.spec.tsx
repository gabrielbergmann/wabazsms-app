import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type {
  BmMeta,
  ConectarBmsEntrada,
  ConexaoMeta,
  ConfiguracaoMeta,
} from '@/compartilhado/api/gerado/modelos';
import * as toast from '@/compartilhado/ui/toast';
import {
  bmDeTeste,
  CONFIGURACAO_META_ATIVA,
  CONFIGURACAO_META_DESATIVADA,
  ID_BM,
  wabaDeTeste,
} from '@/testes/meta';
import {
  criarClienteTeste,
  organizacaoDeTeste,
  PERMISSOES_POR_PERFIL,
  renderizar,
  sessaoDeTeste,
} from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { ESPERA_SINCRONIZACAO_MS, MENSAGEM_SINCRONIZACAO } from '../hooks/use-sincronizar-bm';
import { AVISO_REAUTORIZAR } from '../componentes/cartao-bm';
import { TEXTO_META_DESATIVADA } from '../componentes/aviso-meta-desativada';
import { MENSAGEM_NAO_CONCLUIDA } from '../hooks/use-conexao-meta';
import {
  CAMINHO_SEGUNDO_FATOR_META,
  PaginaContasMeta,
  TEXTO_CONECTANDO,
  TEXTO_EXIGE_SEGUNDO_FATOR,
} from './pagina-contas-meta';

const CODIGO = 'CODIGO-DA-META-QUE-NAO-PODE-VAZAR';
const ESTADO = 'STATE-DA-META-QUE-NAO-PODE-FICAR';
const TELA = '/integracoes/contas-meta';
const RETORNO = `${TELA}?code=${CODIGO}&state=${ESTADO}`;
const URL_LOGIN = `https://www.facebook.com/v27.0/dialog/oauth?client_id=1&state=${ESTADO}`;
const CONEXAO: ConexaoMeta = {
  conexoes: [{ bm: bmDeTeste(), wabas: [wabaDeTeste()], reautorizada: false, contasLidas: true }],
  contasIgnoradas: 0,
};
const AVISO_DESCONEXAO =
  'Para revogar o acesso por completo, remova o app nas configurações do negócio na Meta.';

function problema(status: number, codigo: string, detail: string) {
  return HttpResponse.json(
    { detail, codigo, rastreio: 'r-meta' },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

type Responder = () => Response | Promise<Response> | undefined;

function simular({
  configuracao = CONFIGURACAO_META_ATIVA,
  bms = [bmDeTeste()],
  urlLogin = URL_LOGIN,
  iniciar,
  conectar,
  desconectar,
}: {
  configuracao?: ConfiguracaoMeta;
  bms?: BmMeta[];
  urlLogin?: string;
  iniciar?: Responder;
  conectar?: Responder;
  desconectar?: Responder;
} = {}) {
  const chamadas = {
    listas: 0,
    inicios: 0,
    conexoes: [] as ConectarBmsEntrada[],
    sincronizacoes: [] as string[],
    desconexoes: [] as string[],
  };
  servidor.use(
    http.get(`${URL_API}/v1/meta/configuracao`, () => HttpResponse.json(configuracao)),
    http.get(`${URL_API}/v1/meta/bms`, () => {
      chamadas.listas += 1;
      return HttpResponse.json({ itens: bms });
    }),
    http.post(`${URL_API}/v1/meta/conexoes/inicio`, () => {
      chamadas.inicios += 1;
      return iniciar?.() ?? HttpResponse.json({ url: urlLogin }, { status: 201 });
    }),
    http.post(`${URL_API}/v1/meta/conexoes`, async ({ request }) => {
      chamadas.conexoes.push((await request.json()) as ConectarBmsEntrada);
      return (await conectar?.()) ?? HttpResponse.json(CONEXAO, { status: 201 });
    }),
    http.post(`${URL_API}/v1/meta/bms/:id/sincronizar`, ({ params }) => {
      chamadas.sincronizacoes.push(String(params.id));
      return HttpResponse.json(
        { sincronizacaoSolicitadaEm: '2026-12-03T15:00:00.000Z' },
        { status: 202 },
      );
    }),
    http.delete(`${URL_API}/v1/meta/bms/:id`, ({ params }) => {
      chamadas.desconexoes.push(String(params.id));
      const forcada = desconectar?.();
      if (forcada !== undefined) return forcada;
      return HttpResponse.json({
        desconectadaEm: '2026-12-03T15:00:00.000Z',
        aviso: AVISO_DESCONEXAO,
      });
    }),
  );
  return chamadas;
}

function montar(sessao = sessaoDeTeste(), caminho = TELA) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(
    <StrictMode>
      <PaginaContasMeta />
    </StrictMode>,
    { caminho, cliente },
  );
}

const SESSAO_OPERADOR = sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste('OPERADOR') });

function textoDosCaches(cliente: ReturnType<typeof criarClienteTeste>): string {
  return JSON.stringify([
    cliente
      .getQueryCache()
      .getAll()
      .map((consulta) => consulta.state.data),
    cliente
      .getMutationCache()
      .getAll()
      .map((mutacao) => [mutacao.state.data, mutacao.state.variables]),
  ]);
}

const irPara = vi.fn();

beforeEach(() => {
  irPara.mockReset();
  vi.stubGlobal('location', { assign: irPara });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('PaginaContasMeta, configuração e botão (RF01, RF02, RNF01)', () => {
  it('(RF01) desativada: aviso, botão desabilitado e sem ler as BMs', async () => {
    const chamadas = simular({ configuracao: CONFIGURACAO_META_DESATIVADA });
    montar();
    expect(await screen.findByText(TEXTO_META_DESATIVADA)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Conectar conta Meta' })).toBeDisabled();
    expect(screen.getByText('Nenhuma conta conectada')).toBeInTheDocument();
    expect(document.querySelectorAll('script[src*="connect.facebook.net"]')).toHaveLength(0);
    expect(chamadas.listas).toBe(0);
  });

  it('(RF02) Operador não vê "Conectar conta Meta", mas vê as BMs', async () => {
    simular();
    montar(SESSAO_OPERADOR);
    expect(await screen.findByText('Loja Exemplo BM')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Conectar conta Meta' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Desconectar/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Sincronizar Loja Exemplo BM' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Adicionar WABA em Loja Exemplo BM' })).toBeEnabled();
  });

  it('(RF14c) "Adicionar WABA" no cartão; "Contas Meta" nos passos fecha a janela', async () => {
    simular();
    montar();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Adicionar WABA em Loja Exemplo BM' }),
    );
    const janela = await screen.findByRole('dialog', { name: 'Adicionar WABA' });
    await userEvent.click(within(janela).getByRole('link', { name: 'Contas Meta' }));
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('(RF02) Admin sem a 2FA vê o botão desabilitado e o link para ativá-la', async () => {
    simular();
    const semDoisFatores = sessaoDeTeste(
      {},
      {
        exigeSegundoFator: true,
        permissoes: PERMISSOES_POR_PERFIL.ADMIN.filter((item) => item !== 'meta:gerenciar'),
      },
    );
    montar(semDoisFatores);
    expect(await screen.findByText(TEXTO_EXIGE_SEGUNDO_FATOR)).toBeInTheDocument();
    expect(await screen.findByText('Loja Exemplo BM')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Conectar conta Meta' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Ativar verificação em duas etapas' })).toHaveAttribute(
      'href',
      CAMINHO_SEGUNDO_FATOR_META,
    );
    expect(CAMINHO_SEGUNDO_FATOR_META).toBe(
      '/conta/seguranca?obrigatoria=1&voltar=%2Fintegracoes%2Fcontas-meta',
    );
  });

  it('configuração com erro mostra o aviso da API', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/meta/configuracao`, () =>
        problema(500, 'ERRO_INTERNO', 'Algo deu errado do nosso lado.'),
      ),
    );
    montar();
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo deu errado do nosso lado.');
  });
});

describe('PaginaContasMeta, conexão pelo login da Meta (RF03 a RF08)', () => {
  it('(RF03) o clique pede a URL à API e leva a página para a Meta', async () => {
    const chamadas = simular();
    const { usuario } = montar();
    const botao = await screen.findByRole('button', { name: 'Conectar conta Meta' });
    await vi.waitFor(() => {
      expect(botao).toBeEnabled();
    });
    await usuario.click(botao);
    await vi.waitFor(() => {
      expect(irPara).toHaveBeenCalledExactlyOnceWith(URL_LOGIN);
    });
    expect(chamadas.inicios).toBe(1);
    expect(chamadas.conexoes).toEqual([]);
    expect(botao).toBeDisabled();

    // "Voltar" na página da Meta restaura a tela: o botão volta a funcionar.
    act(() => {
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    });
    expect(botao).toBeEnabled();
  });

  it('(RF04) URL que não é da Meta não é aberta', async () => {
    simular({ urlLogin: 'https://evil.example/dialog/oauth' });
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    const botao = await screen.findByRole('button', { name: 'Conectar conta Meta' });
    await vi.waitFor(() => {
      expect(botao).toBeEnabled();
    });
    await usuario.click(botao);
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({ tom: 'erro', titulo: MENSAGEM_NAO_CONCLUIDA });
    });
    expect(irPara).not.toHaveBeenCalled();
    expect(botao).toBeEnabled();
  });

  it('(RF07) recusa da API no início aparece num aviso', async () => {
    simular({
      iniciar: () => problema(503, 'META_INTEGRACAO_DESATIVADA', 'A integração está desativada.'),
    });
    const { usuario } = montar();
    const botao = await screen.findByRole('button', { name: 'Conectar conta Meta' });
    await vi.waitFor(() => {
      expect(botao).toBeEnabled();
    });
    await usuario.click(botao);
    expect(await screen.findByRole('alert')).toHaveTextContent('A integração está desativada.');
    expect(irPara).not.toHaveBeenCalled();
  });

  it('(RF05, RF06, RF08) na volta, limpa a URL e envia o código uma vez só', async () => {
    let responder: (resposta: Response) => void = () => undefined;
    const resposta = new Promise<Response>((resolver) => {
      responder = resolver;
    });
    const chamadas = simular({ conectar: () => resposta });
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { roteador, cliente } = montar(sessaoDeTeste(), RETORNO);
    expect(await screen.findByText(TEXTO_CONECTANDO)).toBeInTheDocument();
    expect(roteador.state.location).toMatchObject({ pathname: TELA, search: '', hash: '' });
    expect(screen.getByRole('button', { name: 'Conectar conta Meta' })).toBeDisabled();
    responder(HttpResponse.json(CONEXAO, { status: 201 }));
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: 'Conta Meta conectada.' });
      expect(screen.queryByText(TEXTO_CONECTANDO)).toBeNull();
    });
    expect(chamadas.conexoes).toEqual([{ codigo: CODIGO, estado: ESTADO }]);
    expect(exibir).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Loja Exemplo BM')).toBeInTheDocument();

    const guardado = JSON.stringify([
      Object.entries(window.localStorage),
      Object.entries(window.sessionStorage),
      roteador.state.location,
    ]);
    for (const segredo of [CODIGO, ESTADO]) {
      expect(guardado).not.toContain(segredo);
      expect(textoDosCaches(cliente)).not.toContain(segredo);
    }
  });

  it('(RF06) várias BMs: conta quantas entraram e avisa o que ficou de fora', async () => {
    simular({
      conectar: () =>
        HttpResponse.json({
          conexoes: [
            ...CONEXAO.conexoes,
            { ...CONEXAO.conexoes[0], bm: bmDeTeste({ nome: 'Segunda' }), contasLidas: false },
          ],
          contasIgnoradas: 1,
        }),
    });
    const exibir = vi.spyOn(toast, 'exibirToast');
    montar(sessaoDeTeste(), RETORNO);
    expect(await screen.findByText(/^1 conta do WhatsApp que você marcou/)).toBeInTheDocument();
    expect(screen.getByText(/não deixou ler .* de: Segunda\./)).toBeInTheDocument();
    expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: '2 contas Meta conectadas.' });
  });

  it('(RF07) cancelou na Meta: limpa a URL, avisa e não chama a API', async () => {
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { roteador } = montar(sessaoDeTeste(), `${TELA}?error=access_denied&state=${ESTADO}`);
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledExactlyOnceWith({
        tom: 'erro',
        titulo: MENSAGEM_NAO_CONCLUIDA,
      });
    });
    expect(roteador.state.location.search).toBe('');
    expect(chamadas.conexoes).toEqual([]);
  });

  it('(RF07) META_CONEXAO_EXPIRADA aparece num aviso com o rastreio', async () => {
    simular({
      conectar: () => problema(422, 'META_CONEXAO_EXPIRADA', 'A conexão com a Meta expirou.'),
    });
    montar(sessaoDeTeste(), RETORNO);
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('A conexão com a Meta expirou.');
    expect(aviso).toHaveTextContent('r-meta');
  });
});

describe('PaginaContasMeta, BMs (RF09 a RF12)', () => {
  it('(RF09) sem BMs mostra "Nenhuma conta conectada"', async () => {
    simular({ bms: [] });
    montar();
    expect(await screen.findByText('Nenhuma conta conectada')).toBeInTheDocument();
  });

  it('(RF09) cada cartão mostra nome, ID, status em texto, datas e o erro de sincronização', async () => {
    simular({
      bms: [
        bmDeTeste({ erroSincronizacao: 'A Meta não respondeu. Tentamos de novo em instantes.' }),
        bmDeTeste({
          id: 'b-2',
          nome: null,
          metaBmId: '999',
          ultimaSincronizacaoEm: null,
          limiteMensagens: null,
          maxNumeros: null,
        }),
      ],
    });
    montar();
    const cartao = (await screen.findByText('Loja Exemplo BM')).closest('section')!;
    expect(cartao).toHaveTextContent('ID 111111111111111');
    expect(cartao).toHaveTextContent('Conectada');
    expect(cartao).toHaveTextContent('03/12/2026, 12:00');
    expect(cartao).toHaveTextContent('2 mil conversas por dia');
    expect(cartao).toHaveTextContent('A Meta não respondeu.');
    const semNome = screen.getByText('BM 999').closest('section')!;
    expect(semNome).toHaveTextContent('Ainda não sincronizada');
    expect(within(semNome).getByRole('link', { name: /Ver WABAs e números/ })).toHaveAttribute(
      'href',
      '/integracoes/bms/b-2',
    );
  });

  it('(RF10) BM que exige reautorização avisa e oferece "Reautorizar" ao Admin', async () => {
    const chamadas = simular({ bms: [bmDeTeste({ status: 'EXIGE_REAUTORIZACAO' })] });
    const { usuario } = montar();
    expect(await screen.findByText(AVISO_REAUTORIZAR)).toBeInTheDocument();
    expect(screen.getByText('Exige reautorização', { selector: 'span' })).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Reautorizar' }));
    await vi.waitFor(() => {
      expect(irPara).toHaveBeenCalledWith(URL_LOGIN);
    });
    expect(chamadas.inicios).toBe(1);
  });

  it('(RF10) Operador vê o aviso de reautorização, mas não a ação', async () => {
    simular({ bms: [bmDeTeste({ status: 'EXIGE_REAUTORIZACAO' })] });
    montar(SESSAO_OPERADOR);
    expect(await screen.findByText(AVISO_REAUTORIZAR)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reautorizar' })).toBeNull();
  });

  it('(RF11) sincronizar chama a API e desabilita a ação por 60 s', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    montar();
    const usuario = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
    const botao = await screen.findByRole('button', { name: 'Sincronizar Loja Exemplo BM' });
    await usuario.click(botao);
    await vi.waitFor(() => {
      expect(chamadas.sincronizacoes).toEqual([ID_BM]);
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_SINCRONIZACAO });
      expect(botao).toBeDisabled();
    });
    await vi.advanceTimersByTimeAsync(ESPERA_SINCRONIZACAO_MS - 1_000);
    expect(botao).toBeDisabled();
    await vi.advanceTimersByTimeAsync(1_000);
    await vi.waitFor(() => {
      expect(botao).toBeEnabled();
      expect(chamadas.listas).toBe(2);
    });
  });

  it('(RF12) desconectar confirma, chama a API e mostra o aviso devolvido', async () => {
    const chamadas = simular();
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Desconectar Loja Exemplo BM' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Desconectar conta Meta?' });
    expect(dialogo).toHaveTextContent('Loja Exemplo BM, as WABAs e os números sincronizados');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Desconectar' }));
    const informativo = await screen.findByRole('dialog', { name: 'Conta Meta desconectada' });
    expect(informativo).toHaveTextContent(AVISO_DESCONEXAO);
    expect(chamadas.desconexoes).toEqual([ID_BM]);
    expect(chamadas.listas).toBe(2);
    await usuario.click(within(informativo).getByRole('button', { name: 'Entendi' }));
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('(RF12) 409 com ativação em andamento mostra o detail no diálogo', async () => {
    simular({
      desconectar: () =>
        problema(
          409,
          'META_BM_COM_ATIVACAO_EM_ANDAMENTO',
          'Há ativação em andamento nesta conta. Espere terminar para desconectar.',
        ),
    });
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Desconectar Loja Exemplo BM' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Desconectar conta Meta?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Desconectar' }));
    expect(await within(dialogo).findByRole('alert')).toHaveTextContent(
      'Há ativação em andamento nesta conta.',
    );
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('erro ao listar as BMs aparece na tela', async () => {
    simular();
    servidor.use(
      http.get(`${URL_API}/v1/meta/bms`, () =>
        problema(503, 'META_INDISPONIVEL', 'A Meta está fora do ar. Tente de novo em instantes.'),
      ),
    );
    montar();
    expect(await screen.findByRole('alert')).toHaveTextContent('A Meta está fora do ar.');
  });
});
