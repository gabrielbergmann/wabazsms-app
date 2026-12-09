import { act, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { Recarga } from '@/compartilhado/api/gerado/modelos';
import { ID_RECARGA, recargaDeTeste } from '@/testes/carteira';
import {
  criarClienteTeste,
  organizacaoDeTeste,
  renderizar,
  sessaoDeTeste,
} from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import {
  TEXTO_INSTRUCAO_PIX,
  TEXTO_PAGAMENTO_SIMULADO,
  TEXTO_QR_INDISPONIVEL,
} from '../componentes/pagamento-pix';
import {
  TEXTO_PIX_EM_ANALISE,
  TEXTO_PIX_EXPIRADO,
  TEXTO_PIX_FALHOU,
} from '../componentes/situacao-recarga';
import {
  PaginaDetalheRecarga,
  TEXTO_PIX_INDISPONIVEL,
  TEXTO_PIX_SIMULADO,
} from './pagina-detalhe-recarga';

type Responder = (() => Response | undefined) | undefined;

const COPIA_E_COLA = `PIX-SIMULADO-${ID_RECARGA}`;
/** 10 min antes do prazo da recarga de teste (13:30 UTC). */
const DEZ_MINUTOS_ANTES = '2026-12-03T13:20:00.000Z';
const QR_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAwS2OUAAAAABJRU5ErkJggg==';

function problema(status: number, codigo: string, detail: string) {
  return () =>
    HttpResponse.json(
      { detail, codigo, rastreio: 'r-recarga' },
      { status, headers: { 'Content-Type': 'application/problem+json' } },
    );
}

function simular(inicial: Recarga, respostas: { obter?: Responder; simular?: Responder } = {}) {
  const recarga = inicial;
  const chamadas = { leituras: 0, simulacoes: [] as unknown[] };
  servidor.use(
    http.get(`${URL_API}/v1/recargas/:id`, () => {
      chamadas.leituras += 1;
      const forcada = respostas.obter?.();
      if (forcada !== undefined) return forcada;
      return HttpResponse.json(recarga);
    }),
    http.post(`${URL_API}/v1/recargas/:id/simular-pagamento`, async ({ request }) => {
      chamadas.simulacoes.push(await request.json());
      const forcada = respostas.simular?.();
      if (forcada !== undefined) return forcada;
      return new HttpResponse(null, { status: 202 });
    }),
  );
  return chamadas;
}

function montar(sessao = sessaoDeTeste(), id = ID_RECARGA) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<p>fora</p>, {
    caminho: `/carteira/recargas/${id}`,
    cliente,
    rotasExtras: [{ path: '/carteira/recargas/:idRecarga', element: <PaginaDetalheRecarga /> }],
  });
}

/** Relógio parado num instante (só `Date`; os intervalos seguem reais). */
function pararRelogioEm(iso: string) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(iso));
}

