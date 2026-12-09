import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { CarteiraResumo, Precos } from '@/compartilhado/api/gerado/modelos';
import { carteiraDeTeste, ID_PEDIDO, pedidoDeTeste, precosDeTeste } from '@/testes/pedidos';
import {
  criarClienteTeste,
  organizacaoDeTeste,
  renderizar,
  sessaoDeTeste,
} from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { TEXTO_PEDIR_RECARGA } from '@/compartilhado/ui/atalho-recarga';
import { TEXTO_INDISPONIVEL } from '../componentes/opcoes-nivel';
import {
  DICA_MARCAR_ACEITE,
  PaginaComprarNumero,
  TEXTO_ACEITE,
  type PropsPaginaComprarNumero,
  type PropsSecaoAtivacaoWaba,
} from './pagina-comprar-numero';

/** Resposta forçada; `undefined` segue o comportamento normal da API simulada. */
type Responder = () => Response | undefined;

function problema(status: number, codigo: string, detail: string, extras = {}) {
  return HttpResponse.json(
    { detail, codigo, rastreio: 'r-compra', ...extras },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

function simular({
  precos = precosDeTeste(),
  carteira = carteiraDeTeste(),
  criar,
}: { precos?: Precos; carteira?: CarteiraResumo; criar?: Responder } = {}) {
  const chamadas = {
    leiturasPrecos: 0,
    compras: [] as { corpo: unknown; chave: string | null }[],
  };
  servidor.use(
    http.get(`${URL_API}/v1/precos`, () => {
      chamadas.leiturasPrecos += 1;
      return HttpResponse.json(precos);
    }),
    http.get(`${URL_API}/v1/carteira`, () => HttpResponse.json(carteira)),
    http.post(`${URL_API}/v1/pedidos`, async ({ request }) => {
      chamadas.compras.push({
        corpo: await request.json(),
        chave: request.headers.get('Idempotency-Key'),
      });
      const forcada = criar?.();
      if (forcada !== undefined) return forcada;
      return HttpResponse.json(pedidoDeTeste(), { status: 201 });
    }),
  );
  return chamadas;
}

function montar(sessao = sessaoDeTeste(), props: PropsPaginaComprarNumero = {}) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<p>fora</p>, {
    caminho: '/pedidos/novo',
    cliente,
    rotasExtras: [
      { path: '/pedidos/novo', element: <PaginaComprarNumero {...props} /> },
      { path: '/pedidos/:idPedido', element: <h1>Detalhe aberto</h1> },
    ],
  });
}

const ID_WABA = '0193a3f2-3333-7000-8000-000000000001';
const SESSAO_OPERADOR = sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste('OPERADOR') });

