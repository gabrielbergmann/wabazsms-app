import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type {
  BmMeta,
  ConectarBmEntrada,
  ConfiguracaoMeta,
} from '@/compartilhado/api/gerado/modelos';
import * as toast from '@/compartilhado/ui/toast';
import {
  bmDeTeste,
  CONFIGURACAO_META_DESATIVADA,
  concluirCarregamentoSdk,
  configuracaoMetaDeTeste,
  criarFacebookFalso,
  enviarMensagemMeta,
  FINISH,
  ID_BM,
  removerFacebookFalso,
  scriptsDoSdk,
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
import {
  AVISO_REAUTORIZAR,
  ESPERA_SINCRONIZACAO_MS,
  MENSAGEM_SINCRONIZACAO,
} from '../componentes/cartao-bm';
import { TEXTO_META_DESATIVADA } from '../componentes/aviso-meta-desativada';
import {
  MENSAGEM_CONECTADA,
  MENSAGEM_NAO_CONCLUIDA,
  MENSAGEM_SDK_BLOQUEADO,
} from '../hooks/use-cadastro-incorporado';
import {
  CAMINHO_SEGUNDO_FATOR_META,
  PaginaContasMeta,
  TEXTO_EXIGE_SEGUNDO_FATOR,
} from './pagina-contas-meta';

const CODIGO = 'CODIGO-DA-META-QUE-NAO-PODE-VAZAR';
const AVISO_DESCONEXAO =
  'Para revogar o acesso por completo, remova o app nas configurações do negócio na Meta.';

function problema(status: number, codigo: string, detail: string) {
  return HttpResponse.json(
    { detail, codigo, rastreio: 'r-meta' },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

type Responder = () => Response | undefined;

function simular({
  configuracao = configuracaoMetaDeTeste(),
  bms = [bmDeTeste()],
  conectar,
  desconectar,
}: {
  configuracao?: ConfiguracaoMeta;
  bms?: BmMeta[];
  conectar?: Responder;
  desconectar?: Responder;
} = {}) {
  const chamadas = {
    listas: 0,
    conexoes: [] as ConectarBmEntrada[],
    sincronizacoes: [] as string[],
    desconexoes: [] as string[],
  };
  servidor.use(
    http.get(`${URL_API}/v1/meta/configuracao`, () => HttpResponse.json(configuracao)),
    http.get(`${URL_API}/v1/meta/bms`, () => {
      chamadas.listas += 1;
      return HttpResponse.json({ itens: bms });
    }),
    http.post(`${URL_API}/v1/meta/conexoes`, async ({ request }) => {
      chamadas.conexoes.push((await request.json()) as ConectarBmEntrada);
      const forcada = conectar?.();
      if (forcada !== undefined) return forcada;
      return HttpResponse.json(
        { bm: bmDeTeste(), waba: wabaDeTeste(), reautorizada: false },
        { status: 201 },
      );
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

function montar(sessao = sessaoDeTeste()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<PaginaContasMeta />, { caminho: '/integracoes/contas-meta', cliente });
}

const SESSAO_OPERADOR = sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste('OPERADOR') });

/** Clica em "Conectar conta Meta", entrega o SDK falso e espera o `FB.login`. */
async function abrirJanela(usuario: ReturnType<typeof montar>['usuario']) {
  const falso = window.FB === undefined ? criarFacebookFalso() : undefined;
  const logins = window.FB === undefined ? 0 : (falso?.logins.length ?? 0);
  await usuario.click(await screen.findByRole('button', { name: 'Conectar conta Meta' }));
  if (falso !== undefined) {
    await vi.waitFor(() => {
      expect(scriptsDoSdk()).toHaveLength(1);
    });
    concluirCarregamentoSdk(falso);
    await vi.waitFor(() => {
      expect(falso.logins.length).toBeGreaterThan(logins);
    });
  }
  return falso;
}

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

afterEach(() => {
  removerFacebookFalso();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('PaginaContasMeta, configuração e botão (RF01, RF02, RNF01)', () => {
  it('(RF01) desativada: aviso, botão desabilitado, sem SDK e sem ler as BMs', async () => {
    const chamadas = simular({ configuracao: CONFIGURACAO_META_DESATIVADA });
    montar();
    expect(await screen.findByText(TEXTO_META_DESATIVADA)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Conectar conta Meta' })).toBeDisabled();
    expect(screen.getByText('Nenhuma conta conectada')).toBeInTheDocument();
    expect(scriptsDoSdk()).toHaveLength(0);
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

describe('PaginaContasMeta, conexão pelo Cadastro Incorporado (RF03 a RF08)', () => {
  it('(RF03, RF05, RF06, RF08) conecta com FINISH e código; o SDK entra uma vez só', async () => {
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario, roteador, cliente } = montar();
    expect(await screen.findByText('Loja Exemplo BM')).toBeInTheDocument();
    expect(scriptsDoSdk()).toHaveLength(0);

    const falso = (await abrirJanela(usuario))!;
    expect(falso.inicios).toEqual([
      { appId: '1234567890', version: 'v27.0', xfbml: false, cookie: false },
    ]);
    expect(falso.logins[0]).toEqual({
      config_id: '9876543210',
      response_type: 'code',
      override_default_response_type: true,
      extras: { setup: {}, version: 'v4' },
    });
    expect(screen.getByRole('button', { name: 'Conectar conta Meta' })).toBeDisabled();

    enviarMensagemMeta(FINISH);
    falso.responder({ authResponse: { code: CODIGO } });
    await vi.waitFor(() => {
      expect(chamadas.conexoes).toEqual([
        {
          codigo: CODIGO,
          metaBmId: '111111111111111',
          metaWabaId: '222222222222222',
          metaNumeroTelefoneId: '333333333333333',
        },
      ]);
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_CONECTADA });
      expect(chamadas.listas).toBe(2);
    });
    await vi.waitFor(() => {
      expect(screen.getByRole('button', { name: 'Conectar conta Meta' })).toBeEnabled();
    });

    // RF08 e RNF03: nada do fluxo no navegador nem no cache.
    const guardado = JSON.stringify([
      Object.entries(window.localStorage),
      Object.entries(window.sessionStorage),
      roteador.state.location,
      window.location.href,
    ]);
    for (const segredo of [CODIGO, '111111111111111', '222222222222222', '333333333333333']) {
      expect(guardado).not.toContain(segredo);
    }
    expect(textoDosCaches(cliente)).not.toContain(CODIGO);

    // Segundo clique: o SDK já está na página; nada de script novo nem outro FB.init.
    await usuario.click(screen.getByRole('button', { name: 'Conectar conta Meta' }));
    await vi.waitFor(() => {
      expect(falso.logins).toHaveLength(2);
    });
    expect(scriptsDoSdk()).toHaveLength(1);
    expect(falso.inicios).toHaveLength(1);
    falso.responder({ authResponse: null });
    expect(chamadas.conexoes).toHaveLength(1);
  });

  it('(RF07) CANCEL depois do FINISH, ou janela fechada sem código, não chama a API', async () => {
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    const falso = (await abrirJanela(usuario))!;

    enviarMensagemMeta(FINISH);
    enviarMensagemMeta({
      type: 'WA_EMBEDDED_SIGNUP',
      event: 'CANCEL',
      data: { current_step: 'x' },
    });
    falso.responder({ authResponse: { code: CODIGO } });
    expect(exibir).toHaveBeenCalledWith({ tom: 'erro', titulo: MENSAGEM_NAO_CONCLUIDA });

    await usuario.click(screen.getByRole('button', { name: 'Conectar conta Meta' }));
    await vi.waitFor(() => {
      expect(falso.logins).toHaveLength(2);
    });
    enviarMensagemMeta(FINISH);
    falso.responder({});
    expect(exibir).toHaveBeenCalledTimes(2);
    expect(chamadas.conexoes).toEqual([]);
  });

  it('(RF04) FINISH de outra origem não vale: o código chega sem FINISH', async () => {
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    const falso = (await abrirJanela(usuario))!;
    enviarMensagemMeta(FINISH, 'https://evil.example');
    falso.responder({ authResponse: { code: CODIGO } });
    expect(exibir).toHaveBeenCalledWith({ tom: 'erro', titulo: MENSAGEM_NAO_CONCLUIDA });
    expect(chamadas.conexoes).toEqual([]);
  });

  it('(RF07) META_CODIGO_INVALIDO aparece num aviso com o rastreio', async () => {
    simular({
      conectar: () =>
        problema(400, 'META_CODIGO_INVALIDO', 'O código da Meta venceu. Conecte de novo.'),
    });
    const { usuario } = montar();
    const falso = (await abrirJanela(usuario))!;
    enviarMensagemMeta(FINISH);
    falso.responder({ authResponse: { code: CODIGO } });
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('O código da Meta venceu. Conecte de novo.');
    expect(aviso).toHaveTextContent('r-meta');
  });

  it('SDK bloqueado vira aviso para liberar connect.facebook.net', async () => {
    simular();
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Conectar conta Meta' }));
    await vi.waitFor(() => {
      expect(scriptsDoSdk()).toHaveLength(1);
    });
    scriptsDoSdk()[0]?.dispatchEvent(new Event('error'));
    expect(await screen.findByText(MENSAGEM_SDK_BLOQUEADO)).toBeInTheDocument();
    expect(scriptsDoSdk()).toHaveLength(0);
  });

  it('sair da tela com a janela aberta remove o ouvinte', async () => {
    simular();
    const remover = vi.spyOn(window, 'removeEventListener');
    const { usuario, unmount } = montar();
    await abrirJanela(usuario);
    unmount();
    expect(remover).toHaveBeenCalledWith('message', expect.any(Function));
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
    const falso = criarFacebookFalso();
    await usuario.click(screen.getByRole('button', { name: 'Reautorizar' }));
    await vi.waitFor(() => {
      expect(scriptsDoSdk()).toHaveLength(1);
    });
    concluirCarregamentoSdk(falso);
    await vi.waitFor(() => {
      expect(falso.logins).toHaveLength(1);
    });
    enviarMensagemMeta(FINISH);
    falso.responder({ authResponse: { code: CODIGO } });
    await vi.waitFor(() => {
      expect(chamadas.conexoes).toHaveLength(1);
    });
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
