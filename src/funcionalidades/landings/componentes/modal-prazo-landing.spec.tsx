import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getListarLancamentosQueryKey,
  getObterCarteiraQueryKey,
} from '@/compartilhado/api/gerado/hooks/carteira/carteira';
import {
  getListarLandingsQueryKey,
  getListarPublicacoesLandingQueryKey,
  getObterLandingQueryKey,
} from '@/compartilhado/api/gerado/hooks/landings/landings';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { SessaoAtual } from '@/compartilhado/api/gerado/modelos';
import { TEXTO_PEDIR_RECARGA } from '@/compartilhado/ui/atalho-recarga';
import * as toast from '@/compartilhado/ui/toast';
import { resumoCarteiraDeTeste } from '@/testes/carteira';
import {
  ID_LANDING,
  landingPublicadaDeTeste,
  precosLandingDeTeste,
  publicacaoDeTeste,
} from '@/testes/landings';
import {
  criarClienteTeste,
  organizacaoDeTeste,
  renderizar,
  sessaoDeTeste,
} from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { TEXTO_CIENTE_SEM_GARANTIA, TEXTO_SEM_GARANTIA } from '../dominio/regras-landing';
import type { ModoCobranca } from '../hooks/use-cobranca-landing';
import { ModalPrazoLanding } from './modal-prazo-landing';

const PROBLEMA = { 'Content-Type': 'application/problem+json' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

interface Envio {
  corpo: unknown;
  chave: string | null;
}

function Tela({ modo }: { modo: ModoCobranca }) {
  const [aberto, definirAberto] = useState(true);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          definirAberto(true);
        }}
      >
        Reabrir
      </button>
      <ModalPrazoLanding
        idLanding={ID_LANDING}
        modo={modo}
        aberto={aberto}
        aoFechar={() => {
          definirAberto(false);
        }}
      />
    </>
  );
}

/** Preços, saldo de R$ 184,50 e a rota de cobrança com as respostas em ordem. */
function simular(modo: ModoCobranca, respostas: (() => Response)[] = []) {
  const envios: Envio[] = [];
  let precos = 0;
  servidor.use(
    http.get(`${URL_API}/v1/landings/precos`, () => {
      precos += 1;
      return HttpResponse.json(precosLandingDeTeste());
    }),
    http.get(`${URL_API}/v1/carteira`, () => HttpResponse.json(resumoCarteiraDeTeste())),
    http.post(`${URL_API}/v1/landings/:id/${modo}`, async ({ request }) => {
      envios.push({ corpo: await request.json(), chave: request.headers.get('Idempotency-Key') });
      const resposta = respostas[envios.length - 1];
      if (resposta !== undefined) return resposta();
      return HttpResponse.json(
        { landing: landingPublicadaDeTeste(), publicacao: publicacaoDeTeste() },
        { status: 201 },
      );
    }),
  );
  return { envios, precos: () => precos };
}

function montar(modo: ModoCobranca, sessao: SessaoAtual = sessaoDeTeste()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<p>fora</p>, {
    caminho: '/tela',
    cliente,
    rotasExtras: [
      { path: '/tela', element: <Tela modo={modo} /> },
      { path: '/landings/:idLanding', element: <h1>Detalhe aberto</h1> },
      { path: '/landings/:idLanding/editar', element: <h1>Edição aberta</h1> },
    ],
  });
}

function problema(status: number, corpo: Record<string, unknown>) {
  return () => HttpResponse.json(corpo, { status, headers: PROBLEMA });
}

