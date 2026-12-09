import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type {
  AtualizarWebhookEntrada,
  EntregaWebhookDetalhe,
  EntregaWebhookResumo,
  Webhook,
} from '@/compartilhado/api/gerado/modelos';
import * as toast from '@/compartilhado/ui/toast';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import {
  AVISO_ROTACIONAR_SEGREDO,
  MENSAGEM_TESTE_ENVIADO,
  MENSAGEM_WEBHOOK_REMOVIDO,
} from '../componentes/configuracao-webhook';
import { MENSAGEM_WEBHOOK_ATUALIZADO } from '../componentes/dialogo-webhook';
import { MENSAGEM_ENTREGA_REENVIADA } from '../componentes/gaveta-entrega';
import { PaginaWebhook } from './pagina-webhook';

const ID = '0193a1b2-0000-7000-8000-00000000w001';
const SEGREDO_NOVO = 'whsec_NOVO-SEGREDO-ROTACIONADO';
const BASE = `${URL_API}/v1/integracoes/webhooks/${ID}`;

function webhook(alteracoes: Partial<Webhook> = {}): Webhook {
  return {
    id: ID,
    url: 'https://exemplo.com.br/ganchos',
    descricao: 'Sistema WABAZ',
    eventos: ['pedido.codigo_recebido', 'pedido.cancelado'],
    ativo: true,
    falhasSeguidas: 0,
    desativadoMotivo: null,
    desativadoEm: null,
    criadoEm: '2026-12-01T12:00:00.000Z',
    atualizadoEm: '2026-12-02T12:00:00.000Z',
    ...alteracoes,
  };
}

function entrega(alteracoes: Partial<EntregaWebhookResumo> = {}): EntregaWebhookResumo {
  return {
    id: 'e-1',
    webhookId: ID,
    eventoId: 'ev-1',
    tipoEvento: 'pedido.codigo_recebido',
    status: 'FALHOU',
    tentativas: 8,
    reenvios: 0,
    ultimoStatusHttp: 500,
    ultimoErro: 'HTTP 500',
    entregueEm: null,
    criadoEm: '2026-12-03T12:00:00.000Z',
    atualizadoEm: '2026-12-03T13:00:00.000Z',
    ...alteracoes,
  };
}

function detalhe(alteracoes: Partial<EntregaWebhookDetalhe> = {}): EntregaWebhookDetalhe {
  return {
    ...entrega(),
    corpo: '{"tipo":"pedido.codigo_recebido","dados":{"mensagem":"<script>alert(1)</script>"}}',
    historicoTentativas: [
      {
        numero: 1,
        statusHttp: 500,
        duracaoMs: 120,
        erro: 'HTTP 500',
        iniciadaEm: '2026-12-03T12:00:00.000Z',
      },
      {
        numero: 2,
        statusHttp: null,
        duracaoMs: 10000,
        erro: null,
        iniciadaEm: '2026-12-03T12:01:00.000Z',
      },
    ],
    ...alteracoes,
  };
}

function problema(status: number, codigo: string, detail: string) {
  return () => HttpResponse.json({ detail, codigo, rastreio: 'r-teste' }, { status });
}

