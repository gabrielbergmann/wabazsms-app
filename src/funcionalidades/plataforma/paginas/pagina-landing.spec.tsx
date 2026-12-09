import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { LandingPlataformaDetalhe } from '@/compartilhado/api/gerado/modelos';
import {
  ID_LANDING,
  ID_ORGANIZACAO,
  landingDetalheDeTeste,
  problema,
  sessaoPlataforma,
} from '@/testes/plataforma';
import { criarClienteTeste, renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaLanding } from './pagina-landing';

const MOTIVO = 'Página usada para phishing';

function simular(landing: LandingPlataformaDetalhe = landingDetalheDeTeste()) {
  const retiradas: unknown[] = [];
  servidor.use(
    http.get(`${URL_API}/v1/plataforma/landings/:id`, () => HttpResponse.json(landing)),
    http.post(`${URL_API}/v1/plataforma/landings/:id/retirar`, async ({ request }) => {
      retiradas.push(await request.json());
      return HttpResponse.json({
        ...landing,
        status: 'RETIRADA',
        retiradaEm: '2026-12-08T12:00:00.000Z',
        retiradaMotivo: MOTIVO,
      });
    }),
  );
  return retiradas;
}

function montar(sessao = sessaoPlataforma()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<p>fora</p>, {
    caminho: `/plataforma/landings/${ID_LANDING}`,
    cliente,
    rotasExtras: [{ path: '/plataforma/landings/:idLanding', element: <PaginaLanding /> }],
  });
}

describe('PaginaLanding', () => {
  it('mostra endereço, publicações e conteúdo (RF31)', async () => {
    simular();
    montar();

    expect(await screen.findByRole('heading', { name: 'Promo de Natal' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'https://promo-natal.wabaz.site' })).toHaveAttribute(
      'href',
      'https://promo-natal.wabaz.site',
    );
    expect(screen.getByRole('link', { name: ID_ORGANIZACAO })).toHaveAttribute(
      'href',
      `/plataforma/organizacoes/${ID_ORGANIZACAO}`,
    );
    const publicacoes = screen.getByRole('table', { name: 'Publicações da landing' });
    expect(within(publicacoes).getByText('216 horas')).toBeVisible();
    expect(within(publicacoes).getByText('R$ 20,00')).toBeVisible();
    expect(screen.getByText(/"titulo": "Promo de Natal"/)).toBeVisible();
  });

  it('endereço que não é http(s) não vira link', async () => {
    simular(landingDetalheDeTeste({ url: 'javascript:alert(1)' }));
    montar();

    expect(await screen.findByText('javascript:alert(1)')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'javascript:alert(1)' })).not.toBeInTheDocument();
  });

  it('"Retirar do ar" com motivo chama a rota e o selo passa a "Retirada" (RF32)', async () => {
    const retiradas = simular();
    const { usuario } = montar();

    expect(await screen.findByText('Publicada')).toBeVisible();
    await usuario.click(screen.getByRole('button', { name: 'Retirar do ar' }));
    const modal = await screen.findByRole('dialog', { name: 'Retirar landing do ar' });
    await usuario.type(within(modal).getByRole('textbox', { name: /Motivo/ }), MOTIVO);
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar retirada' });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Retirar do ar' }));

    await vi.waitFor(() => {
      expect(retiradas).toEqual([{ motivo: MOTIVO }]);
    });
    expect(await screen.findByText('Retirada')).toBeVisible();
    expect(screen.getByText(MOTIVO)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Retirar do ar' })).not.toBeInTheDocument();
  });

  it('só leitura: sem "Retirar do ar" (RF04)', async () => {
    simular();
    montar(sessaoPlataforma({ perfil: 'SUPORTE', permissoes: ['plataforma:ler'] }));

    expect(await screen.findByRole('heading', { name: 'Promo de Natal' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Retirar do ar' })).not.toBeInTheDocument();
  });

  it('404 PLATAFORMA_LANDING_NAO_ENCONTRADA mostra "Não encontrado" (RF34)', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/plataforma/landings/:id`, () =>
        problema(404, 'PLATAFORMA_LANDING_NAO_ENCONTRADA', 'Landing não encontrada.'),
      ),
    );
    montar();

    expect(await screen.findByText('Não encontrado')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Voltar para landings' })).toHaveAttribute(
      'href',
      '/plataforma/landings',
    );
  });
});
