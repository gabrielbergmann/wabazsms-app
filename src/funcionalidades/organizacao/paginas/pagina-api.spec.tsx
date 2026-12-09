import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type {
  ChaveApi,
  CriarChaveApiEntrada,
  CriarWebhookEntrada,
  Webhook,
} from '@/compartilhado/api/gerado/modelos';
import * as toast from '@/compartilhado/ui/toast';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { AVISO_REVOGAR_CHAVE, MENSAGEM_CHAVE_REVOGADA } from '../componentes/aba-chaves-api';
import { PaginaApi, urlDocumentacaoApi } from './pagina-api';

const CHAVE_COMPLETA = 'wsms_3f9a1c2b7d40_SEGREDO-QUE-SO-APARECE-UMA-VEZ';
const SEGREDO_WEBHOOK = 'whsec_SEGREDO-DO-WEBHOOK-UMA-VEZ';
const AVISO_API = 'Copie a chave agora. Por segurança, ela não será mostrada de novo.';

function chave(alteracoes: Partial<ChaveApi> = {}): ChaveApi {
  return {
    id: 'k-1',
    nome: 'Integração WABAZ',
    prefixo: 'wsms_3f9a1c2b7d40',
    escopos: ['NUMEROS_COMPRAR', 'PEDIDOS_LER'],
    ipsPermitidos: ['203.0.113.10'],
    situacao: 'ATIVA',
    criadaPor: { id: 'u-ana', nome: 'Ana Souza' },
    criadaEm: '2026-12-01T12:00:00.000Z',
    revogadaEm: null,
    ultimoUsoEm: '2026-12-03T12:00:00.000Z',
    ultimoUsoIp: '203.0.113.10',
    ...alteracoes,
  };
}

function webhook(alteracoes: Partial<Webhook> = {}): Webhook {
  return {
    id: 'w-1',
    url: 'https://exemplo.com.br/ganchos',
    descricao: 'Sistema WABAZ',
    eventos: ['pedido.codigo_recebido'],
    ativo: true,
    falhasSeguidas: 0,
    desativadoMotivo: null,
    desativadoEm: null,
    criadoEm: '2026-12-01T12:00:00.000Z',
    atualizadoEm: '2026-12-01T12:00:00.000Z',
    ...alteracoes,
  };
}

function problema(status: number, codigo: string, detail: string) {
  return () => HttpResponse.json({ detail, codigo, rastreio: 'r-teste' }, { status });
}

type Responder = (() => Response) | undefined;

