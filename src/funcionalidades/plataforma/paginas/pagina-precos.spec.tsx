import { fireEvent, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { PrecoNivelPlataforma } from '@/compartilhado/api/gerado/modelos';
import { cotacaoDeTeste, ID_ATOR, problema, sessaoPlataforma } from '@/testes/plataforma';
import { criarClienteTeste, renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaPrecos } from './pagina-precos';

const NIVEIS: PrecoNivelPlataforma[] = [
  { nivel: 'BRONZE', precoCentavos: null, atualizadoEm: null, atualizadoPor: null },
  {
    nivel: 'SILVER',
    precoCentavos: 1_500,
    atualizadoEm: '2026-12-01T12:00:00.000Z',
    atualizadoPor: ID_ATOR,
  },
  {
    nivel: 'GOLD',
    precoCentavos: 2_000,
    atualizadoEm: '2026-12-01T12:00:00.000Z',
    atualizadoPor: ID_ATOR,
  },
];

type Responder = () => Response | undefined;

function simular({
  definirNivel,
  definirLanding,
  cotacao,
}: { definirNivel?: Responder; definirLanding?: Responder; cotacao?: Responder } = {}) {
  const chamadas = {
    niveis: [] as { nivel: string; corpo: unknown }[],
    remocoes: [] as string[],
    landings: [] as { prazo: string; corpo: unknown }[],
    cotacoes: [] as unknown[],
    leiturasNiveis: 0,
  };
  servidor.use(
    http.get(`${URL_API}/v1/plataforma/precos-niveis`, () => {
      chamadas.leiturasNiveis += 1;
      return HttpResponse.json({ itens: NIVEIS });
    }),
    http.get(`${URL_API}/v1/plataforma/precos-landing`, () =>
      HttpResponse.json({
        itens: [
          {
            prazoHoras: 24,
            precoCentavos: 500,
            atualizadoEm: '2026-12-01T12:00:00.000Z',
            atualizadoPor: null,
          },
        ],
      }),
    ),
    http.get(`${URL_API}/v1/plataforma/cotacao-dolar`, () => HttpResponse.json(cotacaoDeTeste())),
    http.put(`${URL_API}/v1/plataforma/precos-niveis/:nivel`, async ({ request, params }) => {
      const corpo: unknown = await request.json();
      chamadas.niveis.push({ nivel: String(params.nivel), corpo });
      return (
        definirNivel?.() ??
        HttpResponse.json({ ...NIVEIS[2], ...(corpo as object), nivel: params.nivel })
      );
    }),
    http.delete(`${URL_API}/v1/plataforma/precos-niveis/:nivel`, ({ params }) => {
      chamadas.remocoes.push(String(params.nivel));
      return new HttpResponse(null, { status: 204 });
    }),
    http.put(`${URL_API}/v1/plataforma/precos-landing/:prazo`, async ({ request, params }) => {
      const corpo: unknown = await request.json();
      chamadas.landings.push({ prazo: String(params.prazo), corpo });
      return (
        definirLanding?.() ??
        HttpResponse.json({
          prazoHoras: 24,
          precoCentavos: 700,
          atualizadoEm: '2026-12-08T12:00:00.000Z',
          atualizadoPor: ID_ATOR,
        })
      );
    }),
    http.put(`${URL_API}/v1/plataforma/cotacao-dolar`, async ({ request }) => {
      const corpo: unknown = await request.json();
      chamadas.cotacoes.push(corpo);
      return (
        cotacao?.() ??
        HttpResponse.json(cotacaoDeTeste({ valor: '5.4321', referenciaEm: '2026-12-03' }))
      );
    }),
  );
  return chamadas;
}

function montar(sessao = sessaoPlataforma()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<PaginaPrecos />, { caminho: '/plataforma/precos', cliente });
}

async function linhaNivel(rotulo: string) {
  const tabela = await screen.findByRole('table', { name: 'Preços por nível' });
  return within(tabela)
    .getAllByRole('row')
    .find((linha) => within(linha).queryByText(rotulo) !== null)!;
}

afterEach(() => {
  vi.useRealTimers();
});