const SESSAO_FINANCEIRO = sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste('FINANCEIRO') });

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('PaginaDetalheRecarga', () => {
  it('mostra Copia e Cola, QR Code com alt, link https e "Expira em 10:00" (RF12)', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    vi.setSystemTime(new Date(DEZ_MINUTOS_ANTES));
    simular(
      recargaDeTeste({
        pix: {
          copiaECola: COPIA_E_COLA,
          qrCodeBase64: QR_BASE64,
          linkPagamento: 'https://pagamento.test/pix/1',
        },
      }),
    );
    montar();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Recarga de R$ 50,00' }),
    ).toBeVisible();
    expect(screen.getByText('Aguardando pagamento')).toBeVisible();
    expect(screen.getByText(COPIA_E_COLA)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Copiar' })).toBeVisible();
    const qr = screen.getByRole('img', { name: 'QR Code do Pix de R$ 50,00' });
    expect(qr).toHaveAttribute('src', `data:image/png;base64,${QR_BASE64}`);
    const link = screen.getByRole('link', { name: 'Abrir link de pagamento' });
    expect(link).toHaveAttribute('href', 'https://pagamento.test/pix/1');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText(TEXTO_INSTRUCAO_PIX)).toBeVisible();

    const relogio = screen.getByRole('timer');
    expect(relogio).toHaveTextContent('10:00');
    expect(relogio.parentElement).toHaveTextContent('Expira em 10:00');
    expect(relogio).toHaveAttribute('aria-live', 'off');
    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(relogio).toHaveTextContent('09:59');
    expect(screen.getByRole('progressbar', { name: 'Tempo restante do Pix' })).toHaveAttribute(
      'aria-valuenow',
      '33',
    );
  });

  it('mostra os dados da recarga (RF12)', async () => {
    pararRelogioEm(DEZ_MINUTOS_ANTES);
    simular(recargaDeTeste());
    montar();

    expect((await screen.findByText('Identificador')).nextElementSibling).toHaveTextContent(
      ID_RECARGA,
    );
    expect(screen.getByText('Criada em').nextElementSibling).toHaveTextContent('03/12/2026, 10:00');
    expect(screen.getByText('Confirmada em').nextElementSibling).toHaveTextContent('—');
  });

  it('sem QR Code mostra o texto do Copia e Cola e o selo do Pix simulado (RF13)', async () => {
    pararRelogioEm(DEZ_MINUTOS_ANTES);
    simular(recargaDeTeste());
    montar();

    expect(await screen.findByText(TEXTO_QR_INDISPONIVEL)).toBeVisible();
    expect(screen.queryByRole('img', { name: /QR Code do Pix/ })).not.toBeInTheDocument();
    expect(screen.getByText(TEXTO_PIX_SIMULADO)).toBeVisible();
  });

  it('com simulavel false não há botão de simular nem selo (RF14, ADR-003)', async () => {
    pararRelogioEm(DEZ_MINUTOS_ANTES);
    simular(recargaDeTeste({ simulavel: false }));
    montar();

    expect(await screen.findByText(COPIA_E_COLA)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Simular pagamento recebido' })).toBeNull();
    expect(screen.queryByText(TEXTO_PIX_SIMULADO)).toBeNull();
  });

  it('simula o pagamento sem valor, desabilita o botão e avisa a espera (RF14)', async () => {
    pararRelogioEm(DEZ_MINUTOS_ANTES);
    const chamadas = simular(recargaDeTeste());
    const { usuario } = montar();

    const botao = await screen.findByRole('button', { name: 'Simular pagamento recebido' });
    await usuario.click(botao);

    expect(await screen.findByText(TEXTO_PAGAMENTO_SIMULADO)).toBeVisible();
    expect(botao).toBeDisabled();
    expect(chamadas.simulacoes).toEqual([{}]);
  });

  it('quem não pode recarregar não vê o botão de simular (RF14)', async () => {
    pararRelogioEm(DEZ_MINUTOS_ANTES);
    simular(recargaDeTeste());
    montar(sessaoDeTeste({}, { permissoes: ['organizacao:ler', 'carteira:ler-extrato'] }));

    expect(await screen.findByText(COPIA_E_COLA)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Simular pagamento recebido' })).toBeNull();
  });

  it('recarga já paga: mostra o detail e relê a recarga (RF18)', async () => {
    pararRelogioEm(DEZ_MINUTOS_ANTES);
    const chamadas = simular(recargaDeTeste(), {
      simular: problema(409, 'PAGAMENTO_RECARGA_NAO_PENDENTE', 'Esta recarga não está pendente.'),
    });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Simular pagamento recebido' }));

    expect(await screen.findByText('Esta recarga não está pendente.')).toBeVisible();
    await vi.waitFor(() => {
      expect(chamadas.leituras).toBe(2);
    });
  });

  it('outra falha da simulação mostra o detail sem reler a recarga', async () => {
    pararRelogioEm(DEZ_MINUTOS_ANTES);
    const chamadas = simular(recargaDeTeste(), {
      simular: problema(500, 'ERRO_INTERNO', 'Falhou a simulação.'),
    });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Simular pagamento recebido' }));

    expect(await screen.findByText('Falhou a simulação.')).toBeVisible();
    expect(chamadas.leituras).toBe(1);
    expect(screen.getByRole('button', { name: 'Simular pagamento recebido' })).toBeEnabled();
  });

  it('confirmada: aviso de sucesso, data, extrato e compra para o Admin (RF15)', async () => {
    simular(recargaDeTeste({ status: 'CONFIRMADA', confirmadaEm: '2026-12-03T13:05:00.000Z' }));
    montar();

    expect(
      await screen.findByText('Recarga confirmada. R$ 50,00 entrou no seu saldo.'),
    ).toBeVisible();
    expect(screen.getByText('Confirmada em 03/12/2026, 10:05')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Ver extrato' })).toHaveAttribute(
      'href',
      '/carteira/extrato',
    );
    expect(screen.getByRole('link', { name: 'Comprar número' })).toHaveAttribute(
      'href',
      '/pedidos/novo',
    );
    expect(screen.queryByText(COPIA_E_COLA)).not.toBeInTheDocument();
    expect(screen.getByText('Status da recarga: Confirmada')).toHaveAttribute(
      'aria-live',
      'polite',
    );
  });

  it('Financeiro não vê "Comprar número" na recarga confirmada (RF15)', async () => {
    simular(recargaDeTeste({ status: 'CONFIRMADA', confirmadaEm: '2026-12-03T13:05:00.000Z' }));
    montar(SESSAO_FINANCEIRO);

    expect(await screen.findByRole('link', { name: 'Ver extrato' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Comprar número' })).not.toBeInTheDocument();
  });

  it('ao chegar a zero relê a recarga uma única vez e mostra o Pix expirado (RF16)', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    vi.setSystemTime(new Date('2026-12-03T13:29:58.000Z'));
    const chamadas = simular(recargaDeTeste());
    montar();

    expect(await screen.findByRole('timer')).toHaveTextContent('00:02');
    expect(chamadas.leituras).toBe(1);
    act(() => {
      vi.advanceTimersByTime(2_000);
    });

    expect(await screen.findByText(TEXTO_PIX_EXPIRADO)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Nova recarga' })).toHaveAttribute(
      'href',
      '/carteira/recarga',
    );
    expect(screen.queryByText(COPIA_E_COLA)).not.toBeInTheDocument();
    expect(screen.getByText('Expirada')).toBeVisible();
    await vi.waitFor(() => {
      expect(chamadas.leituras).toBe(2);
    });
    act(() => {
      vi.advanceTimersByTime(5_000);
    });
    expect(chamadas.leituras).toBe(2);
  });

  it('status EXPIRADA mostra o mesmo texto (RF16)', async () => {
    simular(recargaDeTeste({ status: 'EXPIRADA', pix: null }));
    montar();
    expect(await screen.findByText(TEXTO_PIX_EXPIRADO)).toBeVisible();
  });

  it('FALHOU e EM_ANALISE mostram seus textos (RF17)', async () => {
    simular(recargaDeTeste({ status: 'FALHOU' }));
    const { unmount } = montar();
    expect(await screen.findByText(TEXTO_PIX_FALHOU)).toBeVisible();
    unmount();

    simular(recargaDeTeste({ status: 'EM_ANALISE' }));
    montar();
    expect(await screen.findByText(TEXTO_PIX_EM_ANALISE)).toBeVisible();
    expect(screen.getByText('Em análise')).toBeVisible();
  });

  it('pendente sem Pix avisa que ele ainda não está disponível', async () => {
    pararRelogioEm(DEZ_MINUTOS_ANTES);
    simular(recargaDeTeste({ pix: null }));
    montar();
    expect(await screen.findByText(TEXTO_PIX_INDISPONIVEL)).toBeVisible();
  });

  it('404 mostra "Recarga não encontrada" com volta para a carteira (RF19)', async () => {
    simular(recargaDeTeste(), {
      obter: problema(404, 'PAGAMENTO_RECARGA_NAO_ENCONTRADA', 'Recarga não encontrada.'),
    });
    montar();

    expect(await screen.findByRole('heading', { name: 'Recarga não encontrada' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Voltar para a carteira' })).toHaveAttribute(
      'href',
      '/carteira',
    );
  });

  it('outro erro de leitura mostra o aviso da API', async () => {
    simular(recargaDeTeste(), { obter: problema(500, 'ERRO_INTERNO', 'Falhou a leitura.') });
    montar();
    expect(await screen.findByText('Falhou a leitura.')).toBeVisible();
  });

  it('link de pagamento sem https não vira link; o Copia e Cola não vai ao console nem ao título (RNF04)', async () => {
    pararRelogioEm(DEZ_MINUTOS_ANTES);
    const espioes = (['log', 'info', 'warn', 'error', 'debug'] as const).map((metodo) =>
      vi.spyOn(console, metodo),
    );
    simular(
      recargaDeTeste({
        pix: {
          copiaECola: COPIA_E_COLA,
          qrCodeBase64: null,
          linkPagamento: 'http://pagamento.test/pix/1',
        },
      }),
    );
    montar();

    expect(await screen.findByText(COPIA_E_COLA)).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Abrir link de pagamento' })).toBeNull();
    expect(document.title).not.toContain(COPIA_E_COLA);
    for (const espiao of espioes) {
      for (const argumentos of espiao.mock.calls) {
        expect(JSON.stringify(argumentos)).not.toContain(COPIA_E_COLA);
      }
    }
  });
});
