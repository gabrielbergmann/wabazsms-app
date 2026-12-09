import { act, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { Landing, PublicacaoLanding } from '@/compartilhado/api/gerado/modelos';
import { resumoCarteiraDeTeste } from '@/testes/carteira';
import {
  ID_LANDING,
  landingDeTeste,
  landingPublicadaDeTeste,
  precosLandingDeTeste,
  publicacaoDeTeste,
} from '@/testes/landings';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { TEXTO_RETIRADA, TEXTO_SEM_GARANTIA } from '../dominio/regras-landing';
import { PaginaLanding } from './pagina-landing';

const PROBLEMA = { 'Content-Type': 'application/problem+json' };

function simular(landing: Landing, publicacoes: PublicacaoLanding[] = []) {
  const estado = { leituras: 0, renovacoes: [] as (string | null)[], exclusoes: 0 };
  servidor.use(
    // As rotas fixas vêm antes de `:id`, que também casaria com elas.
    http.get(`${URL_API}/v1/landings/precos`, () => HttpResponse.json(precosLandingDeTeste())),
    http.get(`${URL_API}/v1/landings/:id`, () => {
      estado.leituras += 1;
      return HttpResponse.json(landing);
    }),
    http.get(`${URL_API}/v1/landings/:id/publicacoes`, () =>
      HttpResponse.json({ itens: publicacoes }),
    ),
    http.get(`${URL_API}/v1/carteira`, () => HttpResponse.json(resumoCarteiraDeTeste())),
    http.post(`${URL_API}/v1/landings/:id/renovar`, ({ request }) => {
      estado.renovacoes.push(request.headers.get('Idempotency-Key'));
      return HttpResponse.json(
        {
          landing: landingPublicadaDeTeste(),
          publicacao: publicacaoDeTeste({ tipo: 'RENOVACAO' }),
        },
        { status: 201 },
      );
    }),
    http.delete(`${URL_API}/v1/landings/:id`, () => {
      estado.exclusoes += 1;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return estado;
}

function montar() {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoDeTeste());
  return renderizar(<p>fora</p>, {
    caminho: `/landings/${ID_LANDING}`,
    cliente,
    rotasExtras: [
      { path: '/landings', element: <h1>Lista aberta</h1> },
      { path: '/landings/:idLanding', element: <PaginaLanding /> },
      { path: '/landings/:idLanding/editar', element: <h1>Edição aberta</h1> },
    ],
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe('PaginaLanding', () => {
  it('publicada mostra endereço, contagem regressiva, histórico em reais e o aviso (RF05, RF31)', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-08T12:00:00.000Z'));
    simular(landingPublicadaDeTeste(), [
      publicacaoDeTeste(),
      publicacaoDeTeste({
        id: '0193a4c1-3333-7000-8000-000000000002',
        tipo: 'RENOVACAO',
        prazoHoras: 24,
        precoCentavos: 1_500,
        venceEmAntes: '2026-12-10T12:00:00.000Z',
        venceEmDepois: '2026-12-11T12:00:00.000Z',
      }),
    ]);
    montar();

    expect(await screen.findByRole('heading', { name: 'Site institucional Atlas' })).toBeVisible();
    expect(screen.getByText(TEXTO_SEM_GARANTIA)).toBeVisible();
    const endereco = screen.getByRole('link', {
      name: 'http://atlas-comunicacao.lp.localhost:3333',
    });
    expect(endereco).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByRole('button', { name: 'Copiar endereço' })).toBeVisible();
    expect(screen.getByText('48:00:00')).toBeVisible();
    act(() => {
      vi.advanceTimersByTime(5_000);
    });
    expect(await screen.findByText('47:59:55')).toBeVisible();

    const tabela = await screen.findByRole('table', { name: 'Publicações pagas da landing' });
    expect(within(tabela).getByText('R$ 20,00')).toBeVisible();
    expect(within(tabela).getByText('R$ 15,00')).toBeVisible();
    expect(within(tabela).getByText('Renovação')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Renovar' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Excluir' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Editar' })).toHaveAttribute(
      'href',
      `/landings/${ID_LANDING}/editar`,
    );
  });

  it('relê o detalhe quando o relógio chega ao vencimento', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-10T11:59:58.000Z'));
    const estado = simular(landingPublicadaDeTeste());
    montar();
    await screen.findByText('00:00:02');
    act(() => {
      vi.advanceTimersByTime(3_000);
    });
    await waitFor(() => {
      expect(estado.leituras).toBe(2);
    });
  });

  it('vencida dentro da janela renova com Idempotency-Key (RF29)', async () => {
    const estado = simular(
      landingPublicadaDeTeste({
        status: 'VENCIDA',
        venceEm: '2026-12-01T12:00:00.000Z',
        vencidaEm: '2026-12-01T12:00:00.000Z',
        renovavelAte: '2099-12-31T12:00:00.000Z',
      }),
    );
    const { usuario } = montar();

    expect(await screen.findByText('Pode renovar até')).toBeVisible();
    expect(await screen.findByText('Nenhuma publicação ainda')).toBeVisible();
    await usuario.click(screen.getByRole('button', { name: 'Renovar' }));
    const modal = await screen.findByRole('dialog', { name: 'Renovar landing page' });
    await usuario.click(await within(modal).findByRole('radio', { name: /24 horas/ }));
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar renovação' });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Renovar e pagar' }));
    await waitFor(() => {
      expect(estado.renovacoes).toHaveLength(1);
    });
    expect(estado.renovacoes[0]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('vencida fora da janela não oferece renovar, mas oferece excluir (RF29, RF33)', async () => {
    const estado = simular(
      landingPublicadaDeTeste({
        status: 'VENCIDA',
        vencidaEm: '2026-11-01T12:00:00.000Z',
        renovavelAte: '2026-11-04T12:00:00.000Z',
      }),
    );
    const { usuario, roteador } = montar();

    await screen.findByText('Pode renovar até');
    expect(screen.queryByRole('button', { name: 'Renovar' })).toBeNull();
    await usuario.click(screen.getByRole('button', { name: 'Excluir' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Excluir landing page?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Excluir' }));
    expect(await screen.findByRole('heading', { name: 'Lista aberta' })).toBeVisible();
    expect(roteador.state.location.pathname).toBe('/landings');
    expect(estado.exclusoes).toBe(1);
  });

  it('rascunho mostra o endereço futuro e não renova', async () => {
    simular(landingDeTeste());
    montar();
    expect(await screen.findByText('atlas-comunicacao (após publicar)')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Renovar' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeVisible();
  });

  it('retirada mostra o aviso da Cronn e não edita (RF32)', async () => {
    simular(landingPublicadaDeTeste({ status: 'RETIRADA', slug: null, url: null }));
    montar();
    expect(await screen.findByText(TEXTO_RETIRADA)).toBeVisible();
    expect(screen.getByText('Definido na publicação')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Editar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Excluir' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Renovar' })).toBeNull();
  });

  it('404 mostra "Landing page não encontrada" com volta à lista (RF34)', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/landings/:id`, () =>
        HttpResponse.json(
          { detail: 'Landing não encontrada.', codigo: 'LANDING_NAO_ENCONTRADA' },
          { status: 404, headers: PROBLEMA },
        ),
      ),
    );
    const { usuario, roteador } = montar();
    expect(await screen.findByText('Landing page não encontrada')).toBeVisible();
    await usuario.click(screen.getByRole('link', { name: 'Voltar para landing pages' }));
    expect(roteador.state.location.pathname).toBe('/landings');
  });

  it('outros erros aparecem num aviso, inclusive o do histórico', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/landings/:id`, () =>
        HttpResponse.json(
          { detail: 'Falha inesperada.', codigo: 'ERRO_INESPERADO' },
          { status: 500, headers: PROBLEMA },
        ),
      ),
    );
    montar();
    expect(await screen.findByText('Falha inesperada.')).toBeVisible();
  });

  it('erro do histórico aparece no cartão', async () => {
    simular(landingPublicadaDeTeste());
    servidor.use(
      http.get(`${URL_API}/v1/landings/:id/publicacoes`, () =>
        HttpResponse.json(
          { detail: 'Histórico indisponível.', codigo: 'ERRO_INESPERADO' },
          { status: 500, headers: PROBLEMA },
        ),
      ),
    );
    montar();
    expect(await screen.findByText('Histórico indisponível.')).toBeVisible();
  });
});
