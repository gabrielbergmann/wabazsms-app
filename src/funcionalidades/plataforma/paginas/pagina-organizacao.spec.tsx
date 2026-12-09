import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { OrganizacaoPlataformaDetalhe } from '@/compartilhado/api/gerado/modelos';
import {
  ID_ORGANIZACAO,
  ID_PEDIDO_PLATAFORMA,
  lancamentoPlataformaDeTeste,
  organizacaoDetalheDeTeste,
  pagina,
  problema,
  sessaoPlataforma,
} from '@/testes/plataforma';
import { criarClienteTeste, renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaOrganizacao } from './pagina-organizacao';

const MOTIVO = 'Correção de cobrança duplicada';

type Responder = () => Response | undefined;

function simular({
  organizacao = organizacaoDetalheDeTeste(),
  ajustar,
  bloquear,
}: { organizacao?: OrganizacaoPlataformaDetalhe; ajustar?: Responder; bloquear?: Responder } = {}) {
  const chamadas = {
    leiturasDetalhe: 0,
    extratos: [] as URLSearchParams[],
    ajustes: [] as { corpo: unknown; chave: string | null }[],
    bloqueios: [] as unknown[],
  };
  servidor.use(
    http.get(`${URL_API}/v1/plataforma/organizacoes/:id`, () => {
      chamadas.leiturasDetalhe += 1;
      return HttpResponse.json(organizacao);
    }),
    http.get(`${URL_API}/v1/plataforma/organizacoes/:id/carteira/lancamentos`, ({ request }) => {
      chamadas.extratos.push(new URL(request.url).searchParams);
      return HttpResponse.json(
        pagina([
          lancamentoPlataformaDeTeste(),
          lancamentoPlataformaDeTeste({
            id: '0193a3f2-4444-7000-8000-000000000002',
            tipo: 'CAPTURA',
            efeitoDisponivelCentavos: 0,
            referencia: { tipo: 'PEDIDO', id: ID_PEDIDO_PLATAFORMA },
            descricao: 'Compra de número Silver',
            motivo: null,
          }),
        ]),
      );
    }),
    http.post(`${URL_API}/v1/plataforma/organizacoes/:id/carteira/ajustes`, async ({ request }) => {
      chamadas.ajustes.push({
        corpo: await request.json(),
        chave: request.headers.get('Idempotency-Key'),
      });
      return (
        ajustar?.() ??
        HttpResponse.json(
          {
            lancamentoId: '0193a3f2-4444-7000-8000-000000000009',
            saldoDisponivelCentavos: 5_000,
            saldoReservadoCentavos: 1_300,
          },
          { status: 201 },
        )
      );
    }),
    http.post(`${URL_API}/v1/plataforma/organizacoes/:id/bloquear`, async ({ request }) => {
      chamadas.bloqueios.push(await request.json());
      return (
        bloquear?.() ??
        HttpResponse.json({
          ...organizacao,
          status: 'BLOQUEADA',
          bloqueioMotivo: MOTIVO,
          bloqueadaEm: '2026-12-08T12:00:00.000Z',
        })
      );
    }),
  );
  return chamadas;
}

function montar({
  sessao = sessaoPlataforma(),
  caminho = `/plataforma/organizacoes/${ID_ORGANIZACAO}`,
} = {}) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<p>fora</p>, {
    caminho,
    cliente,
    rotasExtras: [
      { path: '/plataforma/organizacoes/:idOrganizacao', element: <PaginaOrganizacao /> },
    ],
  });
}

async function abrirAjuste(usuario: ReturnType<typeof montar>['usuario']) {
  await usuario.click(await screen.findByRole('button', { name: 'Ajustar saldo' }));
  return screen.findByRole('dialog', { name: 'Ajustar saldo' });
}

async function preencherDebito(usuario: ReturnType<typeof montar>['usuario'], modal: HTMLElement) {
  await usuario.click(within(modal).getByRole('button', { name: 'Débito' }));
  await usuario.type(within(modal).getByRole('textbox', { name: /Valor/ }), '5000');
  await usuario.type(within(modal).getByRole('textbox', { name: /Motivo/ }), MOTIVO);
}