async function escolherEConfirmar(
  usuario: ReturnType<typeof montar>['usuario'],
  nivel = /^Silver/,
) {
  await usuario.click(await screen.findByRole('radio', { name: nivel }));
  await usuario.click(screen.getByRole('checkbox', { name: TEXTO_ACEITE }));
  await usuario.click(screen.getByRole('button', { name: 'Comprar número' }));
  return screen.findByRole('dialog', { name: 'Confirmar compra' });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PaginaComprarNumero', () => {
  it('mostra os níveis com preço, tentativas e janela; indisponível desabilitado (RF05)', async () => {
    const precos = precosDeTeste();
    precos.itens[2] = { ...precos.itens[2]!, precoCentavos: null };
    simular({ precos });
    montar();

    const bronze = await screen.findByRole('radio', { name: /^Bronze/ });
    const rotuloBronze = bronze.closest('label')!;
    expect(within(rotuloBronze).getByText(/R\$\s9,00/)).toBeVisible();
    expect(within(rotuloBronze).getByText(/até 1 tentativa · janela de 20 min/)).toBeVisible();
    const gold = screen.getByRole('radio', { name: /^Gold/ });
    expect(gold).toBeDisabled();
    expect(within(gold.closest('label')!).getByText(TEXTO_INDISPONIVEL)).toBeVisible();
    expect(screen.getByRole('group', { name: 'Nível do número' })).toBeInTheDocument();
  });

  it('nível com disponivel false também fica desabilitado (RF05)', async () => {
    const precos = precosDeTeste();
    precos.itens[0] = { ...precos.itens[0]!, disponivel: false };
    simular({ precos });
    montar();
    expect(await screen.findByRole('radio', { name: /^Bronze/ })).toBeDisabled();
  });

  it('avisa o saldo insuficiente com o atalho de recarga para o Admin (RF06)', async () => {
    simular({ carteira: carteiraDeTeste({ saldoDisponivelCentavos: 500 }) });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('radio', { name: /^Silver/ }));
    const saldoApos = screen.getByText('Saldo após a compra');
    expect(saldoApos.nextElementSibling).toHaveTextContent(/-R\$\s8,00/);
    expect(screen.getByText(/Faltam/)).toHaveTextContent(/Faltam R\$\s8,00/);
    expect(screen.getByRole('link', { name: 'Adicionar saldo' })).toHaveAttribute(
      'href',
      '/carteira/recarga',
    );
  });

  it('Operador vê a frase para pedir recarga (RF06)', async () => {
    simular({ carteira: carteiraDeTeste({ saldoDisponivelCentavos: 500 }) });
    const { usuario } = montar(SESSAO_OPERADOR);

    await usuario.click(await screen.findByRole('radio', { name: /^Silver/ }));
    expect(screen.getByText(TEXTO_PEDIR_RECARGA)).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Adicionar saldo' })).not.toBeInTheDocument();
  });

  it('mostra o aviso da API e exige o aceite (RF07)', async () => {
    simular();
    const { usuario } = montar();

    expect(await screen.findByText(precosDeTeste().avisoVendaConcluida)).toBeVisible();
    await usuario.click(screen.getByRole('radio', { name: /^Silver/ }));
    const botao = screen.getByRole('button', { name: 'Comprar número' });
    expect(botao).toBeDisabled();
    const dica = screen.getByText(DICA_MARCAR_ACEITE);
    expect(botao).toHaveAttribute('aria-describedby', dica.id);

    await usuario.click(screen.getByRole('checkbox', { name: TEXTO_ACEITE }));
    expect(botao).toBeEnabled();
    expect(botao).not.toHaveAttribute('aria-describedby');
  });

  it('confirma com Idempotency-Key, repete com a mesma chave e reabre com outra (RF08)', async () => {
    const chamadas = simular({
      criar: () => problema(503, 'PEDIDO_SEM_NUMERO_DISPONIVEL', 'Sem números agora.'),
    });
    const { usuario } = montar();

    const dialogo = await escolherEConfirmar(usuario);
    expect(within(dialogo).getByText('Silver')).toBeVisible();
    expect(within(dialogo).getByText(/R\$\s13,00/)).toBeVisible();
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar compra' }));
    expect(await within(dialogo).findByText('Sem números agora.')).toBeVisible();
    await usuario.click(within(dialogo).getByRole('button', { name: 'Tentar de novo' }));
    await vi.waitFor(() => {
      expect(chamadas.compras).toHaveLength(2);
    });
    expect(chamadas.compras[0]).toEqual({
      corpo: { nivel: 'SILVER', aceiteVendaConcluida: true },
      chave: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
    });
    expect(chamadas.compras[1]!.chave).toBe(chamadas.compras[0]!.chave);

    await usuario.click(within(dialogo).getByRole('button', { name: 'Voltar' }));
    await usuario.click(screen.getByRole('button', { name: 'Comprar número' }));
    const reaberto = await screen.findByRole('dialog', { name: 'Confirmar compra' });
    expect(within(reaberto).queryByText('Sem números agora.')).not.toBeInTheDocument();
    await usuario.click(within(reaberto).getByRole('button', { name: 'Confirmar compra' }));
    await vi.waitFor(() => {
      expect(chamadas.compras).toHaveLength(3);
    });
    expect(chamadas.compras[2]!.chave).not.toBe(chamadas.compras[0]!.chave);
  });

  it('201 abre o detalhe e invalida pedidos e saldo (RF09)', async () => {
    simular();
    const { usuario, cliente, roteador } = montar();
    const invalidar = vi.spyOn(cliente, 'invalidateQueries');

    const dialogo = await escolherEConfirmar(usuario);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar compra' }));

    expect(await screen.findByRole('heading', { name: 'Detalhe aberto' })).toBeVisible();
    expect(roteador.state.location.pathname).toBe(`/pedidos/${ID_PEDIDO}`);
    const chaves = invalidar.mock.calls.map(([filtro]) => filtro?.queryKey);
    expect(chaves).toEqual(expect.arrayContaining([['/v1/pedidos'], ['/v1/carteira']]));
  });

  it('saldo insuficiente mostra quanto falta e o rastreio (RF10)', async () => {
    simular({
      criar: () =>
        problema(422, 'CARTEIRA_SALDO_INSUFICIENTE', 'Saldo insuficiente.', {
          faltaCentavos: 350,
        }),
    });
    const { usuario } = montar();

    const dialogo = await escolherEConfirmar(usuario);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar compra' }));
    expect(await within(dialogo).findByText('Saldo insuficiente.')).toBeVisible();
    expect(within(dialogo).getByText(/Faltam/)).toHaveTextContent(/Faltam R\$\s3,50/);
    expect(within(dialogo).getByText('r-compra')).toBeVisible();
    expect(within(dialogo).getByRole('link', { name: 'Adicionar saldo' })).toBeVisible();
  });

  it('limite de pedidos em andamento leva à lista filtrada (RF10)', async () => {
    simular({
      criar: () => problema(422, 'PEDIDO_LIMITE_EM_ANDAMENTO', 'Muitos pedidos em andamento.'),
    });
    const { usuario } = montar();

    const dialogo = await escolherEConfirmar(usuario);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar compra' }));
    expect(
      await within(dialogo).findByRole('link', { name: 'Ver pedidos em andamento' }),
    ).toHaveAttribute('href', '/pedidos?status=CRIADO,AGUARDANDO_CODIGO');
  });

  it.each([
    ['IDENTIDADE_EMAIL_NAO_CONFIRMADO', 'Confirmar e-mail', '/confirmar-email'],
    ['IDENTIDADE_CADASTRO_INCOMPLETO', 'Completar cadastro', '/completar-cadastro'],
  ])('%s oferece o atalho da conta (RF10)', async (codigo, rotulo, caminho) => {
    simular({ criar: () => problema(403, codigo, 'Resolva a conta antes.') });
    const { usuario } = montar();

    const dialogo = await escolherEConfirmar(usuario);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar compra' }));
    expect(await within(dialogo).findByRole('link', { name: rotulo })).toHaveAttribute(
      'href',
      caminho,
    );
  });

  it('nível indisponível recarrega os preços e mantém a tela (RF10)', async () => {
    const chamadas = simular({
      criar: () => problema(422, 'PEDIDO_NIVEL_INDISPONIVEL', 'Nível indisponível.'),
    });
    const { usuario, roteador } = montar();

    const dialogo = await escolherEConfirmar(usuario);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar compra' }));
    expect(await within(dialogo).findByText('Nível indisponível.')).toBeVisible();
    await vi.waitFor(() => {
      expect(chamadas.leiturasPrecos).toBe(2);
    });
    expect(roteador.state.location.pathname).toBe('/pedidos/novo');
  });

  it('envia e resume a ativação na WABA quando a seção a preenche (RF11)', async () => {
    const chamadas = simular();
    function SecaoFalsa({ aoMudar }: PropsSecaoAtivacaoWaba) {
      return (
        <button
          type="button"
          onClick={() => {
            aoMudar({ wabaId: ID_WABA, nomeExibicao: 'Loja Centro' });
          }}
        >
          Escolher WABA
        </button>
      );
    }
    const { usuario } = montar(sessaoDeTeste(), { SecaoAtivacaoWaba: SecaoFalsa });

    await usuario.click(await screen.findByRole('button', { name: 'Escolher WABA' }));
    expect(screen.getByText('Ativar na WABA').nextElementSibling).toHaveTextContent('Loja Centro');
    const dialogo = await escolherEConfirmar(usuario);
    expect(within(dialogo).getByText('Loja Centro')).toBeVisible();
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar compra' }));
    await vi.waitFor(() => {
      expect(chamadas.compras).toHaveLength(1);
    });
    expect(chamadas.compras[0]!.corpo).toEqual({
      nivel: 'SILVER',
      aceiteVendaConcluida: true,
      ativacaoWaba: { wabaId: ID_WABA, nomeExibicao: 'Loja Centro' },
    });
  });

  it('erro ao ler os preços mostra o aviso', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/precos`, () => problema(500, 'ERRO_INTERNO', 'Falhou.')),
      http.get(`${URL_API}/v1/carteira`, () => HttpResponse.json(carteiraDeTeste())),
    );
    montar();
    expect(await screen.findByText('Falhou.')).toBeVisible();
  });
});