/** API simulada de chaves e webhooks, com estado em memória. */
function simular(
  respostas: { criarChave?: Responder; criarWebhook?: Responder } = {},
  iniciais: { chaves: object[]; webhooks: Webhook[] } = {
    chaves: [
      chave(),
      chave({
        id: 'k-2',
        nome: 'Antiga',
        prefixo: 'wsms_000000000000',
        situacao: 'REVOGADA',
        ipsPermitidos: [],
        ultimoUsoEm: null,
        ultimoUsoIp: null,
      }),
    ],
    webhooks: [webhook()],
  },
) {
  let chaves = [...iniciais.chaves] as ChaveApi[];
  let webhooks = [...iniciais.webhooks];
  const chamadas = {
    listasChaves: 0,
    listasWebhooks: 0,
    chavesCriadas: [] as CriarChaveApiEntrada[],
    revogadas: [] as string[],
    webhooksCriados: [] as CriarWebhookEntrada[],
  };
  servidor.use(
    http.get(`${URL_API}/v1/integracoes/chaves-api`, () => {
      chamadas.listasChaves += 1;
      return HttpResponse.json({ itens: chaves });
    }),
    http.post(`${URL_API}/v1/integracoes/chaves-api`, async ({ request }) => {
      const corpo = (await request.json()) as CriarChaveApiEntrada;
      chamadas.chavesCriadas.push(corpo);
      if (respostas.criarChave !== undefined) return respostas.criarChave();
      const nova = chave({
        id: 'k-nova',
        nome: corpo.nome,
        escopos: corpo.escopos,
        ipsPermitidos: corpo.ipsPermitidos ?? [],
        ultimoUsoEm: null,
        ultimoUsoIp: null,
      });
      chaves = [nova, ...chaves];
      return HttpResponse.json(
        {
          id: nova.id,
          nome: nova.nome,
          prefixo: nova.prefixo,
          escopos: nova.escopos,
          ipsPermitidos: nova.ipsPermitidos,
          chave: CHAVE_COMPLETA,
          criadaEm: nova.criadaEm,
          aviso: AVISO_API,
        },
        { status: 201 },
      );
    }),
    http.post(`${URL_API}/v1/integracoes/chaves-api/:id/revogar`, ({ params }) => {
      chamadas.revogadas.push(String(params.id));
      chaves = chaves.map((item) =>
        item.id === params.id ? { ...item, situacao: 'REVOGADA' as const } : item,
      );
      return HttpResponse.json(chaves.find((item) => item.id === params.id));
    }),
    http.get(`${URL_API}/v1/integracoes/webhooks`, () => {
      chamadas.listasWebhooks += 1;
      return HttpResponse.json({ itens: webhooks });
    }),
    http.post(`${URL_API}/v1/integracoes/webhooks`, async ({ request }) => {
      const corpo = (await request.json()) as CriarWebhookEntrada;
      chamadas.webhooksCriados.push(corpo);
      if (respostas.criarWebhook !== undefined) return respostas.criarWebhook();
      const novo = webhook({
        id: 'w-novo',
        url: corpo.url,
        descricao: corpo.descricao ?? null,
        eventos: corpo.eventos,
      });
      webhooks = [...webhooks, novo];
      return HttpResponse.json({ ...novo, segredo: SEGREDO_WEBHOOK }, { status: 201 });
    }),
  );
  return chamadas;
}

function montar(caminho = '/organizacao/api', sessao = sessaoDeTeste()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<PaginaApi />, { caminho, cliente });
}

async function linha(texto: string) {
  const celula = await screen.findByText(texto);
  return celula.closest('tr')!;
}

function textoDosCaches(cliente: ReturnType<typeof criarClienteTeste>): string {
  return JSON.stringify([
    cliente
      .getQueryCache()
      .getAll()
      .map((consulta) => consulta.state.data),
    cliente
      .getMutationCache()
      .getAll()
      .map((mutacao) => [mutacao.state.data, mutacao.state.variables]),
  ]);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PaginaApi, link da documentação', () => {
  it('(RF26) o link abre VITE_API_URL + /v1/docs numa aba nova', async () => {
    simular();
    montar();
    const link = screen.getByRole('link', { name: 'Documentação da API' });
    expect(link).toHaveAttribute('href', `${URL_API}/v1/docs`);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await screen.findByText('Integração WABAZ');
  });

  it('não duplica a barra no fim da URL da API', () => {
    expect(urlDocumentacaoApi('https://api.exemplo.com/')).toBe('https://api.exemplo.com/v1/docs');
  });
});

