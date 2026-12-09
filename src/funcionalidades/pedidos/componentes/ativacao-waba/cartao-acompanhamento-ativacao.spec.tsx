import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { AtivacaoWaba } from '@/compartilhado/api/gerado/modelos';
import { ativacaoDeTeste, ID_ATIVACAO, ID_WABA, wabaDeTeste } from '@/testes/meta';
import { ID_PEDIDO, pedidoDeTeste } from '@/testes/pedidos';
import {
  criarClienteTeste,
  organizacaoDeTeste,
  renderizar,
  sessaoDeTeste,
} from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaDetalhePedido } from '../../paginas/pagina-detalhe-pedido';
import { TEXTO_FALHA_ATIVACAO } from './cartao-acompanhamento-ativacao';
import { AVISO_AUDITORIA_PIN } from './dialogo-pin';

const PIN = '482915';
const AVISO_PIN = 'Guarde o PIN: ele protege o registro do número na Meta.';

function problema(status: number, codigo: string, detail: string) {
  return HttpResponse.json(
    { detail, codigo, rastreio: 'r-pin' },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

function simular(
  ativacoes: AtivacaoWaba[] = [ativacaoDeTeste()],
  { pin }: { pin?: () => Response } = {},
) {
  const chamadas = { leiturasAtivacao: [] as (string | null)[], pins: [] as string[] };
  servidor.use(
    http.get(`${URL_API}/v1/pedidos/:id`, () =>
      HttpResponse.json(
        pedidoDeTeste({
          ativacaoWaba: { wabaId: ID_WABA, nomeExibicao: 'Loja Exemplo' },
        }),
      ),
    ),
    http.get(`${URL_API}/v1/meta/ativacoes`, ({ request }) => {
      chamadas.leiturasAtivacao.push(new URL(request.url).searchParams.get('pedidoId'));
      return HttpResponse.json({
        itens: ativacoes,
        total: ativacoes.length,
        pagina: 1,
        tamanho: 20,
      });
    }),
    http.get(`${URL_API}/v1/meta/wabas`, () => HttpResponse.json({ itens: [wabaDeTeste()] })),
    http.get(`${URL_API}/v1/meta/ativacoes/:id/pin`, ({ params }) => {
      chamadas.pins.push(String(params.id));
      return pin?.() ?? HttpResponse.json({ pin: PIN, aviso: AVISO_PIN });
    }),
  );
  return chamadas;
}

function montar(sessao = sessaoDeTeste()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  const resultado = renderizar(<p>fora</p>, {
    caminho: `/pedidos/${ID_PEDIDO}`,
    cliente,
    rotasExtras: [{ path: '/pedidos/:idPedido', element: <PaginaDetalhePedido /> }],
  });
  return { ...resultado, cliente };
}

async function cartao() {
  const titulo = await screen.findByRole('heading', { name: 'Ativação na WABA' });
  return titulo.closest('section')!;
}

const CONCLUIDA = ativacaoDeTeste({
  status: 'CONCLUIDA',
  etapa: 'REGISTRADO',
  temPin: true,
  etapas: {
    numeroAdicionadoEm: '2026-12-03T15:00:02.000Z',
    codigoSolicitadoEm: '2026-12-03T15:00:03.000Z',
    codigoRecebidoEm: '2026-12-03T15:00:10.000Z',
    codigoConfirmadoEm: '2026-12-03T15:00:12.000Z',
    registradoEm: '2026-12-03T15:00:15.000Z',
    falhouEm: null,
  },
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('CartaoAcompanhamentoAtivacao (RF20 a RF24)', () => {
  it('(RF20) mostra WABA, nome, número, status e as etapas com a atual destacada', async () => {
    const chamadas = simular();
    montar();
    const secao = await cartao();
    await vi.waitFor(() => {
      expect(secao).toHaveTextContent('Atendimento');
    });
    expect(chamadas.leiturasAtivacao).toEqual([ID_PEDIDO]);
    expect(secao).toHaveTextContent('Loja Exemplo');
    expect(secao).toHaveTextContent('+55 11 98842-7310');
    expect(secao).toHaveTextContent('Em andamento');
    const etapas = within(secao).getByRole('list', { name: 'Etapas da ativação na WABA' });
    const itens = within(etapas).getAllByRole('listitem');
    expect(itens).toHaveLength(5);
    expect(itens[0]).toHaveTextContent('Número adicionado na WABA (concluída)');
    expect(itens[2]).toHaveAttribute('aria-current', 'step');
    expect(itens[2]).toHaveTextContent('Código recebido');
    expect(within(secao).queryByRole('button', { name: 'Ver PIN' })).toBeNull();
  });

  it('(RF22) FALHOU mostra a mensagem, a frase do número e a etapa que falhou', async () => {
    simular([
      ativacaoDeTeste({
        status: 'FALHOU',
        erro: { codigo: 'META_CODIGO_NAO_RECEBIDO', mensagem: 'A Meta não enviou o código.' },
        etapas: {
          ...ativacaoDeTeste().etapas,
          falhouEm: '2026-12-03T15:05:00.000Z',
        },
      }),
    ]);
    montar();
    const secao = await cartao();
    expect(await within(secao).findByText('A Meta não enviou o código.')).toBeInTheDocument();
    expect(secao).toHaveTextContent(TEXTO_FALHA_ATIVACAO);
    expect(secao).toHaveTextContent('Falhou');
    expect(secao).toHaveTextContent('Código recebido (com falha)');
  });

  it('WABA desconectada e número ainda não obtido aparecem em texto', async () => {
    simular([ativacaoDeTeste({ wabaId: null, numeroTelefone: null, etapa: 'AGUARDANDO_NUMERO' })]);
    montar();
    const secao = await cartao();
    expect(await within(secao).findByText('Não está mais conectada')).toBeInTheDocument();
    expect(secao).toHaveTextContent('Aguardando o número');
  });

  it('(RF20, ADR-006) Financeiro não vê o cartão nem lê a ativação', async () => {
    const chamadas = simular();
    montar(sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste('FINANCEIRO') }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Pedido Silver' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Ativação na WABA' })).toBeNull();
    expect(chamadas.leiturasAtivacao).toEqual([]);
  });

  it('pedido sem ativação não mostra o cartão', async () => {
    const chamadas = simular();
    servidor.use(http.get(`${URL_API}/v1/pedidos/:id`, () => HttpResponse.json(pedidoDeTeste())));
    montar();
    expect(await screen.findByRole('heading', { level: 1, name: 'Pedido Silver' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Ativação na WABA' })).toBeNull();
    expect(chamadas.leiturasAtivacao).toEqual([]);
  });

  it('(RF23) Operador não vê "Ver PIN" mesmo concluída com PIN', async () => {
    simular([CONCLUIDA]);
    montar(sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste('OPERADOR') }));
    const secao = await cartao();
    expect(await within(secao).findByText('Concluída')).toBeInTheDocument();
    expect(within(secao).queryByRole('button', { name: 'Ver PIN' })).toBeNull();
  });

  it('(RF23, RF24) Admin confirma, vê o PIN com copiar e o PIN some do cache ao fechar', async () => {
    const chamadas = simular([CONCLUIDA]);
    const { usuario, cliente } = montar();
    const secao = await cartao();
    await usuario.click(await within(secao).findByRole('button', { name: 'Ver PIN' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Ver o PIN de duas etapas?' });
    expect(confirmacao).toHaveTextContent(AVISO_AUDITORIA_PIN);
    expect(chamadas.pins).toEqual([]);
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Ver PIN' }));

    const modal = await screen.findByRole('dialog', { name: 'PIN de duas etapas' });
    expect(modal).toHaveTextContent(PIN);
    expect(modal).toHaveTextContent(AVISO_PIN);
    expect(within(modal).getByRole('button', { name: 'Copiar PIN' })).toBeInTheDocument();
    expect(chamadas.pins).toEqual([ID_ATIVACAO]);

    await usuario.click(within(modal).getByRole('button', { name: 'Entendi' }));
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    const caches = JSON.stringify([
      cliente
        .getQueryCache()
        .getAll()
        .map((consulta) => consulta.state.data),
      cliente
        .getMutationCache()
        .getAll()
        .map((mutacao) => mutacao.state.data),
    ]);
    expect(caches).not.toContain(PIN);
    expect(chamadas.pins).toEqual([ID_ATIVACAO]);
  });

  it('(RF23) cancelar a confirmação não lê o PIN; fechar pelo X descarta o PIN', async () => {
    const chamadas = simular([CONCLUIDA]);
    const { usuario } = montar();
    const secao = await cartao();
    await usuario.click(await within(secao).findByRole('button', { name: 'Ver PIN' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Ver o PIN de duas etapas?' });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Cancelar' }));
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(chamadas.pins).toEqual([]);

    await usuario.click(within(secao).getByRole('button', { name: 'Ver PIN' }));
    await usuario.click(
      within(await screen.findByRole('dialog', { name: 'Ver o PIN de duas etapas?' })).getByRole(
        'button',
        { name: 'Ver PIN' },
      ),
    );
    const modal = await screen.findByRole('dialog', { name: 'PIN de duas etapas' });
    expect(modal).toHaveTextContent(PIN);
    await usuario.click(within(modal).getByRole('button', { name: 'Fechar' }));
    await vi.waitFor(() => {
      expect(screen.queryByText(PIN)).toBeNull();
    });
  });

  it('(RF24) 404 META_PIN_INDISPONIVEL mostra o detail no diálogo', async () => {
    simular([CONCLUIDA], {
      pin: () =>
        problema(404, 'META_PIN_INDISPONIVEL', 'O PIN desta ativação não está disponível.'),
    });
    const { usuario } = montar();
    const secao = await cartao();
    await usuario.click(await within(secao).findByRole('button', { name: 'Ver PIN' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Ver o PIN de duas etapas?' });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Ver PIN' }));
    const modal = await screen.findByRole('dialog', { name: 'PIN de duas etapas' });
    expect(await within(modal).findByRole('alert')).toHaveTextContent(
      'O PIN desta ativação não está disponível.',
    );
  });

  it('erro ao ler a ativação aparece no cartão', async () => {
    simular();
    servidor.use(
      http.get(`${URL_API}/v1/meta/ativacoes`, () =>
        problema(503, 'META_INDISPONIVEL', 'A Meta está fora do ar.'),
      ),
    );
    montar();
    const secao = await cartao();
    expect(await within(secao).findByText('A Meta está fora do ar.')).toBeInTheDocument();
  });

  it('sem ativação na lista ainda, mostra o nome de exibição do pedido', async () => {
    simular([]);
    montar();
    const secao = await cartao();
    expect(await within(secao).findByText('Loja Exemplo')).toBeInTheDocument();
  });
});