describe('PaginaOrganizacao', () => {
  it('mostra dados, saldo, membros e os atalhos filtrados (RF20)', async () => {
    simular();
    montar();

    expect(await screen.findByRole('heading', { name: 'Empresa X' })).toBeVisible();
    expect(screen.getByText('R$ 100,00')).toBeVisible();
    expect(screen.getByText('R$ 13,00')).toBeVisible();
    expect(screen.getByText('CNPJ **.***.***/0001-**')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Pedidos da organização' })).toHaveAttribute(
      'href',
      `/plataforma/pedidos?organizacaoId=${ID_ORGANIZACAO}`,
    );
    expect(screen.getByRole('link', { name: 'Recargas da organização' })).toHaveAttribute(
      'href',
      `/plataforma/recargas?organizacaoId=${ID_ORGANIZACAO}`,
    );
    expect(screen.getByRole('link', { name: 'Landings da organização' })).toHaveAttribute(
      'href',
      `/plataforma/landings?organizacaoId=${ID_ORGANIZACAO}`,
    );
    const membros = screen.getByRole('table', { name: 'Membros da organização' });
    expect(within(membros).getByText('Administrador')).toBeVisible();
    expect(within(membros).getByText('Ativo')).toBeVisible();
  });

  it('aba Extrato mostra os rótulos de tipo-lancamento e filtra por tipo na URL (RF20)', async () => {
    const chamadas = simular();
    const { usuario, roteador } = montar();

    await usuario.click(await screen.findByRole('tab', { name: 'Extrato' }));
    const tabela = await screen.findByRole('table', {
      name: 'Movimentações da carteira da organização',
    });
    expect(within(tabela).getByText('Ajuste')).toBeVisible();
    expect(within(tabela).getByText('Cobrança')).toBeVisible();
    expect(within(tabela).getByText('Motivo: Crédito de cortesia combinado')).toBeVisible();
    expect(within(tabela).getByRole('link', { name: 'Compra de número Silver' })).toHaveAttribute(
      'href',
      `/plataforma/pedidos/${ID_PEDIDO_PLATAFORMA}`,
    );
    expect(new URLSearchParams(roteador.state.location.search).get('aba')).toBe('extrato');

    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Tipo' }), 'AJUSTE');
    await vi.waitFor(() => {
      expect(chamadas.extratos.at(-1)!.get('tipo')).toBe('AJUSTE');
    });
    expect(chamadas.extratos.at(-1)!.get('tamanho')).toBe('20');
  });

  it('extrato com período invertido não chama a API', async () => {
    const chamadas = simular();
    montar({
      caminho: `/plataforma/organizacoes/${ID_ORGANIZACAO}?aba=extrato&de=2026-12-07&ate=2026-12-01`,
    });

    expect(await screen.findByText('Período inválido')).toBeVisible();
    expect(chamadas.extratos).toHaveLength(0);
  });

  it('débito de R$ 50,00 envia -5000 com Idempotency-Key, a mesma após 500 (RF21, RNF04)', async () => {
    let tentativa = 0;
    const chamadas = simular({
      ajustar: () => {
        tentativa += 1;
        return tentativa === 1 ? problema(500, 'ERRO_INTERNO', 'Falha inesperada.') : undefined;
      },
    });
    const { usuario } = montar();

    const modal = await abrirAjuste(usuario);
    await preencherDebito(usuario, modal);
    expect(within(modal).getByText('− R$ 50,00')).toBeVisible();
    expect(within(modal).getByText('R$ 50,00')).toBeVisible();
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));

    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar ajuste de saldo' });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Debitar R$ 50,00' }));
    expect(await within(confirmacao).findByText('Falha inesperada.')).toBeVisible();
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Tentar de novo' }));

    await vi.waitFor(() => {
      expect(chamadas.ajustes).toHaveLength(2);
    });
    expect(chamadas.ajustes[0]).toEqual({
      corpo: { valorCentavos: -5000, motivo: MOTIVO },
      chave: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
    });
    expect(chamadas.ajustes[1]!.chave).toBe(chamadas.ajustes[0]!.chave);
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    await vi.waitFor(() => {
      expect(chamadas.leiturasDetalhe).toBe(2);
    });
  });

  it('crédito envia o valor positivo e cada confirmação tem chave nova', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    for (const _ of [1, 2]) {
      const modal = await abrirAjuste(usuario);
      await usuario.type(within(modal).getByRole('textbox', { name: /Valor/ }), '1000');
      await usuario.type(within(modal).getByRole('textbox', { name: /Motivo/ }), MOTIVO);
      await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));
      const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar ajuste de saldo' });
      await usuario.click(within(confirmacao).getByRole('button', { name: 'Creditar R$ 10,00' }));
      await vi.waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    }

    expect(chamadas.ajustes.map((a) => a.corpo)).toEqual([
      { valorCentavos: 1000, motivo: MOTIVO },
      { valorCentavos: 1000, motivo: MOTIVO },
    ]);
    expect(chamadas.ajustes[1]!.chave).not.toBe(chamadas.ajustes[0]!.chave);
  });

  it('422 PLATAFORMA_AJUSTE_ACIMA_DO_LIMITE mostra o detail com o modal aberto (RF22)', async () => {
    simular({
      ajustar: () =>
        problema(
          422,
          'PLATAFORMA_AJUSTE_ACIMA_DO_LIMITE',
          'O ajuste passa do limite de R$ 10.000,00.',
        ),
    });
    const { usuario } = montar();

    const modal = await abrirAjuste(usuario);
    await preencherDebito(usuario, modal);
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar ajuste de saldo' });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Debitar R$ 50,00' }));

    const reaberto = await screen.findByRole('dialog', { name: 'Ajustar saldo' });
    expect(
      await within(reaberto).findByText('O ajuste passa do limite de R$ 10.000,00.'),
    ).toBeVisible();
    expect(within(reaberto).getByRole('textbox', { name: /Motivo/ })).toHaveValue(MOTIVO);
  });

  it('422 PLATAFORMA_MOTIVO_OBRIGATORIO vai para o campo do motivo (RF22)', async () => {
    simular({
      ajustar: () => problema(422, 'PLATAFORMA_MOTIVO_OBRIGATORIO', 'Explique melhor o motivo.'),
    });
    const { usuario } = montar();

    const modal = await abrirAjuste(usuario);
    await preencherDebito(usuario, modal);
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar ajuste de saldo' });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Debitar R$ 50,00' }));

    const reaberto = await screen.findByRole('dialog', { name: 'Ajustar saldo' });
    const motivo = within(reaberto).getByRole('textbox', { name: /Motivo/ });
    await vi.waitFor(() => {
      expect(motivo).toHaveAccessibleDescription(/Explique melhor o motivo\./);
    });
  });

  it('valor zero e motivo curto mostram erros ligados aos campos (RNF02)', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    const modal = await abrirAjuste(usuario);
    await usuario.type(within(modal).getByRole('textbox', { name: /Motivo/ }), 'curto');
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));

    const valor = within(modal).getByRole('textbox', { name: /Valor/ });
    const motivo = within(modal).getByRole('textbox', { name: /Motivo/ });
    expect(valor).toHaveAttribute('aria-invalid', 'true');
    expect(valor).toHaveAccessibleDescription(/Em reais\. Informe um valor maior que zero\./);
    expect(motivo).toHaveAttribute('aria-invalid', 'true');
    expect(motivo).toHaveAccessibleDescription(/Escreva o motivo com 10 a 500 caracteres\./);
    expect(chamadas.ajustes).toHaveLength(0);

    await usuario.click(within(modal).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('bloquear com motivo chama a rota e atualiza o detalhe (RF24)', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Bloquear' }));
    const modal = await screen.findByRole('dialog', { name: 'Bloquear organização' });
    await usuario.type(within(modal).getByRole('textbox', { name: /Motivo/ }), MOTIVO);
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar bloqueio' });
    expect(within(confirmacao).getByText(MOTIVO)).toBeVisible();
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Bloquear' }));

    await vi.waitFor(() => {
      expect(chamadas.bloqueios).toEqual([{ motivo: MOTIVO }]);
    });
    expect(await screen.findByRole('button', { name: 'Desbloquear' })).toBeVisible();
    expect(screen.getByText(MOTIVO)).toBeVisible();
  });

  it('só leitura: sem "Ajustar saldo" nem "Bloquear" (RF04)', async () => {
    simular();
    montar({ sessao: sessaoPlataforma({ perfil: 'SUPORTE', permissoes: ['plataforma:ler'] }) });

    expect(await screen.findByRole('heading', { name: 'Empresa X' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Ajustar saldo' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Bloquear' })).not.toBeInTheDocument();
  });

  it('404 mostra "Não encontrado" (RF34)', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/plataforma/organizacoes/:id`, () =>
        problema(404, 'PLATAFORMA_ORGANIZACAO_NAO_ENCONTRADA', 'Organização não encontrada.'),
      ),
    );
    montar();

    expect(await screen.findByText('Não encontrado')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Voltar para organizações' })).toHaveAttribute(
      'href',
      '/plataforma/organizacoes',
    );
  });

  it('403 de 2FA mostra "Ativar verificação em duas etapas" (RF03)', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/plataforma/organizacoes/:id`, () =>
        problema(
          403,
          'IDENTIDADE_SEGUNDO_FATOR_OBRIGATORIO',
          'Ative a verificação em duas etapas para continuar.',
        ),
      ),
    );
    montar();

    expect(
      await screen.findByText('Ative a verificação em duas etapas para continuar.'),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Ativar verificação em duas etapas' })).toHaveAttribute(
      'href',
      `/conta/seguranca?obrigatoria=1&voltar=${encodeURIComponent(`/plataforma/organizacoes/${ID_ORGANIZACAO}`)}`,
    );
  });
});