describe('PaginaApi, aba Chaves de API (RF21 a RF25)', () => {
  it('(RF21) lista nome, prefixo, escopos, IPs, situação e uso, sem nenhum segredo', async () => {
    // Mesmo que a API devolvesse um campo a mais, a tabela só mostra o que identifica a chave.
    simular({}, { chaves: [{ ...chave(), chave: CHAVE_COMPLETA }], webhooks: [] });
    montar();
    const ativa = await linha('Integração WABAZ');
    expect(ativa).toHaveTextContent('wsms_3f9a1c2b7d40');
    expect(ativa).toHaveTextContent('Comprar números, cancelar e pedir novo SMS');
    expect(ativa).toHaveTextContent('Consultar pedidos');
    expect(ativa).toHaveTextContent('203.0.113.10');
    expect(ativa).toHaveTextContent('Ativa');
    expect(ativa).toHaveTextContent('por Ana Souza');
    expect(document.body).not.toHaveTextContent(CHAVE_COMPLETA);
    expect(screen.getByRole('tab', { name: 'Chaves de API' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('chave sem IPs e sem uso mostra "Qualquer IP" e "Nunca usada"; revogada sem ações', async () => {
    simular();
    montar();
    const antiga = await linha('Antiga');
    expect(antiga).toHaveTextContent('Qualquer IP');
    expect(antiga).toHaveTextContent('Nunca usada');
    expect(antiga).toHaveTextContent('Revogada');
    expect(within(antiga).queryByRole('button', { name: /Ações/ })).toBeNull();
  });

  it('(RF22, RF23, RNF01) mostra a chave uma vez e a descarta de tudo ao fechar', async () => {
    const chamadas = simular();
    const gravarArmazenamento = vi.spyOn(Storage.prototype, 'setItem');
    const { usuario, cliente } = montar();
    await screen.findByText('Integração WABAZ');
    await usuario.click(screen.getByRole('button', { name: 'Nova chave de API' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Nova chave de API' });
    await usuario.type(within(dialogo).getByRole('textbox', { name: /Nome/ }), 'Meu sistema');
    await usuario.click(within(dialogo).getByRole('checkbox', { name: 'Consultar saldo' }));
    await usuario.click(within(dialogo).getByRole('checkbox', { name: 'Consultar pedidos' }));
    await usuario.type(
      within(dialogo).getByRole('textbox', { name: /IPs permitidos/ }),
      '203.0.113.10{Enter}{Enter}198.51.100.0/24',
    );
    await usuario.click(within(dialogo).getByRole('button', { name: 'Criar chave' }));

    const criada = await screen.findByRole('dialog', { name: 'Chave de API criada' });
    expect(chamadas.chavesCriadas).toEqual([
      {
        nome: 'Meu sistema',
        escopos: ['PEDIDOS_LER', 'CARTEIRA_LER'],
        ipsPermitidos: ['203.0.113.10', '198.51.100.0/24'],
      },
    ]);
    expect(criada).toHaveTextContent(CHAVE_COMPLETA);
    expect(criada).toHaveTextContent(AVISO_API);
    expect(within(criada).getByRole('button', { name: 'Copiar chave' })).toBeInTheDocument();
    expect(chamadas.listasChaves).toBe(1);

    await usuario.click(within(criada).getByRole('button', { name: 'Já copiei' }));
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(chamadas.listasChaves).toBe(2);
      expect(cliente.getMutationCache().getAll()).toHaveLength(0);
    });
    expect(document.body).not.toHaveTextContent(CHAVE_COMPLETA);
    expect(textoDosCaches(cliente)).not.toContain(CHAVE_COMPLETA);
    expect(JSON.stringify(gravarArmazenamento.mock.calls)).not.toContain(CHAVE_COMPLETA);
    expect(window.location.href).not.toContain(CHAVE_COMPLETA);
    expect(await screen.findByText('Meu sistema')).toBeInTheDocument();
  });

  it('valida nome e escopos antes de chamar a API', async () => {
    const chamadas = simular();
    const { usuario } = montar();
    await usuario.click(screen.getByRole('button', { name: 'Nova chave de API' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Nova chave de API' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Criar chave' }));
    expect(await within(dialogo).findByText('Escolha ao menos um escopo.')).toBeInTheDocument();
    expect(within(dialogo).getByText(/Informe um nome com 2 a 80 caracteres/)).toBeInTheDocument();
    expect(chamadas.chavesCriadas).toEqual([]);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('(RF25) 400 API_IPS_INVALIDOS mostra o detail no campo IPs', async () => {
    simular({ criarChave: problema(400, 'API_IPS_INVALIDOS', 'Confira os IPs permitidos.') });
    const { usuario } = montar();
    await usuario.click(screen.getByRole('button', { name: 'Nova chave de API' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Nova chave de API' });
    await usuario.type(within(dialogo).getByRole('textbox', { name: /Nome/ }), 'Meu sistema');
    await usuario.click(within(dialogo).getByRole('checkbox', { name: 'Consultar saldo' }));
    await usuario.type(within(dialogo).getByRole('textbox', { name: /IPs permitidos/ }), 'abc');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Criar chave' }));
    const ips = within(dialogo).getByRole('textbox', { name: /IPs permitidos/ });
    await vi.waitFor(() => {
      expect(ips).toHaveAccessibleDescription(/Confira os IPs permitidos\./);
    });
    expect(ips).toHaveAttribute('aria-invalid', 'true');
  });

  it('(RF25) 422 API_LIMITE_CHAVES mostra o detail num aviso do diálogo', async () => {
    simular({ criarChave: problema(422, 'API_LIMITE_CHAVES', 'A organização já tem 20 chaves.') });
    const { usuario } = montar();
    await usuario.click(screen.getByRole('button', { name: 'Nova chave de API' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Nova chave de API' });
    await usuario.type(within(dialogo).getByRole('textbox', { name: /Nome/ }), 'Meu sistema');
    await usuario.click(within(dialogo).getByRole('checkbox', { name: 'Consultar saldo' }));
    await usuario.click(within(dialogo).getByRole('button', { name: 'Criar chave' }));
    expect(await within(dialogo).findByRole('alert')).toHaveTextContent(
      'A organização já tem 20 chaves.',
    );
    expect(within(dialogo).getByText('r-teste')).toBeInTheDocument();
  });

  it('(RF24) revogar confirma com o aviso, chama a API e a linha vira "Revogada"', async () => {
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    await usuario.click(
      await screen.findByRole('button', { name: 'Ações da chave Integração WABAZ' }),
    );
    await usuario.click(
      within(await screen.findByRole('menu')).getByRole('menuitem', { name: 'Revogar' }),
    );
    const dialogo = await screen.findByRole('dialog', { name: 'Revogar chave de API?' });
    expect(dialogo).toHaveTextContent(AVISO_REVOGAR_CHAVE);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Revogar' }));
    await vi.waitFor(() => {
      expect(chamadas.revogadas).toEqual(['k-1']);
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_CHAVE_REVOGADA });
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    await vi.waitFor(async () => {
      expect(await linha('Integração WABAZ')).toHaveTextContent('Revogada');
    });
  });

  it('chave que sumiu (404) fecha a confirmação, avisa e recarrega', async () => {
    const chamadas = simular();
    servidor.use(
      http.post(
        `${URL_API}/v1/integracoes/chaves-api/:id/revogar`,
        problema(404, 'API_CHAVE_NAO_ENCONTRADA', 'Chave de API não encontrada.'),
      ),
    );
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    await usuario.click(
      await screen.findByRole('button', { name: 'Ações da chave Integração WABAZ' }),
    );
    await usuario.click(
      within(await screen.findByRole('menu')).getByRole('menuitem', { name: 'Revogar' }),
    );
    const dialogo = await screen.findByRole('dialog', { name: 'Revogar chave de API?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Revogar' }));
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({
        tom: 'erro',
        titulo: 'Chave de API não encontrada.',
        codigoRastreio: 'r-teste',
      });
      expect(chamadas.listasChaves).toBe(2);
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('outro erro ao revogar fica na confirmação', async () => {
    simular();
    servidor.use(
      http.post(
        `${URL_API}/v1/integracoes/chaves-api/:id/revogar`,
        problema(500, 'INTERNO', 'Falhou ao revogar.'),
      ),
    );
    const { usuario } = montar();
    await usuario.click(
      await screen.findByRole('button', { name: 'Ações da chave Integração WABAZ' }),
    );
    await usuario.click(
      within(await screen.findByRole('menu')).getByRole('menuitem', { name: 'Revogar' }),
    );
    const dialogo = await screen.findByRole('dialog', { name: 'Revogar chave de API?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Revogar' }));
    expect(await within(dialogo).findByText('Falhou ao revogar.')).toBeInTheDocument();
    await usuario.click(within(dialogo).getByRole('button', { name: 'Voltar' }));
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('lista vazia oferece criar a primeira chave', async () => {
    simular({}, { chaves: [], webhooks: [] });
    const { usuario } = montar();
    expect(await screen.findByText('Nenhuma chave de API')).toBeInTheDocument();
    const botoes = screen.getAllByRole('button', { name: 'Nova chave de API' });
    await usuario.click(botoes.at(-1)!);
    expect(await screen.findByRole('dialog', { name: 'Nova chave de API' })).toBeInTheDocument();
  });

  it('sem integracoes:gerenciar não há criar nem ações', async () => {
    simular();
    montar('/organizacao/api', sessaoDeTeste({}, { permissoes: ['organizacao:ler'] }));
    expect(await screen.findByText('Integração WABAZ')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nova chave de API' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Ações da chave/ })).toBeNull();
  });

  it('erro ao listar mostra o aviso com o detail', async () => {
    servidor.use(
      http.get(
        `${URL_API}/v1/integracoes/chaves-api`,
        problema(500, 'INTERNO', 'Falhou ao listar.'),
      ),
    );
    montar();
    expect(await screen.findByText('Falhou ao listar.')).toBeInTheDocument();
  });
});

describe('PaginaApi, aba Webhooks (RF27 a RF29)', () => {
  it('(RF27) lista URL, descrição, eventos, situação e falhas; a linha leva ao detalhe', async () => {
    simular(
      {},
      {
        chaves: [],
        webhooks: [
          webhook(),
          webhook({
            id: 'w-2',
            url: 'https://outro.com/x',
            descricao: null,
            ativo: false,
            falhasSeguidas: 3,
          }),
        ],
      },
    );
    const { usuario, roteador } = montar('/organizacao/api?aba=webhooks');
    const primeiro = await linha('https://exemplo.com.br/ganchos');
    expect(primeiro).toHaveTextContent('Sistema WABAZ');
    expect(primeiro).toHaveTextContent('Código recebido');
    expect(primeiro).toHaveTextContent('Ativo');
    const segundo = await linha('https://outro.com/x');
    expect(segundo).toHaveTextContent('Inativo');
    expect(segundo).toHaveTextContent('3');
    await usuario.click(primeiro);
    expect(roteador.state.location.pathname).toBe('/organizacao/api/webhooks/w-1');
  });

  it('trocar de aba vai para a URL e muda o botão do cabeçalho', async () => {
    simular();
    const { usuario, roteador } = montar();
    await screen.findByText('Integração WABAZ');
    await usuario.click(screen.getByRole('tab', { name: 'Webhooks' }));
    expect(await screen.findByText('https://exemplo.com.br/ganchos')).toBeInTheDocument();
    expect(roteador.state.location.search).toBe('?aba=webhooks');
    expect(screen.getByRole('button', { name: 'Novo webhook' })).toBeInTheDocument();
  });

  it('(RF27, RF28) cadastra e mostra o segredo uma vez, que some ao fechar', async () => {
    const chamadas = simular();
    const { usuario, cliente } = montar('/organizacao/api?aba=webhooks');
    await screen.findByText('https://exemplo.com.br/ganchos');
    await usuario.click(screen.getByRole('button', { name: 'Novo webhook' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Novo webhook' });
    await usuario.type(within(dialogo).getByRole('textbox', { name: /URL/ }), 'https://novo.com/g');
    await usuario.click(within(dialogo).getByRole('checkbox', { name: /Recarga confirmada/ }));
    await usuario.click(within(dialogo).getByRole('checkbox', { name: /Número obtido/ }));
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cadastrar webhook' }));

    const criado = await screen.findByRole('dialog', { name: 'Webhook cadastrado' });
    expect(chamadas.webhooksCriados).toEqual([
      {
        url: 'https://novo.com/g',
        eventos: ['pedido.numero_obtido', 'carteira.recarga_confirmada'],
      },
    ]);
    expect(criado).toHaveTextContent(SEGREDO_WEBHOOK);
    expect(within(criado).getByRole('button', { name: 'Copiar segredo' })).toBeInTheDocument();

    await usuario.keyboard('{Escape}');
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(chamadas.listasWebhooks).toBe(2);
      expect(cliente.getMutationCache().getAll()).toHaveLength(0);
    });
    expect(document.body).not.toHaveTextContent(SEGREDO_WEBHOOK);
    expect(textoDosCaches(cliente)).not.toContain(SEGREDO_WEBHOOK);
    expect(await screen.findByText('https://novo.com/g')).toBeInTheDocument();
  });

  it('(RF29) 400 WEBHOOK_URL_NAO_PERMITIDA mostra o detail no campo URL', async () => {
    simular({
      criarWebhook: problema(400, 'WEBHOOK_URL_NAO_PERMITIDA', 'Use uma URL https pública.'),
    });
    const { usuario } = montar('/organizacao/api?aba=webhooks');
    await usuario.click(await screen.findByRole('button', { name: 'Novo webhook' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Novo webhook' });
    await usuario.type(within(dialogo).getByRole('textbox', { name: /URL/ }), 'http://localhost');
    await usuario.click(within(dialogo).getByRole('checkbox', { name: /Pedido cancelado/ }));
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cadastrar webhook' }));
    const url = within(dialogo).getByRole('textbox', { name: /URL/ });
    await vi.waitFor(() => {
      expect(url).toHaveAccessibleDescription(/Use uma URL https pública\./);
    });
  });

  it('(RF29) 422 WEBHOOK_LIMITE mostra o detail num aviso do diálogo', async () => {
    simular({ criarWebhook: problema(422, 'WEBHOOK_LIMITE', 'A organização já tem 10 webhooks.') });
    const { usuario } = montar('/organizacao/api?aba=webhooks');
    await usuario.click(await screen.findByRole('button', { name: 'Novo webhook' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Novo webhook' });
    await usuario.type(within(dialogo).getByRole('textbox', { name: /URL/ }), 'https://x.com');
    await usuario.click(within(dialogo).getByRole('checkbox', { name: /Pedido cancelado/ }));
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cadastrar webhook' }));
    expect(await within(dialogo).findByRole('alert')).toHaveTextContent(
      'A organização já tem 10 webhooks.',
    );
  });

  it('erro de validação com erros[] vai para o campo', async () => {
    simular({
      criarWebhook: () =>
        HttpResponse.json(
          {
            detail: 'Confira os campos.',
            codigo: 'VALIDACAO_ENTRADA_INVALIDA',
            erros: [{ campo: 'descricao', mensagem: 'Descrição longa demais.' }],
          },
          { status: 400 },
        ),
    });
    const { usuario } = montar('/organizacao/api?aba=webhooks');
    await usuario.click(await screen.findByRole('button', { name: 'Novo webhook' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Novo webhook' });
    await usuario.type(within(dialogo).getByRole('textbox', { name: /URL/ }), 'https://x.com');
    await usuario.type(within(dialogo).getByRole('textbox', { name: /Descrição/ }), 'Oi');
    await usuario.click(within(dialogo).getByRole('checkbox', { name: /Pedido cancelado/ }));
    await usuario.click(within(dialogo).getByRole('checkbox', { name: /Pedido cancelado/ }));
    await usuario.click(within(dialogo).getByRole('checkbox', { name: /Pedido expirado/ }));
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cadastrar webhook' }));
    expect(await within(dialogo).findByText('Descrição longa demais.')).toBeInTheDocument();
  });

  it('lista vazia de webhooks oferece o cadastro', async () => {
    simular({}, { chaves: [], webhooks: [] });
    const { usuario } = montar('/organizacao/api?aba=webhooks');
    expect(await screen.findByText('Nenhum webhook cadastrado')).toBeInTheDocument();
    await usuario.click(screen.getAllByRole('button', { name: 'Novo webhook' }).at(-1)!);
    expect(await screen.findByRole('dialog', { name: 'Novo webhook' })).toBeInTheDocument();
  });

  it('erro ao listar webhooks mostra o aviso', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/integracoes/webhooks`, problema(500, 'INTERNO', 'Falhou webhooks.')),
    );
    montar('/organizacao/api?aba=webhooks');
    expect(await screen.findByText('Falhou webhooks.')).toBeInTheDocument();
  });
});