/** API simulada do detalhe do webhook, com estado em memória. */
function simular(inicial: Webhook = webhook(), entregas: EntregaWebhookResumo[] = [entrega()]) {
  let atual = inicial;
  const chamadas = {
    detalhes: 0,
    listas: 0,
    buscasEntregas: [] as URLSearchParams[],
    patches: [] as AtualizarWebhookEntrada[],
    testes: 0,
    rotacoes: 0,
    remocoes: 0,
    reenvios: [] as string[],
    detalhesEntrega: 0,
  };
  servidor.use(
    http.get(BASE, () => {
      chamadas.detalhes += 1;
      return HttpResponse.json(atual);
    }),
    http.get(`${URL_API}/v1/integracoes/webhooks`, () => {
      chamadas.listas += 1;
      return HttpResponse.json({ itens: [atual] });
    }),
    http.patch(BASE, async ({ request }) => {
      const corpo = (await request.json()) as AtualizarWebhookEntrada;
      chamadas.patches.push(corpo);
      atual = { ...atual, ...corpo };
      return HttpResponse.json(atual);
    }),
    http.delete(BASE, () => {
      chamadas.remocoes += 1;
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(`${BASE}/segredo/rotacionar`, () => {
      chamadas.rotacoes += 1;
      return HttpResponse.json({ segredo: SEGREDO_NOVO });
    }),
    http.post(`${BASE}/testar`, () => {
      chamadas.testes += 1;
      return HttpResponse.json({ entregaId: 'e-teste' }, { status: 202 });
    }),
    http.get(`${BASE}/entregas`, ({ request }) => {
      const parametros = new URL(request.url).searchParams;
      chamadas.buscasEntregas.push(parametros);
      const status = parametros.get('status');
      const itens = entregas.filter((item) => status === null || item.status === status);
      return HttpResponse.json({ itens, total: itens.length, pagina: 1, tamanho: 20 });
    }),
    http.get(`${BASE}/entregas/:entregaId`, () => {
      chamadas.detalhesEntrega += 1;
      return HttpResponse.json(detalhe());
    }),
    http.post(`${BASE}/entregas/:entregaId/reenviar`, ({ params }) => {
      chamadas.reenvios.push(String(params.entregaId));
      return HttpResponse.json({ entregaId: String(params.entregaId) }, { status: 202 });
    }),
  );
  return chamadas;
}

function montar(caminho = `/organizacao/api/webhooks/${ID}`, sessao = sessaoDeTeste()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<PaginaWebhook />, {
    caminho,
    cliente,
    rotasExtras: [{ path: '/organizacao/api/webhooks/:idWebhook', element: <PaginaWebhook /> }],
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PaginaWebhook, dados e ações (RF30 a RF35, RF39)', () => {
  it('mostra URL, situação, eventos e a instrução de assinatura (RF39)', async () => {
    simular();
    montar();
    expect(await screen.findByRole('switch', { name: 'Ativo' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Webhook' })).toBeInTheDocument();
    expect(screen.getAllByText('https://exemplo.com.br/ganchos').length).toBeGreaterThan(0);
    expect(screen.getByText('Código recebido', { selector: 'li' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Ativo' })).toHaveAttribute('aria-checked', 'true');
    const instrucao = screen
      .getByRole('heading', { name: 'Verificar a assinatura' })
      .closest('section')!;
    expect(instrucao).toHaveTextContent('X-WabazSMS-Assinatura');
    expect(instrucao).toHaveTextContent('HMAC-SHA256');
    expect(instrucao).toHaveTextContent('X-WabazSMS-Evento-Id');
    expect(screen.queryByText(/entregas seguidas falharam/)).toBeNull();
  });

  it('(RF30) inativo com motivo e 10 falhas mostra o motivo e "10 entregas seguidas falharam."', async () => {
    simular(
      webhook({
        ativo: false,
        falhasSeguidas: 10,
        desativadoMotivo: 'Desativado após 10 entregas seguidas com falha.',
        desativadoEm: '2026-12-03T15:00:00.000Z',
      }),
    );
    montar();
    expect(
      await screen.findByText(/Desativado após 10 entregas seguidas com falha\./),
    ).toBeInTheDocument();
    expect(screen.getByText('10 entregas seguidas falharam.')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Ativo' })).toHaveAttribute('aria-checked', 'false');
  });

  it('(RF31) ligar o interruptor envia { ativo: true } e atualiza o detalhe e a lista', async () => {
    const chamadas = simular(webhook({ ativo: false }));
    const { usuario, cliente } = montar();
    cliente.setQueryData(['/v1/integracoes/webhooks'], { itens: [] });
    await usuario.click(await screen.findByRole('switch', { name: 'Ativo' }));
    await vi.waitFor(() => {
      expect(chamadas.patches).toEqual([{ ativo: true }]);
      expect(screen.getByRole('switch', { name: 'Ativo' })).toHaveAttribute('aria-checked', 'true');
      expect(cliente.getQueryState(['/v1/integracoes/webhooks'])?.isInvalidated).toBe(true);
    });
  });

  it('erro ao alternar mostra o detail em toast', async () => {
    simular();
    servidor.use(
      http.patch(BASE, problema(404, 'WEBHOOK_NAO_ENCONTRADO', 'Webhook não encontrado.')),
    );
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('switch', { name: 'Ativo' }));
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({
        tom: 'erro',
        titulo: 'Webhook não encontrado.',
        codigoRastreio: 'r-teste',
      });
    });
  });

  it('(RF32) editar só a descrição envia só { descricao }', async () => {
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Editar webhook' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Editar webhook' });
    expect(within(dialogo).getByRole('textbox', { name: /URL/ })).toHaveValue(
      'https://exemplo.com.br/ganchos',
    );
    expect(within(dialogo).getByRole('checkbox', { name: /Pedido cancelado/ })).toBeChecked();
    const descricao = within(dialogo).getByRole('textbox', { name: /Descrição/ });
    await usuario.clear(descricao);
    await usuario.type(descricao, 'ERP novo');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar alterações' }));
    await vi.waitFor(() => {
      expect(chamadas.patches).toEqual([{ descricao: 'ERP novo' }]);
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_WEBHOOK_ATUALIZADO });
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(await screen.findByText('ERP novo')).toBeInTheDocument();
  });

  it('editar sem mudar nada só fecha', async () => {
    const chamadas = simular();
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Editar webhook' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Editar webhook' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar alterações' }));
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(chamadas.patches).toEqual([]);
  });

  it('(RF29) editar com URL recusada mostra o detail no campo URL', async () => {
    simular();
    servidor.use(
      http.patch(BASE, problema(400, 'WEBHOOK_URL_NAO_PERMITIDA', 'Use uma URL https pública.')),
    );
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Editar webhook' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Editar webhook' });
    const url = within(dialogo).getByRole('textbox', { name: /URL/ });
    await usuario.clear(url);
    await usuario.type(url, 'http://10.0.0.1');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar alterações' }));
    await vi.waitFor(() => {
      expect(url).toHaveAccessibleDescription(/Use uma URL https pública\./);
    });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
  });

  it('(RF33) rotacionar confirma com o aviso e mostra o novo segredo uma vez', async () => {
    const chamadas = simular();
    const { usuario, cliente } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Rotacionar segredo' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Rotacionar segredo?' });
    expect(confirmacao).toHaveTextContent(AVISO_ROTACIONAR_SEGREDO);
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Rotacionar segredo' }));
    const segredo = await screen.findByRole('dialog', { name: 'Novo segredo do webhook' });
    expect(chamadas.rotacoes).toBe(1);
    expect(segredo).toHaveTextContent(SEGREDO_NOVO);
    expect(segredo).toHaveTextContent(AVISO_ROTACIONAR_SEGREDO);
    await usuario.click(within(segredo).getByRole('button', { name: 'Já copiei' }));
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(cliente.getMutationCache().getAll()).toHaveLength(0);
    });
    expect(document.body).not.toHaveTextContent(SEGREDO_NOVO);
  });

  it('desistir de rotacionar não chama a API', async () => {
    const chamadas = simular();
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Rotacionar segredo' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Rotacionar segredo?' });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Voltar' }));
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(chamadas.rotacoes).toBe(0);
  });

  it('(RF34) enviar teste chama a API, mostra o toast e recarrega as entregas', async () => {
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    await screen.findByText('Código recebido', { selector: 'td' });
    expect(chamadas.buscasEntregas).toHaveLength(1);
    await usuario.click(screen.getByRole('button', { name: 'Enviar teste' }));
    await vi.waitFor(() => {
      expect(chamadas.testes).toBe(1);
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_TESTE_ENVIADO });
      expect(chamadas.buscasEntregas).toHaveLength(2);
    });
  });

  it('(RF34) 422 WEBHOOK_INATIVO mostra o detail', async () => {
    simular();
    servidor.use(
      http.post(`${BASE}/testar`, problema(422, 'WEBHOOK_INATIVO', 'O webhook está inativo.')),
    );
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Enviar teste' }));
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({
        tom: 'erro',
        titulo: 'O webhook está inativo.',
        codigoRastreio: 'r-teste',
      });
    });
  });

  it('(RF35) remover confirma, chama o DELETE e volta para a lista de webhooks', async () => {
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario, roteador } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Remover webhook' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Remover webhook?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Remover webhook' }));
    await vi.waitFor(() => {
      expect(chamadas.remocoes).toBe(1);
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_WEBHOOK_REMOVIDO });
      expect(roteador.state.location.pathname).toBe('/organizacao/api');
      expect(roteador.state.location.search).toBe('?aba=webhooks');
    });
  });

  it('erro ao remover fica na confirmação', async () => {
    simular();
    servidor.use(http.delete(BASE, problema(500, 'INTERNO', 'Falhou ao remover.')));
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Remover webhook' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Remover webhook?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Remover webhook' }));
    expect(await within(dialogo).findByText('Falhou ao remover.')).toBeInTheDocument();
  });

  it('sem integracoes:gerenciar não há ações e o interruptor fica desabilitado', async () => {
    simular();
    montar(undefined, sessaoDeTeste({}, { permissoes: ['organizacao:ler'] }));
    expect(await screen.findByRole('switch', { name: 'Ativo' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Enviar teste' })).toBeNull();
  });

  it('webhook que não existe mostra "Webhook não encontrado" com volta à lista', async () => {
    servidor.use(
      http.get(BASE, problema(404, 'WEBHOOK_NAO_ENCONTRADO', 'Webhook não encontrado.')),
    );
    montar();
    expect(await screen.findByText('Webhook não encontrado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para webhooks' })).toHaveAttribute(
      'href',
      '/organizacao/api?aba=webhooks',
    );
  });

  it('outro erro ao carregar mostra o aviso', async () => {
    servidor.use(http.get(BASE, problema(500, 'INTERNO', 'Falhou ao carregar.')));
    montar();
    expect(await screen.findByText('Falhou ao carregar.')).toBeInTheDocument();
  });
});