async function escolherEContinuar(
  usuario: ReturnType<typeof montar>['usuario'],
  { marcarCiente = true } = {},
) {
  const modal = await screen.findByRole('dialog');
  await usuario.click(await within(modal).findByRole('radio', { name: /48 horas/ }));
  if (marcarCiente) {
    await usuario.click(within(modal).getByRole('checkbox', { name: TEXTO_CIENTE_SEM_GARANTIA }));
  }
  await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));
  return screen.findByRole('dialog', { name: /^Confirmar/ });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ModalPrazoLanding: publicar', () => {
  it('lista os prazos da API, o saldo após e exige a confirmação do aviso (RF05, RF25)', async () => {
    simular('publicar');
    const { usuario } = montar('publicar');

    const modal = await screen.findByRole('dialog', { name: 'Publicar landing page' });
    const prazos = await within(modal).findAllByRole('radio');
    expect(prazos.map((radio) => radio.closest('label')?.textContent)).toEqual([
      '24 horasR$ 15,00',
      '48 horasR$ 20,00',
      '72 horasR$ 25,00',
    ]);
    expect(within(modal).getByText(TEXTO_SEM_GARANTIA)).toBeVisible();
    const continuar = within(modal).getByRole('button', { name: 'Continuar' });
    expect(continuar).toBeDisabled();

    await usuario.click(within(modal).getByRole('radio', { name: /48 horas/ }));
    expect(within(modal).getByText('Saldo após').nextElementSibling).toHaveTextContent('R$ 164,50');
    expect(within(modal).getByText('R$ 184,50')).toBeVisible();
    expect(continuar).toBeDisabled();
    await usuario.click(within(modal).getByRole('checkbox', { name: TEXTO_CIENTE_SEM_GARANTIA }));
    expect(continuar).toBeEnabled();
  });

  it('publica com prazo, ciência e Idempotency-Key; repete a chave após 500 (RF26, RNF04)', async () => {
    const { envios } = simular('publicar', [
      problema(500, { detail: 'Falha temporária.', codigo: 'ERRO_INESPERADO', rastreio: 'r-1' }),
    ]);
    const { usuario, roteador } = montar('publicar');

    const confirmacao = await escolherEContinuar(usuario);
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Publicar e pagar' }));
    expect(await within(confirmacao).findByText('Falha temporária.')).toBeVisible();
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Publicar e pagar' }));

    await screen.findByRole('heading', { name: 'Detalhe aberto' });
    expect(envios).toHaveLength(2);
    expect(envios[0]?.corpo).toEqual({ prazoHoras: 48, cienteSemGarantia: true });
    expect(envios[0]?.chave).toMatch(UUID);
    expect(envios[1]?.chave).toBe(envios[0]?.chave);
    expect(roteador.state.location.pathname).toBe(`/landings/${ID_LANDING}`);
  });

  it('cada nova confirmação gera outra chave', async () => {
    const { envios } = simular('publicar', [
      problema(500, { detail: 'Falha temporária.', codigo: 'ERRO_INESPERADO' }),
    ]);
    const { usuario } = montar('publicar');

    let confirmacao = await escolherEContinuar(usuario);
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Publicar e pagar' }));
    await within(confirmacao).findByText('Falha temporária.');
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Cancelar' }));

    const modal = await screen.findByRole('dialog', { name: 'Publicar landing page' });
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));
    confirmacao = await screen.findByRole('dialog', { name: 'Confirmar publicação' });
    expect(within(confirmacao).queryByText('Falha temporária.')).not.toBeInTheDocument();
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Publicar e pagar' }));
    await screen.findByRole('heading', { name: 'Detalhe aberto' });
    expect(envios[1]?.chave).toMatch(UUID);
    expect(envios[1]?.chave).not.toBe(envios[0]?.chave);
  });

  it('no sucesso invalida landings, saldo e extrato e avisa (RF27)', async () => {
    simular('publicar');
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario, cliente } = montar('publicar');
    const invalidar = vi.spyOn(cliente, 'invalidateQueries');

    const confirmacao = await escolherEContinuar(usuario);
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Publicar e pagar' }));
    await screen.findByRole('heading', { name: 'Detalhe aberto' });

    const chaves = invalidar.mock.calls.map(([filtro]) => filtro?.queryKey);
    expect(chaves).toEqual(
      expect.arrayContaining([
        getListarLandingsQueryKey(),
        getObterLandingQueryKey(ID_LANDING),
        getListarPublicacoesLandingQueryKey(ID_LANDING),
        getObterCarteiraQueryKey(),
        getListarLancamentosQueryKey(),
      ]),
    );
    expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: 'Landing page publicada' });
    expect(cliente.getQueryData(getObterLandingQueryKey(ID_LANDING))).toMatchObject({
      status: 'PUBLICADA',
    });
  });

  it('saldo insuficiente mostra quanto falta e "Adicionar saldo" para o Admin (RF28)', async () => {
    simular('publicar', [
      problema(422, {
        detail: 'Saldo insuficiente.',
        codigo: 'CARTEIRA_SALDO_INSUFICIENTE',
        faltaCentavos: 350,
      }),
    ]);
    const { usuario } = montar('publicar');
    const confirmacao = await escolherEContinuar(usuario);
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Publicar e pagar' }));

    expect(await within(confirmacao).findByText('R$ 3,50')).toBeVisible();
    expect(within(confirmacao).getByRole('link', { name: 'Adicionar saldo' })).toHaveAttribute(
      'href',
      '/carteira/recarga',
    );
  });

  it('para o Operador, saldo insuficiente pede a quem pode recarregar (RF28)', async () => {
    simular('publicar', [
      problema(422, {
        detail: 'Saldo insuficiente.',
        codigo: 'CARTEIRA_SALDO_INSUFICIENTE',
        faltaCentavos: 350,
      }),
    ]);
    const { usuario } = montar(
      'publicar',
      sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste('OPERADOR') }),
    );
    const confirmacao = await escolherEContinuar(usuario);
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Publicar e pagar' }));

    expect(await within(confirmacao).findByText(TEXTO_PEDIR_RECARGA)).toBeVisible();
    expect(within(confirmacao).queryByRole('link', { name: 'Adicionar saldo' })).toBeNull();
  });

  it('LANDING_INCOMPLETA fecha a confirmação e lista os campos com link (RF28)', async () => {
    simular('publicar', [
      problema(422, {
        detail: 'Falta preencher dados para publicar.',
        codigo: 'LANDING_INCOMPLETA',
        rastreio: 'r-3',
        erros: [{ campo: 'institucional.sobre', mensagem: 'Conte sobre a empresa.' }],
      }),
    ]);
    const { usuario, roteador } = montar('publicar');
    const confirmacao = await escolherEContinuar(usuario);
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Publicar e pagar' }));

    const modal = await screen.findByRole('dialog', { name: 'Publicar landing page' });
    expect(screen.queryByRole('dialog', { name: 'Confirmar publicação' })).toBeNull();
    expect(within(modal).getByText('Falta preencher dados para publicar.')).toBeVisible();
    expect(within(modal).getByText('Conte sobre a empresa.')).toBeVisible();
    await usuario.click(within(modal).getByRole('link', { name: 'Ir para Institucional' }));
    expect(roteador.state.location.pathname).toBe(`/landings/${ID_LANDING}/editar`);
    expect(roteador.state.location.search).toBe('?etapa=institucional');
  });

  it('LANDING_JA_PUBLICADA mostra o detail e o rastreio (RF28)', async () => {
    simular('publicar', [
      problema(409, {
        detail: 'Esta landing já foi publicada.',
        codigo: 'LANDING_JA_PUBLICADA',
        rastreio: 'r-4',
      }),
    ]);
    const { usuario } = montar('publicar');
    const confirmacao = await escolherEContinuar(usuario);
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Publicar e pagar' }));
    expect(await within(confirmacao).findByText('Esta landing já foi publicada.')).toBeVisible();
    expect(within(confirmacao).getByText('r-4')).toBeVisible();
  });

  it('Cancelar fecha o modal; reabrir relê os preços', async () => {
    const { precos } = simular('publicar');
    const { usuario } = montar('publicar');
    const modal = await screen.findByRole('dialog', { name: 'Publicar landing page' });
    await within(modal).findAllByRole('radio');
    await usuario.click(within(modal).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(precos()).toBe(1);

    await usuario.click(screen.getByRole('button', { name: 'Reabrir' }));
    const reaberto = await screen.findByRole('dialog', { name: 'Publicar landing page' });
    await waitFor(() => {
      expect(precos()).toBe(2);
    });
    expect(within(reaberto).getByRole('button', { name: 'Continuar' })).toBeDisabled();
  });
});

