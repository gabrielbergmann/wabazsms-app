import { act, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { ProvedorPlataforma } from '@/compartilhado/api/gerado/modelos';
import * as toast from '@/compartilhado/ui/toast';
import { problema, provedorDeTeste, sessaoPlataforma } from '@/testes/plataforma';
import { criarClienteTeste, renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { ESPERA_SALDO_MS, PaginaProvedores } from './pagina-provedores';

const SVN = provedorDeTeste({
  id: null,
  identificador: 'SVN',
  nome: 'SVN',
  configurado: false,
  ativo: false,
  prioridade: 20,
  credenciaisConfiguradas: false,
  saldo: null,
  foraDoRoteamentoAte: '2026-12-08T15:00:00.000Z',
  motivoRetirada: 'Taxa de entrega abaixo do mínimo',
  taxaEntrega: { percentual: 0, amostra: 0, origem: 'PADRAO' },
});

type Responder = (corpo: unknown, id: string) => Response | undefined;

function simular({
  provedores = [provedorDeTeste(), SVN],
  patch,
  saldo,
}: { provedores?: ProvedorPlataforma[]; patch?: Responder; saldo?: () => Response } = {}) {
  const chamadas = {
    leituras: 0,
    patches: [] as { id: string; corpo: unknown }[],
    saldos: [] as string[],
  };
  servidor.use(
    http.get(`${URL_API}/v1/plataforma/provedores`, () => {
      chamadas.leituras += 1;
      return HttpResponse.json({ itens: provedores });
    }),
    http.patch(`${URL_API}/v1/plataforma/provedores/:id`, async ({ request, params }) => {
      const corpo: unknown = await request.json();
      const id = String(params.id);
      chamadas.patches.push({ id, corpo });
      const forcada = patch?.(corpo, id);
      if (forcada !== undefined) return forcada;
      const atual = provedores.find((p) => p.identificador === id)!;
      return HttpResponse.json({ ...atual, ...(corpo as object) });
    }),
    http.post(`${URL_API}/v1/plataforma/provedores/:id/saldo/atualizar`, ({ params }) => {
      chamadas.saldos.push(String(params.id));
      return (
        saldo?.() ??
        HttpResponse.json({ solicitadoEm: '2026-12-08T12:00:00.000Z' }, { status: 202 })
      );
    }),
  );
  return chamadas;
}

function montar(sessao = sessaoPlataforma()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<PaginaProvedores />, { caminho: '/plataforma/provedores', cliente });
}

async function linhaDe(nome: string) {
  const tabela = await screen.findByRole('table', { name: 'Provedores' });
  return within(tabela)
    .getAllByRole('row')
    .find((linha) => within(linha).queryAllByText(nome).length > 0)!;
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('PaginaProvedores', () => {
  it('lista credencial, retirada com motivo, saldo e taxa (RF10)', async () => {
    simular();
    montar();

    const svn = await linhaDe('SVN');
    expect(within(svn).getByText('Não')).toBeVisible();
    expect(within(svn).getByText(/Fora do roteamento até 08\/12\/2026/)).toBeVisible();
    expect(within(svn).getByText('Motivo: Taxa de entrega abaixo do mínimo')).toBeVisible();
    expect(within(svn).getByText('Sem leitura')).toBeVisible();
    expect(within(svn).getByText(/0 tentativas · padrão/)).toBeVisible();

    const sms = await linhaDe('SMS24h');
    expect(within(sms).getByText('Sim')).toBeVisible();
    expect(within(sms).getByText('USD 25,00')).toBeVisible();
    expect(within(sms).getByText(/R\$ 135,80 · lido em 08\/12\/2026/)).toBeVisible();
    expect(within(sms).getByText('88,0%')).toBeVisible();
    expect(within(sms).getByText(/1\.000 tentativas · medida/)).toBeVisible();
    expect(within(sms).getByText('Ativo')).toBeVisible();
  });

  it('prioridade 5 envia PATCH só com { prioridade: 5 } e atualiza a linha (RF11)', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    const linha = await linhaDe('SMS24h');
    const campo = within(linha).getByRole('textbox', { name: 'Prioridade de SMS24h' });
    await usuario.clear(campo);
    await usuario.type(campo, '5');
    await usuario.click(within(linha).getByRole('button', { name: 'Salvar' }));

    await vi.waitFor(() => {
      expect(chamadas.patches).toEqual([{ id: 'SMS24H', corpo: { prioridade: 5 } }]);
    });
    await vi.waitFor(() => {
      expect(within(linha).queryByRole('button', { name: 'Salvar' })).not.toBeInTheDocument();
    });
    expect(campo).toHaveValue('5');
  });

  it('prioridade fora de 1 a 100 mostra o erro e não salva', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    const linha = await linhaDe('SMS24h');
    const campo = within(linha).getByRole('textbox', { name: 'Prioridade de SMS24h' });
    await usuario.clear(campo);
    await usuario.type(campo, '101');

    expect(within(linha).getByText('Use um número de 1 a 100.')).toBeVisible();
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(within(linha).getByRole('button', { name: 'Salvar' })).toBeDisabled();
    expect(chamadas.patches).toHaveLength(0);
  });

  it('desativar pede confirmação antes do PATCH (RF11, ADR-008)', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    const linha = await linhaDe('SMS24h');
    await usuario.click(within(linha).getByRole('switch', { name: 'Ativo: SMS24h' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Desativar provedor' });
    expect(chamadas.patches).toHaveLength(0);

    await usuario.click(within(dialogo).getByRole('button', { name: 'Desativar' }));
    await vi.waitFor(() => {
      expect(chamadas.patches).toEqual([{ id: 'SMS24H', corpo: { ativo: false } }]);
    });
    await vi.waitFor(() => {
      expect(within(linha).getByRole('switch', { name: 'Ativo: SMS24h' })).toHaveAttribute(
        'aria-checked',
        'false',
      );
    });
  });

  it('cancelar a desativação não chama a API', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    const linha = await linhaDe('SMS24h');
    await usuario.click(within(linha).getByRole('switch', { name: 'Ativo: SMS24h' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Desativar provedor' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));

    expect(chamadas.patches).toHaveLength(0);
    expect(within(linha).getByRole('switch', { name: 'Ativo: SMS24h' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
  });

  it('422 PROVEDORES_CREDENCIAL_AUSENTE ao ativar volta o interruptor e mostra o detail (RF14)', async () => {
    const chamadas = simular({
      patch: () =>
        problema(422, 'PROVEDORES_CREDENCIAL_AUSENTE', 'Grave as credenciais antes de ativar.'),
    });
    const { usuario } = montar();

    const linha = await linhaDe('SVN');
    await usuario.click(within(linha).getByRole('switch', { name: 'Ativo: SVN' }));

    expect(await screen.findByText('Grave as credenciais antes de ativar.')).toBeVisible();
    expect(chamadas.patches).toEqual([{ id: 'SVN', corpo: { ativo: true } }]);
    expect(within(linha).getByRole('switch', { name: 'Ativo: SVN' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  it('"Atualizar saldo" chama a rota, mostra o toast e busca a lista de novo após 5 s (RF13)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const exibir = vi.spyOn(toast, 'exibirToast');
    const chamadas = simular();
    const { usuario } = montar();

    const linha = await linhaDe('SMS24h');
    await usuario.click(within(linha).getByRole('button', { name: 'Atualizar saldo' }));

    await vi.waitFor(() => {
      expect(chamadas.saldos).toEqual(['SMS24H']);
    });
    expect(exibir).toHaveBeenCalledWith({
      tom: 'sucesso',
      titulo: 'Atualização do saldo solicitada',
    });
    expect(chamadas.leituras).toBe(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(ESPERA_SALDO_MS - 100);
    });
    expect(chamadas.leituras).toBe(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    await vi.waitFor(() => {
      expect(chamadas.leituras).toBe(2);
    });
  });

  it('erro ao pedir o saldo mostra o detail', async () => {
    simular({
      saldo: () => problema(404, 'PLATAFORMA_PROVEDOR_NAO_ENCONTRADO', 'Provedor não encontrado.'),
    });
    const { usuario } = montar();

    const linha = await linhaDe('SMS24h');
    await usuario.click(within(linha).getByRole('button', { name: 'Atualizar saldo' }));

    expect(await screen.findByText('Provedor não encontrado.')).toBeVisible();
  });

  it('só leitura: sem interruptor, prioridade, "Credenciais" nem "Atualizar saldo" (RF04)', async () => {
    simular();
    montar(sessaoPlataforma({ perfil: 'SUPORTE', permissoes: ['plataforma:ler'] }));

    const linha = await linhaDe('SMS24h');
    expect(within(linha).queryByRole('switch')).not.toBeInTheDocument();
    expect(within(linha).queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Credenciais' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Atualizar saldo' })).not.toBeInTheDocument();
    expect(within(linha).getByText('10')).toBeVisible();
  });

  it('"Credenciais" abre a gaveta do provedor', async () => {
    simular();
    const { usuario } = montar();

    const linha = await linhaDe('SVN');
    await usuario.click(within(linha).getByRole('button', { name: 'Credenciais' }));

    expect(await screen.findByRole('dialog', { name: 'Credenciais de SVN' })).toBeVisible();
  });

  it('erro na leitura mostra o aviso', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/plataforma/provedores`, () =>
        problema(403, 'PLATAFORMA_SOMENTE_LEITURA', 'Seu perfil só pode consultar.'),
      ),
    );
    montar();

    expect(await screen.findByText('Seu perfil só pode consultar.')).toBeVisible();
    expect(screen.getByText('r-plataforma')).toBeVisible();
  });
});
