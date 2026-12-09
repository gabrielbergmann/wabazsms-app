import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { CarteiraResumo } from '@/compartilhado/api/gerado/modelos';
import { ID_RECARGA, recargaDeTeste, resumoCarteiraDeTeste } from '@/testes/carteira';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { TEXTO_ACEITE_TERMOS, TEXTO_SALDO_SEM_DEVOLUCAO } from '../componentes/passo-termos';
import { PaginaRecarga } from './pagina-recarga';

type Responder = () => Response | undefined;

function problema(status: number, codigo: string, detail: string, extras = {}) {
  return HttpResponse.json(
    { detail, codigo, rastreio: 'r-recarga', ...extras },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

const TERMOS_PENDENTES = resumoCarteiraDeTeste({
  termos: { versaoAtual: '2026-11', url: 'https://wabazsms.test/termos', aceitos: false },
});

function simular({
  carteiras = [resumoCarteiraDeTeste()],
  aceitar,
  criar,
}: { carteiras?: CarteiraResumo[]; aceitar?: Responder; criar?: Responder } = {}) {
  const chamadas = {
    leiturasCarteira: 0,
    aceites: [] as unknown[],
    recargas: [] as { corpo: unknown; chave: string | null }[],
  };
  servidor.use(
    http.get(`${URL_API}/v1/carteira`, () => {
      const carteira = carteiras[Math.min(chamadas.leiturasCarteira, carteiras.length - 1)];
      chamadas.leiturasCarteira += 1;
      return HttpResponse.json(carteira);
    }),
    http.post(`${URL_API}/v1/carteira/termos/aceitar`, async ({ request }) => {
      chamadas.aceites.push(await request.json());
      const forcada = aceitar?.();
      if (forcada !== undefined) return forcada;
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(`${URL_API}/v1/recargas`, async ({ request }) => {
      chamadas.recargas.push({
        corpo: await request.json(),
        chave: request.headers.get('Idempotency-Key'),
      });
      const forcada = criar?.();
      if (forcada !== undefined) return forcada;
      return HttpResponse.json(recargaDeTeste(), { status: 201 });
    }),
  );
  return chamadas;
}

function montar() {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoDeTeste());
  return renderizar(<p>fora</p>, {
    caminho: '/carteira/recarga',
    cliente,
    rotasExtras: [
      { path: '/carteira/recarga', element: <PaginaRecarga /> },
      { path: '/carteira/recargas/:idRecarga', element: <h1>Detalhe aberto</h1> },
    ],
  });
}

type Usuario = ReturnType<typeof montar>['usuario'];

async function abrirConfirmacao(usuario: Usuario, valor = 'R$ 50') {
  await usuario.click(await screen.findByRole('button', { name: valor }));
  await usuario.click(screen.getByRole('button', { name: 'Gerar Pix' }));
  return screen.findByRole('dialog', { name: 'Confirmar recarga' });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PaginaRecarga', () => {
  it('mostra o passo dos Termos com link seguro e aceite obrigatório (RF05)', async () => {
    simular({ carteiras: [TERMOS_PENDENTES] });
    const { usuario } = montar();

    const link = await screen.findByRole('link', {
      name: /Ler os Termos de Uso \(versão 2026-11\)/,
    });
    expect(link).toHaveAttribute('href', 'https://wabazsms.test/termos');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText(TEXTO_SALDO_SEM_DEVOLUCAO)).toBeVisible();
    expect(screen.getByRole('list', { name: 'Etapas' })).toHaveTextContent(/Termos de Uso.*Valor/);
    expect(screen.queryByRole('button', { name: 'Gerar Pix' })).not.toBeInTheDocument();

    const aceitar = screen.getByRole('button', { name: 'Aceitar e continuar' });
    expect(aceitar).toBeDisabled();
    await usuario.click(screen.getByRole('checkbox', { name: TEXTO_ACEITE_TERMOS }));
    expect(aceitar).toBeEnabled();
  });

  it('URL dos Termos que não é http(s) não vira link (RNF04)', async () => {
    simular({
      carteiras: [
        resumoCarteiraDeTeste({
          termos: { versaoAtual: '2026-11', url: 'javascript:alert(1)', aceitos: false },
        }),
      ],
    });
    montar();

    expect(await screen.findByText('Ler os Termos de Uso (versão 2026-11)')).toBeVisible();
    expect(screen.queryByRole('link', { name: /Ler os Termos/ })).not.toBeInTheDocument();
  });

  it('aceita a versão atual e mostra o formulário de valor (RF06)', async () => {
    const chamadas = simular({ carteiras: [TERMOS_PENDENTES, resumoCarteiraDeTeste()] });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('checkbox', { name: TEXTO_ACEITE_TERMOS }));
    await usuario.click(screen.getByRole('button', { name: 'Aceitar e continuar' }));

    expect(await screen.findByRole('button', { name: 'Gerar Pix' })).toBeVisible();
    expect(chamadas.aceites).toEqual([{ versao: '2026-11' }]);
    expect(chamadas.leiturasCarteira).toBe(2);
    const etapas = screen.getByRole('list', { name: 'Etapas' });
    expect(within(etapas).getByText('Valor').closest('li')).toHaveAttribute('aria-current', 'step');
  });

  it('versão desatualizada mostra o detail e volta aos Termos com a versão nova (RF07)', async () => {
    const versaoNova = resumoCarteiraDeTeste({
      termos: { versaoAtual: '2026-12', url: 'https://wabazsms.test/termos', aceitos: false },
    });
    simular({
      carteiras: [TERMOS_PENDENTES, versaoNova],
      aceitar: () =>
        problema(422, 'CARTEIRA_TERMOS_VERSAO_DESATUALIZADA', 'Há uma versão nova dos Termos.'),
    });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('checkbox', { name: TEXTO_ACEITE_TERMOS }));
    await usuario.click(screen.getByRole('button', { name: 'Aceitar e continuar' }));

    expect(await screen.findByText('Há uma versão nova dos Termos.')).toBeVisible();
    expect(
      await screen.findByRole('link', { name: /Ler os Termos de Uso \(versão 2026-12\)/ }),
    ).toBeVisible();
    expect(screen.getByRole('checkbox', { name: TEXTO_ACEITE_TERMOS })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Aceitar e continuar' })).toBeDisabled();
  });

  it('outra recusa do aceite mostra o detail sem reler a carteira', async () => {
    const chamadas = simular({
      carteiras: [TERMOS_PENDENTES],
      aceitar: () => problema(403, 'AUTORIZACAO_NEGADA', 'Você não pode aceitar os Termos.'),
    });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('checkbox', { name: TEXTO_ACEITE_TERMOS }));
    await usuario.click(screen.getByRole('button', { name: 'Aceitar e continuar' }));

    expect(await screen.findByText('Você não pode aceitar os Termos.')).toBeVisible();
    expect(chamadas.leiturasCarteira).toBe(1);
  });

  it('Termos não aceitos ao criar a recarga voltam ao passo dos Termos (RF07)', async () => {
    simular({
      carteiras: [resumoCarteiraDeTeste(), TERMOS_PENDENTES],
      criar: () => problema(422, 'CARTEIRA_TERMOS_NAO_ACEITOS', 'Aceite os Termos antes.'),
    });
    const { usuario } = montar();

    const dialogo = await abrirConfirmacao(usuario);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar recarga' }));

    expect(await screen.findByText('Aceite os Termos antes.')).toBeVisible();
    expect(screen.getByRole('checkbox', { name: TEXTO_ACEITE_TERMOS })).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('valores sugeridos preenchem o valor e fora do limite não chama a API (RF08)', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    expect(await screen.findByRole('group', { name: 'Valores sugeridos' })).toBeVisible();
    for (const rotulo of ['R$ 50', 'R$ 100', 'R$ 200', 'R$ 500']) {
      expect(screen.getByRole('button', { name: rotulo })).toBeVisible();
    }
    await usuario.click(screen.getByRole('button', { name: 'R$ 100' }));
    const campo = screen.getByLabelText('Ou informe outro valor');
    expect(campo).toHaveValue('100,00');
    expect(screen.getByText('Saldo após o pagamento').nextElementSibling).toHaveTextContent(
      /R\$\s284,50/,
    );

    await usuario.clear(campo);
    await usuario.type(campo, '500');
    await usuario.tab();
    expect(await screen.findByText('Informe um valor entre R$ 10,00 e R$ 2.000,00')).toBeVisible();
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    await usuario.click(screen.getByRole('button', { name: 'Gerar Pix' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(chamadas.recargas).toHaveLength(0);
  });

  it('pede o valor quando nada foi escolhido', async () => {
    simular();
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Gerar Pix' }));
    expect(screen.getByText('Escolha ou informe o valor da recarga.')).toBeVisible();
  });

  it('confirma com Idempotency-Key e repete com a mesma chave após 502 (RF09, RF11)', async () => {
    const chamadas = simular({
      criar: () =>
        problema(502, 'PAGAMENTO_COBRANCA_INDISPONIVEL', 'O Pix está indisponível agora.'),
    });
    const { usuario } = montar();

    const dialogo = await abrirConfirmacao(usuario);
    expect(within(dialogo).getByText(/R\$\s50,00/)).toBeVisible();
    expect(within(dialogo).getByText(TEXTO_SALDO_SEM_DEVOLUCAO)).toBeVisible();
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar recarga' }));

    expect(await within(dialogo).findByText('O Pix está indisponível agora.')).toBeVisible();
    expect(within(dialogo).getByText('r-recarga')).toBeVisible();
    await usuario.click(within(dialogo).getByRole('button', { name: 'Tentar de novo' }));
    await vi.waitFor(() => {
      expect(chamadas.recargas).toHaveLength(2);
    });
    expect(chamadas.recargas[0]).toEqual({
      corpo: { valorCentavos: 5000 },
      chave: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
    });
    expect(chamadas.recargas[1]!.chave).toBe(chamadas.recargas[0]!.chave);

    await usuario.click(within(dialogo).getByRole('button', { name: 'Voltar' }));
    await usuario.click(screen.getByRole('button', { name: 'Gerar Pix' }));
    const reaberto = await screen.findByRole('dialog', { name: 'Confirmar recarga' });
    await usuario.click(within(reaberto).getByRole('button', { name: 'Confirmar recarga' }));
    await vi.waitFor(() => {
      expect(chamadas.recargas).toHaveLength(3);
    });
    expect(chamadas.recargas[2]!.chave).not.toBe(chamadas.recargas[0]!.chave);
  });

  it('201 abre o detalhe da recarga e invalida a lista de recargas (RF10)', async () => {
    simular();
    const { usuario, cliente, roteador } = montar();
    const invalidar = vi.spyOn(cliente, 'invalidateQueries');

    const dialogo = await abrirConfirmacao(usuario);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar recarga' }));

    expect(await screen.findByRole('heading', { name: 'Detalhe aberto' })).toBeVisible();
    expect(roteador.state.location.pathname).toBe(`/carteira/recargas/${ID_RECARGA}`);
    const chaves = invalidar.mock.calls.map(([filtro]) => filtro?.queryKey);
    expect(chaves).toEqual(expect.arrayContaining([['/v1/recargas']]));
    expect(cliente.getQueryData([`/v1/recargas/${ID_RECARGA}`])).toEqual(recargaDeTeste());
  });

  it('e-mail não confirmado mostra o atalho para confirmar (RF11)', async () => {
    simular({
      criar: () => problema(403, 'IDENTIDADE_EMAIL_NAO_CONFIRMADO', 'Confirme seu e-mail.'),
    });
    const { usuario } = montar();

    const dialogo = await abrirConfirmacao(usuario);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar recarga' }));

    expect(await within(dialogo).findByText('Confirme seu e-mail.')).toBeVisible();
    expect(within(dialogo).getByRole('link', { name: 'Confirmar e-mail' })).toHaveAttribute(
      'href',
      '/confirmar-email',
    );
  });

  it('cadastro incompleto mostra o atalho para completar (RF11)', async () => {
    simular({
      criar: () => problema(403, 'IDENTIDADE_CADASTRO_INCOMPLETO', 'Complete o cadastro.'),
    });
    const { usuario } = montar();

    const dialogo = await abrirConfirmacao(usuario);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar recarga' }));

    expect(
      await within(dialogo).findByRole('link', { name: 'Completar cadastro' }),
    ).toHaveAttribute('href', '/completar-cadastro');
  });

  it('erros[] do valor voltam para o campo (RF11)', async () => {
    simular({
      criar: () =>
        problema(400, 'CARTEIRA_RECARGA_FORA_DO_LIMITE', 'Valor fora do limite.', {
          erros: [{ campo: 'valorCentavos', mensagem: 'Valor acima do permitido hoje.' }],
        }),
    });
    const { usuario } = montar();

    const dialogo = await abrirConfirmacao(usuario);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Confirmar recarga' }));

    expect(await screen.findByText('Valor acima do permitido hoje.')).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Ou informe outro valor')).toHaveAttribute('aria-invalid', 'true');
  });

  it('falha ao ler a carteira mostra o erro', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/carteira`, () => problema(500, 'ERRO_INTERNO', 'Falhou a leitura.')),
    );
    montar();
    expect(await screen.findByText('Falhou a leitura.')).toBeVisible();
  });
});
