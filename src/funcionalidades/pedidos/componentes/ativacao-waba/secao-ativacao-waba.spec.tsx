import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { ConfiguracaoMeta, WabaMeta } from '@/compartilhado/api/gerado/modelos';
import {
  bmDeTeste,
  CONFIGURACAO_META_ATIVA,
  CONFIGURACAO_META_DESATIVADA,
  ID_WABA,
  ID_WABA_2,
  wabaDeTeste,
} from '@/testes/meta';
import { carteiraDeTeste, pedidoDeTeste, precosDeTeste } from '@/testes/pedidos';
import {
  criarClienteTeste,
  organizacaoDeTeste,
  renderizar,
  sessaoDeTeste,
} from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaComprarNumero, TEXTO_ACEITE } from '../../paginas/pagina-comprar-numero';
import {
  ERRO_ESCOLHER_WABA,
  ERRO_LINHA_NOME,
  ERRO_TAMANHO_NOME,
  erroNomeExibicao,
  ROTULO_INTERRUPTOR,
  SecaoAtivacaoWaba,
  TEXTO_RISCO_SEM_ENVIO,
  TEXTO_SEM_WABA,
} from './secao-ativacao-waba';

type Responder = () => Response | undefined;

function problema(status: number, codigo: string, detail: string) {
  return HttpResponse.json(
    { detail, codigo, rastreio: 'r-waba' },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

function simular({
  configuracao = CONFIGURACAO_META_ATIVA,
  wabas = [wabaDeTeste(), wabaDeTeste({ id: ID_WABA_2, nome: null, metaWabaId: '777' })],
  criar,
}: { configuracao?: ConfiguracaoMeta; wabas?: WabaMeta[]; criar?: Responder } = {}) {
  const chamadas = {
    configuracoes: 0,
    leiturasWabas: [] as (string | null)[],
    compras: [] as unknown[],
  };
  let lista = wabas;
  servidor.use(
    http.get(`${URL_API}/v1/precos`, () => HttpResponse.json(precosDeTeste())),
    http.get(`${URL_API}/v1/carteira`, () => HttpResponse.json(carteiraDeTeste())),
    http.get(`${URL_API}/v1/meta/configuracao`, () => {
      chamadas.configuracoes += 1;
      return HttpResponse.json(configuracao);
    }),
    http.get(`${URL_API}/v1/meta/bms`, () => HttpResponse.json({ itens: [bmDeTeste()] })),
    http.get(`${URL_API}/v1/meta/wabas`, ({ request }) => {
      chamadas.leiturasWabas.push(new URL(request.url).searchParams.get('disponivelParaAtivacao'));
      return HttpResponse.json({ itens: lista });
    }),
    http.post(`${URL_API}/v1/pedidos`, async ({ request }) => {
      chamadas.compras.push(await request.json());
      const forcada = criar?.();
      if (forcada !== undefined) return forcada;
      return HttpResponse.json(pedidoDeTeste(), { status: 201 });
    }),
  );
  return {
    chamadas,
    mudarWabas: (novas: WabaMeta[]) => {
      lista = novas;
    },
  };
}

function montar(sessao = sessaoDeTeste()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<p>fora</p>, {
    caminho: '/pedidos/novo',
    cliente,
    rotasExtras: [
      {
        path: '/pedidos/novo',
        element: <PaginaComprarNumero SecaoAtivacaoWaba={SecaoAtivacaoWaba} />,
      },
      { path: '/pedidos/:idPedido', element: <h1>Detalhe aberto</h1> },
    ],
  });
}

type Usuario = ReturnType<typeof montar>['usuario'];

async function preencherAtivacao(usuario: Usuario, nome = 'Loja Exemplo') {
  await usuario.click(await screen.findByRole('switch', { name: ROTULO_INTERRUPTOR }));
  await usuario.selectOptions(await screen.findByRole('combobox', { name: /WABA/ }), ID_WABA);
  await usuario.type(screen.getByRole('textbox', { name: /Nome de exibição/ }), nome);
}

async function abrirConfirmacao(usuario: Usuario) {
  await usuario.click(await screen.findByRole('radio', { name: /^Silver/ }));
  await usuario.click(screen.getByRole('checkbox', { name: TEXTO_ACEITE }));
  await usuario.click(screen.getByRole('button', { name: 'Comprar número' }));
  return screen.findByRole('dialog', { name: 'Confirmar compra' });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('SecaoAtivacaoWaba (RF16 a RF19)', () => {
  it('(RF16) sem meta:ler não aparece nem lê a configuração', async () => {
    const { chamadas } = simular();
    montar(sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste('FINANCEIRO') }));
    expect(await screen.findByRole('radio', { name: /^Silver/ })).toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: ROTULO_INTERRUPTOR })).toBeNull();
    expect(chamadas.configuracoes).toBe(0);
  });

  it('(RF16) com a integração desativada não aparece', async () => {
    const { chamadas } = simular({ configuracao: CONFIGURACAO_META_DESATIVADA });
    montar();
    await vi.waitFor(() => {
      expect(chamadas.configuracoes).toBe(1);
    });
    expect(screen.queryByRole('switch', { name: ROTULO_INTERRUPTOR })).toBeNull();
    expect(chamadas.leiturasWabas).toEqual([]);
  });

  it('(RF16, RF17) desligada, a compra vai sem ativacaoWaba e as WABAs não são lidas', async () => {
    const { chamadas } = simular();
    const { usuario } = montar();
    expect(await screen.findByRole('switch', { name: ROTULO_INTERRUPTOR })).not.toBeChecked();
    expect(chamadas.leiturasWabas).toEqual([]);
    const dialogo = await abrirConfirmacao(usuario);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar compra' }));
    await vi.waitFor(() => {
      expect(chamadas.compras).toEqual([{ nivel: 'SILVER', aceiteVendaConcluida: true }]);
    });
  });

  it('(RF17, RF18) ligada, lista as disponíveis com a BM e envia WABA e nome', async () => {
    const { chamadas } = simular();
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('switch', { name: ROTULO_INTERRUPTOR }));
    const selecao = await screen.findByRole('combobox', { name: /WABA/ });
    expect(chamadas.leiturasWabas).toEqual(['true']);
    expect(
      within(selecao).getByRole('option', { name: 'Atendimento · Loja Exemplo BM' }),
    ).toBeInTheDocument();
    expect(
      within(selecao).getByRole('option', { name: 'WABA 777 · Loja Exemplo BM' }),
    ).toBeInTheDocument();

    // Ligada e vazia, a compra fica bloqueada.
    await usuario.click(screen.getByRole('radio', { name: /^Silver/ }));
    await usuario.click(screen.getByRole('checkbox', { name: TEXTO_ACEITE }));
    expect(screen.getByRole('button', { name: 'Comprar número' })).toBeDisabled();

    await usuario.selectOptions(selecao, ID_WABA);
    await usuario.type(screen.getByRole('textbox', { name: /Nome de exibição/ }), 'Loja Exemplo');
    expect(screen.getByText('Ativar na WABA').nextElementSibling).toHaveTextContent('Loja Exemplo');
    await usuario.click(screen.getByRole('button', { name: 'Comprar número' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Confirmar compra' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar compra' }));
    await vi.waitFor(() => {
      expect(chamadas.compras).toEqual([
        {
          nivel: 'SILVER',
          aceiteVendaConcluida: true,
          ativacaoWaba: { wabaId: ID_WABA, nomeExibicao: 'Loja Exemplo' },
        },
      ]);
    });
    expect(await screen.findByRole('heading', { name: 'Detalhe aberto' })).toBeInTheDocument();
  });

  it('(RF17a) WABA sem envio de mensagens avisa o motivo e deixa comprar', async () => {
    const motivo = { entidade: 'WABA', codigo: 1, descricao: 'Motivo fictício.', solucao: null };
    const { chamadas } = simular({
      wabas: [
        wabaDeTeste({ saude: 'BLOCKED', motivosSaude: [motivo] }),
        wabaDeTeste({ id: ID_WABA_2, nome: 'Outra' }),
      ],
    });
    const { usuario } = montar();
    await preencherAtivacao(usuario);
    expect(screen.getByText('Motivo fictício.')).toBeInTheDocument();
    expect(screen.getByText(TEXTO_RISCO_SEM_ENVIO)).toBeInTheDocument();

    const selecao = screen.getByRole('combobox', { name: /WABA/ });
    await usuario.selectOptions(selecao, ID_WABA_2);
    expect(screen.queryByText(TEXTO_RISCO_SEM_ENVIO)).not.toBeInTheDocument();
    await usuario.selectOptions(selecao, ID_WABA);

    const dialogo = await abrirConfirmacao(usuario);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar compra' }));
    await vi.waitFor(() => {
      expect(chamadas.compras).toMatchObject([{ ativacaoWaba: { wabaId: ID_WABA } }]);
    });
  });

  it('(RF17) valida WABA e nome ao sair dos campos', async () => {
    simular();
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('switch', { name: ROTULO_INTERRUPTOR }));
    const selecao = await screen.findByRole('combobox', { name: /WABA/ });
    await usuario.click(selecao);
    const nome = screen.getByRole('textbox', { name: /Nome de exibição/ });
    await usuario.type(nome, 'AB');
    await usuario.tab();
    expect(screen.getByText(ERRO_ESCOLHER_WABA)).toBeInTheDocument();
    expect(screen.getByText(ERRO_TAMANHO_NOME)).toBeInTheDocument();
    expect(nome).toHaveAttribute('maxLength', '80');
    // Desligar descarta tudo; religar volta vazio.
    await usuario.click(screen.getByRole('switch', { name: ROTULO_INTERRUPTOR }));
    expect(screen.queryByRole('combobox', { name: /WABA/ })).toBeNull();
    await usuario.click(screen.getByRole('switch', { name: ROTULO_INTERRUPTOR }));
    expect(await screen.findByRole('textbox', { name: /Nome de exibição/ })).toHaveValue('');
  });

  it('(RF17) limites do nome vêm do contrato', () => {
    expect(erroNomeExibicao('AB')).toBe(ERRO_TAMANHO_NOME);
    expect(erroNomeExibicao('A'.repeat(81))).toBe(ERRO_TAMANHO_NOME);
    expect(erroNomeExibicao('Loja\nCentro')).toBe(ERRO_LINHA_NOME);
    expect(erroNomeExibicao('Loja Exemplo')).toBeUndefined();
  });

  it('(RF18) sem WABA disponível avisa e leva a Contas Meta', async () => {
    simular({ wabas: [] });
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('switch', { name: ROTULO_INTERRUPTOR }));
    expect(await screen.findByText(TEXTO_SEM_WABA)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver contas Meta' })).toHaveAttribute(
      'href',
      '/integracoes/contas-meta',
    );
  });

  it('(RF19) recusa da ativação volta ao formulário com o detail e recarrega as WABAs', async () => {
    const { chamadas, mudarWabas } = simular({
      criar: () =>
        problema(
          422,
          'META_WABA_INDISPONIVEL',
          'A WABA escolhida não está disponível para ativação.',
        ),
    });
    const { usuario, roteador } = montar();
    await preencherAtivacao(usuario);
    mudarWabas([wabaDeTeste({ id: ID_WABA_2, nome: 'Outra' })]);
    const dialogo = await abrirConfirmacao(usuario);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar compra' }));

    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(
      await screen.findByText('A WABA escolhida não está disponível para ativação.'),
    ).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(chamadas.leiturasWabas).toEqual(['true', 'true']);
      // A WABA escolhida sumiu da lista: o campo volta vazio e a compra fica bloqueada.
      expect(screen.getByRole('combobox', { name: /WABA/ })).toHaveValue('');
      expect(screen.getByRole('button', { name: 'Comprar número' })).toBeDisabled();
    });
    expect(roteador.state.location.pathname).toBe('/pedidos/novo');
  });

  it('(RF19) nome de exibição recusado aparece no campo', async () => {
    simular({
      criar: () =>
        problema(422, 'META_NOME_EXIBICAO_INVALIDO', 'A Meta não aceita esse nome de exibição.'),
    });
    const { usuario } = montar();
    await preencherAtivacao(usuario);
    const dialogo = await abrirConfirmacao(usuario);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar compra' }));
    const nome = await screen.findByRole('textbox', { name: /Nome de exibição/ });
    await vi.waitFor(() => {
      expect(nome).toHaveAccessibleDescription(
        expect.stringContaining('A Meta não aceita esse nome de exibição.') as string,
      );
    });
  });

  it('outra recusa (saldo) continua no diálogo de confirmação', async () => {
    simular({
      criar: () => problema(422, 'SALDO_INSUFICIENTE', 'Saldo insuficiente para este nível.'),
    });
    const { usuario } = montar();
    await preencherAtivacao(usuario);
    const dialogo = await abrirConfirmacao(usuario);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar compra' }));
    expect(await within(dialogo).findByText('Saldo insuficiente para este nível.')).toBeVisible();
  });

  it('erro ao ler as WABAs aparece no cartão', async () => {
    simular();
    servidor.use(
      http.get(`${URL_API}/v1/meta/wabas`, () =>
        problema(503, 'META_INDISPONIVEL', 'A Meta está fora do ar.'),
      ),
    );
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('switch', { name: ROTULO_INTERRUPTOR }));
    expect(await screen.findByText('A Meta está fora do ar.')).toBeInTheDocument();
  });
});