describe('PaginaPrecos', () => {
  it('mostra "Preço padrão" no nível sem preço, quem alterou e quando (RF15)', async () => {
    simular();
    montar();

    const bronze = await linhaNivel('Bronze');
    expect(within(bronze).getByText('Preço padrão')).toBeVisible();
    const gold = await linhaNivel('Gold');
    expect(within(gold).getByText('R$ 20,00')).toBeVisible();
    expect(within(gold).getByText(`por ${ID_ATOR}`)).toBeVisible();
    expect(await screen.findByRole('table', { name: 'Preços da landing por prazo' })).toBeVisible();
    expect(screen.getByText('24 horas')).toBeVisible();
    expect(await screen.findByText('R$ 5,4321')).toBeVisible();
    expect(screen.getByText('Registrada na plataforma')).toBeVisible();
  });

  it('R$ 2,50 no GOLD confirma o atual e o novo e envia { precoCentavos: 250 } (RF16)', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    const gold = await linhaNivel('Gold');
    await usuario.click(within(gold).getByRole('button', { name: 'Editar preço de Gold' }));
    const campo = within(gold).getByRole('textbox', { name: 'Novo preço de Gold' });
    expect(campo).toHaveAccessibleDescription('Em reais.');
    await usuario.clear(campo);
    await usuario.type(campo, '250');
    await usuario.click(within(gold).getByRole('button', { name: 'Salvar' }));

    const dialogo = await screen.findByRole('dialog', { name: 'Confirmar novo preço' });
    expect(within(dialogo).getByText('R$ 20,00')).toBeVisible();
    expect(within(dialogo).getByText('R$ 2,50')).toBeVisible();
    expect(chamadas.niveis).toHaveLength(0);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar preço' }));

    await vi.waitFor(() => {
      expect(chamadas.niveis).toEqual([{ nivel: 'GOLD', corpo: { precoCentavos: 250 } }]);
    });
    await vi.waitFor(() => {
      expect(chamadas.leiturasNiveis).toBe(2);
    });
  });

  it('"Voltar ao preço padrão" confirma e envia DELETE (RF16)', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    const silver = await linhaNivel('Silver');
    await usuario.click(within(silver).getByRole('button', { name: 'Voltar ao preço padrão' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Voltar ao preço padrão' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Voltar ao padrão' }));

    await vi.waitFor(() => {
      expect(chamadas.remocoes).toEqual(['SILVER']);
    });
  });

  it('preço abaixo de R$ 1,00 mostra o erro no campo e não confirma (RNF02)', async () => {
    simular();
    const { usuario } = montar();

    const gold = await linhaNivel('Gold');
    await usuario.click(within(gold).getByRole('button', { name: 'Editar preço de Gold' }));
    const campo = within(gold).getByRole('textbox', { name: 'Novo preço de Gold' });
    await usuario.clear(campo);
    await usuario.type(campo, '50');
    await usuario.click(within(gold).getByRole('button', { name: 'Salvar' }));

    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(campo).toHaveAccessibleDescription(/Informe um preço entre R\$ 1,00 e R\$ 1\.000,00\./);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('400 PLATAFORMA_PRECO_INVALIDO mostra o detail no campo de preço (RF18)', async () => {
    simular({
      definirNivel: () => problema(400, 'PLATAFORMA_PRECO_INVALIDO', 'O preço passa do limite.'),
    });
    const { usuario } = montar();

    const gold = await linhaNivel('Gold');
    await usuario.click(within(gold).getByRole('button', { name: 'Editar preço de Gold' }));
    const campo = within(gold).getByRole('textbox', { name: 'Novo preço de Gold' });
    await usuario.clear(campo);
    await usuario.type(campo, '250');
    await usuario.click(within(gold).getByRole('button', { name: 'Salvar' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Confirmar novo preço' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar preço' }));

    await vi.waitFor(() => {
      expect(campo).toHaveAccessibleDescription(/O preço passa do limite\./);
    });
    expect(campo).toHaveAttribute('aria-invalid', 'true');
  });

  it('outro erro ao salvar aparece num aviso acima da tabela', async () => {
    simular({ definirNivel: () => problema(500, 'ERRO_INTERNO', 'Falha inesperada.') });
    const { usuario } = montar();

    const gold = await linhaNivel('Gold');
    await usuario.click(within(gold).getByRole('button', { name: 'Editar preço de Gold' }));
    await usuario.click(within(gold).getByRole('button', { name: 'Salvar' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Confirmar novo preço' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar preço' }));

    expect(await screen.findByText('Falha inesperada.')).toBeVisible();
  });

  it('editar e cancelar volta ao valor', async () => {
    simular();
    const { usuario } = montar();

    const gold = await linhaNivel('Gold');
    await usuario.click(within(gold).getByRole('button', { name: 'Editar preço de Gold' }));
    await usuario.click(within(gold).getByRole('button', { name: 'Cancelar' }));

    expect(within(gold).getByText('R$ 20,00')).toBeVisible();
  });

  it('salva o preço da landing por prazo (RF16)', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    const tabela = await screen.findByRole('table', { name: 'Preços da landing por prazo' });
    await usuario.click(within(tabela).getByRole('button', { name: 'Editar preço de 24 horas' }));
    const campo = within(tabela).getByRole('textbox', { name: 'Novo preço de 24 horas' });
    await usuario.clear(campo);
    await usuario.type(campo, '700');
    await usuario.click(within(tabela).getByRole('button', { name: 'Salvar' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Confirmar novo preço' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar preço' }));

    await vi.waitFor(() => {
      expect(chamadas.landings).toEqual([{ prazo: '24', corpo: { precoCentavos: 700 } }]);
    });
  });

  it('cotação com 5 casas mostra erro; 5,4321 em 2026-12-03 envia o texto com ponto (RF17)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-08T15:00:00.000Z'));
    const chamadas = simular();
    const { usuario } = montar();

    const valor = await screen.findByRole('textbox', { name: 'Nova cotação' });
    const referencia = screen.getByLabelText('Data de referência');
    await usuario.type(valor, '5,43215');
    fireEvent.change(referencia, { target: { value: '2026-12-03' } });
    await usuario.click(screen.getByRole('button', { name: 'Salvar cotação' }));

    expect(valor).toHaveAttribute('aria-invalid', 'true');
    expect(valor).toHaveAccessibleDescription(/Use no máximo 4 casas decimais\./);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await usuario.clear(valor);
    await usuario.type(valor, '5,4321');
    await usuario.click(screen.getByRole('button', { name: 'Salvar cotação' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Confirmar nova cotação' });
    expect(within(dialogo).getAllByText('R$ 5,4321')).toHaveLength(2);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar cotação' }));

    await vi.waitFor(() => {
      expect(chamadas.cotacoes).toEqual([{ valor: '5.4321', referenciaEm: '2026-12-03' }]);
    });
  });

  it('data de referência no futuro mostra o erro no campo', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-08T15:00:00.000Z'));
    simular();
    const { usuario } = montar();

    const valor = await screen.findByRole('textbox', { name: 'Nova cotação' });
    await usuario.type(valor, '5,4');
    fireEvent.change(screen.getByLabelText('Data de referência'), {
      target: { value: '2026-12-09' },
    });
    await usuario.click(screen.getByRole('button', { name: 'Salvar cotação' }));

    expect(screen.getByLabelText('Data de referência')).toHaveAccessibleDescription(
      'Informe a data de referência, até hoje.',
    );
  });

  it('400 PLATAFORMA_COTACAO_INVALIDA mostra o detail no campo (RF18)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-08T15:00:00.000Z'));
    simular({
      cotacao: () => problema(400, 'PLATAFORMA_COTACAO_INVALIDA', 'Cotação fora da faixa aceita.'),
    });
    const { usuario } = montar();

    const valor = await screen.findByRole('textbox', { name: 'Nova cotação' });
    await usuario.type(valor, '5,4');
    fireEvent.change(screen.getByLabelText('Data de referência'), {
      target: { value: '2026-12-03' },
    });
    await usuario.click(screen.getByRole('button', { name: 'Salvar cotação' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Confirmar nova cotação' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar cotação' }));

    await vi.waitFor(() => {
      expect(valor).toHaveAccessibleDescription(/Cotação fora da faixa aceita\./);
    });
  });

  it('cotação desatualizada mostra o aviso', async () => {
    simular();
    servidor.use(
      http.get(`${URL_API}/v1/plataforma/cotacao-dolar`, () =>
        HttpResponse.json(cotacaoDeTeste({ desatualizada: true, origem: 'AMBIENTE' })),
      ),
    );
    montar();

    expect(await screen.findByText('A cotação do dólar está desatualizada.')).toBeVisible();
    expect(screen.getByText('Configuração do servidor')).toBeVisible();
  });

  it('só leitura: sem "Editar", "Voltar ao preço padrão" nem formulário da cotação (RF04)', async () => {
    simular();
    montar(sessaoPlataforma({ perfil: 'SUPORTE', permissoes: ['plataforma:ler'] }));

    await linhaNivel('Gold');
    expect(await screen.findByText('R$ 5,4321')).toBeVisible();
    expect(screen.queryByRole('button', { name: /Editar/ })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Voltar ao preço padrão' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Nova cotação' })).not.toBeInTheDocument();
  });

  it('erros de leitura aparecem em cada cartão', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/plataforma/precos-niveis`, () =>
        problema(403, 'PLATAFORMA_ACESSO_NEGADO', 'Sem acesso aos preços.'),
      ),
      http.get(`${URL_API}/v1/plataforma/precos-landing`, () =>
        problema(403, 'PLATAFORMA_ACESSO_NEGADO', 'Sem acesso aos preços da landing.'),
      ),
      http.get(`${URL_API}/v1/plataforma/cotacao-dolar`, () =>
        problema(403, 'PLATAFORMA_ACESSO_NEGADO', 'Sem acesso à cotação.'),
      ),
    );
    montar();

    expect(await screen.findByText('Sem acesso aos preços.')).toBeVisible();
    expect(await screen.findByText('Sem acesso aos preços da landing.')).toBeVisible();
    expect(await screen.findByText('Sem acesso à cotação.')).toBeVisible();
  });
});