describe('ModalPrazoLanding: renovar', () => {
  it('renova sem a caixa de ciência, com prazo e Idempotency-Key (RF29)', async () => {
    const { envios } = simular('renovar');
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar('renovar');

    const modal = await screen.findByRole('dialog', { name: 'Renovar landing page' });
    expect(within(modal).queryByRole('checkbox')).toBeNull();
    expect(within(modal).getByText(TEXTO_SEM_GARANTIA)).toBeVisible();
    const confirmacao = await escolherEContinuar(usuario, { marcarCiente: false });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Renovar e pagar' }));

    await screen.findByRole('heading', { name: 'Detalhe aberto' });
    expect(envios[0]?.corpo).toEqual({ prazoHoras: 48 });
    expect(envios[0]?.chave).toMatch(UUID);
    expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: 'Landing page renovada' });
  });

  it('renovação fora do prazo mostra o detail e relê o detalhe (RF30)', async () => {
    simular('renovar', [
      problema(422, {
        detail: 'A janela de renovação terminou.',
        codigo: 'LANDING_RENOVACAO_FORA_DO_PRAZO',
      }),
    ]);
    const { usuario, cliente } = montar('renovar');
    const invalidar = vi.spyOn(cliente, 'invalidateQueries');
    const confirmacao = await escolherEContinuar(usuario, { marcarCiente: false });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Renovar e pagar' }));

    expect(await within(confirmacao).findByText('A janela de renovação terminou.')).toBeVisible();
    expect(invalidar).toHaveBeenCalledWith({ queryKey: getObterLandingQueryKey(ID_LANDING) });
  });

  it('erro ao ler preços aparece no modal', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/landings/precos`, problema(503, { detail: 'Preços indisponíveis.' })),
      http.get(`${URL_API}/v1/carteira`, () => HttpResponse.json(resumoCarteiraDeTeste())),
    );
    montar('renovar');
    expect(await screen.findByText('Preços indisponíveis.')).toBeVisible();
  });
});