describe('PaginaWebhook, entregas (RF36 a RF38)', () => {
  it('(RF36) aplica ?status=FALHOU na consulta e "Atualizar" refaz a consulta', async () => {
    const chamadas = simular(webhook(), [entrega(), entrega({ id: 'e-2', status: 'ENTREGUE' })]);
    const { usuario } = montar(`/organizacao/api/webhooks/${ID}?status=FALHOU`);
    const linha = (await screen.findByText('Falhou', { selector: 'td *' })).closest('tr')!;
    expect(linha).toHaveTextContent('Código recebido');
    expect(linha).toHaveTextContent('8');
    expect(linha).toHaveTextContent('500');
    expect(chamadas.buscasEntregas.at(-1)?.get('status')).toBe('FALHOU');
    expect(screen.queryByText('Entregue', { selector: 'td *' })).toBeNull();
    await usuario.click(screen.getByRole('button', { name: 'Atualizar' }));
    await vi.waitFor(() => {
      expect(chamadas.buscasEntregas).toHaveLength(2);
    });
    expect(chamadas.buscasEntregas.at(-1)?.get('status')).toBe('FALHOU');
  });

  it('filtro sem resultado oferece "Limpar filtros"', async () => {
    const chamadas = simular(webhook(), [entrega()]);
    const { usuario } = montar(
      `/organizacao/api/webhooks/${ID}?status=PENDENTE&tipoEvento=webhook.teste`,
    );
    expect(await screen.findByText('Nenhuma entrega com esses filtros')).toBeInTheDocument();
    expect(chamadas.buscasEntregas.at(-1)?.get('tipoEvento')).toBe('webhook.teste');
    await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(await screen.findByText('Falhou', { selector: 'td *' })).toBeInTheDocument();
  });

  it('sem entregas mostra o estado vazio', async () => {
    simular(webhook(), []);
    montar();
    expect(await screen.findByText('Nenhuma entrega ainda')).toBeInTheDocument();
  });

  it('(RF37, RNF02) a gaveta mostra tentativas e o corpo como texto, sem criar <script>', async () => {
    const chamadas = simular();
    const { usuario } = montar();
    const linha = (await screen.findByText('Falhou', { selector: 'td *' })).closest('tr')!;
    expect(chamadas.detalhesEntrega).toBe(0);
    await usuario.click(linha);
    const gaveta = await screen.findByRole('dialog', { name: 'Entrega do webhook' });
    const tentativas = await within(gaveta).findByRole('list', { name: 'Tentativas da entrega' });
    expect(within(tentativas).getAllByRole('listitem')).toHaveLength(2);
    expect(tentativas).toHaveTextContent('Tentativa 1 · HTTP 500');
    expect(tentativas).toHaveTextContent('120 ms · HTTP 500');
    expect(tentativas).toHaveTextContent('Tentativa 2 · sem resposta');
    expect(gaveta).toHaveTextContent('<script>alert(1)</script>');
    expect(gaveta.querySelector('pre')?.textContent).toContain('"tipo": "pedido.codigo_recebido"');
    expect(document.querySelector('script')).toBeNull();
  });

  it('(RF38) "Reenviar" chama a API, mostra "Entrega reenviada." e recarrega', async () => {
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    await usuario.click((await screen.findByText('Falhou', { selector: 'td *' })).closest('tr')!);
    const gaveta = await screen.findByRole('dialog', { name: 'Entrega do webhook' });
    await usuario.click(await within(gaveta).findByRole('button', { name: 'Reenviar' }));
    await vi.waitFor(() => {
      expect(chamadas.reenvios).toEqual(['e-1']);
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_ENTREGA_REENVIADA });
      expect(chamadas.buscasEntregas).toHaveLength(2);
      expect(chamadas.detalhesEntrega).toBe(2);
    });
  });

  it('reenvio recusado (409) mostra o detail em toast', async () => {
    simular();
    servidor.use(
      http.get(`${BASE}/entregas/:entregaId`, () =>
        HttpResponse.json(
          detalhe({
            status: 'ENTREGUE',
            historicoTentativas: [
              {
                numero: 1,
                statusHttp: 200,
                duracaoMs: 40,
                erro: null,
                iniciadaEm: '2026-12-03T12:00:00.000Z',
              },
            ],
          }),
        ),
      ),
      http.post(
        `${BASE}/entregas/:entregaId/reenviar`,
        problema(409, 'WEBHOOK_ENTREGA_EM_ANDAMENTO', 'Esta entrega ainda está sendo tentada.'),
      ),
    );
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    await usuario.click((await screen.findByText('Falhou', { selector: 'td *' })).closest('tr')!);
    const gaveta = await screen.findByRole('dialog', { name: 'Entrega do webhook' });
    expect(await within(gaveta).findByText(/Tentativa 1 · HTTP 200/)).toBeInTheDocument();
    await usuario.click(within(gaveta).getByRole('button', { name: 'Reenviar' }));
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({
        tom: 'erro',
        titulo: 'Esta entrega ainda está sendo tentada.',
        codigoRastreio: 'r-teste',
      });
    });
    await usuario.keyboard('{Escape}');
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('entrega pendente não oferece "Reenviar"; erro no detalhe mostra o aviso', async () => {
    simular(webhook(), [entrega({ status: 'PENDENTE' })]);
    servidor.use(
      http.get(`${BASE}/entregas/:entregaId`, () =>
        HttpResponse.json(detalhe({ status: 'PENDENTE', historicoTentativas: [] })),
      ),
    );
    const { usuario } = montar();
    await usuario.click((await screen.findByText('Pendente', { selector: 'td *' })).closest('tr')!);
    const gaveta = await screen.findByRole('dialog', { name: 'Entrega do webhook' });
    expect(await within(gaveta).findByText('Nenhuma tentativa ainda.')).toBeInTheDocument();
    expect(within(gaveta).queryByRole('button', { name: 'Reenviar' })).toBeNull();
  });

  it('erro ao abrir a entrega mostra o aviso na gaveta', async () => {
    simular();
    servidor.use(
      http.get(
        `${BASE}/entregas/:entregaId`,
        problema(404, 'WEBHOOK_ENTREGA_NAO_ENCONTRADA', 'Entrega não encontrada.'),
      ),
    );
    const { usuario } = montar();
    await usuario.click((await screen.findByText('Falhou', { selector: 'td *' })).closest('tr')!);
    const gaveta = await screen.findByRole('dialog', { name: 'Entrega do webhook' });
    expect(await within(gaveta).findByText('Entrega não encontrada.')).toBeInTheDocument();
  });

  it('erro ao listar as entregas mostra o aviso', async () => {
    simular();
    servidor.use(http.get(`${BASE}/entregas`, problema(500, 'INTERNO', 'Falhou entregas.')));
    montar();
    expect(await screen.findByText('Falhou entregas.')).toBeInTheDocument();
  });
});
