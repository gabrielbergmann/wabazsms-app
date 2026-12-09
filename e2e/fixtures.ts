import { test as base, expect } from '@playwright/test';
import type {
  CarteiraResumo,
  PaginaNotificacoes,
  PaginaPedidos,
  SessaoAtual,
} from '../src/compartilhado/api/gerado/modelos';
import { URL_API_SIMULADA } from './ambiente';
import { simularSdkFacebook } from './apoio/facebook';
import { simularTurnstile } from './apoio/turnstile';

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface ApiSimulada {
  /** Responde `metodo caminho` (caminho com /v1, query string ignorada) com JSON. */
  responder: (metodo: Metodo, caminho: string, status: number, corpo?: unknown) => Promise<unknown>;
  /**
   * Sessão de administrador (2FA ativa) com organização ativa, saldo, notificações e pedidos
   * vazios (a visão geral lista pedidos) e a integração com a Meta desativada (spec 006).
   */
  entrarComoAdmin: (alteracoes?: Partial<SessaoAtual>) => Promise<void>;
  /** Páginas (caminho) que pediram o script do Turnstile, já simulado (RNF03). */
  pedidosTurnstile: string[];
  /** Páginas (caminho) que pediram o SDK do Facebook, já simulado (spec 006, RNF01). */
  pedidosSdkFacebook: string[];
}

export function sessaoAdmin(alteracoes: Partial<SessaoAtual> = {}): SessaoAtual {
  const organizacao = {
    id: '0193a1b2-0000-7000-8000-000000000001',
    nome: 'Empresa X',
    perfil: 'ADMIN' as const,
  };
  return {
    usuario: {
      id: '0193a1b2-0000-7000-8000-0000000000aa',
      nome: 'Ana Souza',
      email: 'ana@empresa.test',
      emailConfirmado: true,
      cadastroCompleto: true,
      doisFatoresAtivo: true,
      perfilPlataforma: null,
      temSenha: true,
      googleVinculado: false,
      permissoesPlataforma: [],
    },
    // Permissões do Admin com a 2FA cumprida (catálogo da spec 003 da API).
    organizacaoAtiva: {
      ...organizacao,
      exigeSegundoFator: false,
      permissoes: [
        'organizacao:ler',
        'organizacao:editar',
        'equipe:gerenciar',
        'pedidos:criar',
        'pedidos:ler',
        'carteira:ler-saldo',
        'carteira:recarregar',
        'carteira:ler-extrato',
        'landings:gerenciar',
        'meta:ler',
        'meta:gerenciar',
        'integracoes:gerenciar',
      ],
    },
    organizacoes: [{ ...organizacao, status: 'ATIVA' }],
    sessao: { id: '0193a1b2-0000-7000-8000-0000000000ff', expiraEm: '2026-12-31T12:00:00.000Z' },
    ...alteracoes,
  };
}

export const test = base.extend<{ api: ApiSimulada }>({
  api: async ({ context }, use) => {
    const naoTratadas: string[] = [];
    const pedidosTurnstile = await simularTurnstile(context);
    const facebook = await simularSdkFacebook(context);

    // Rede de segurança (registrada primeiro, roda por último): chamada à API sem
    // simulação responde 501 e falha o teste no fim.
    await context.route(`${URL_API_SIMULADA}/**`, (rota) => {
      naoTratadas.push(`${rota.request().method()} ${rota.request().url()}`);
      return rota.fulfill({ status: 501, json: { title: 'Sem simulação no teste', status: 501 } });
    });

    // Tempo real: fluxo vazio, com reconexão adiada para não poluir o teste.
    await context.route(`${URL_API_SIMULADA}/v1/eventos`, (rota) =>
      rota.fulfill({
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
        body: 'retry: 60000\n\n',
      }),
    );

    const responder: ApiSimulada['responder'] = (metodo, caminho, status, corpo) =>
      context.route(
        (url) => url.origin === URL_API_SIMULADA && url.pathname === caminho,
        (rota) =>
          rota.request().method() === metodo
            ? status === 204
              ? rota.fulfill({ status })
              : rota.fulfill({
                  status,
                  json: corpo,
                  headers: status >= 400 ? { 'Content-Type': 'application/problem+json' } : {},
                })
            : rota.fallback(),
      );

    const entrarComoAdmin: ApiSimulada['entrarComoAdmin'] = async (alteracoes) => {
      const carteira: CarteiraResumo = {
        saldoDisponivelCentavos: 15_000,
        saldoReservadoCentavos: 0,
        termos: { versaoAtual: '2026-11', url: '/termos/carteira', aceitos: true },
        recarga: { minimaCentavos: 2_000, maximaCentavos: 500_000 },
      };
      const pedidos: PaginaPedidos = { itens: [], total: 0, pagina: 1, tamanho: 5 };
      const notificacoes: PaginaNotificacoes = {
        itens: [],
        total: 0,
        pagina: 1,
        tamanho: 8,
        totalNaoLidas: 0,
      };
      await responder('GET', '/v1/sessao', 200, sessaoAdmin(alteracoes));
      await responder('GET', '/v1/carteira', 200, carteira);
      await responder('GET', '/v1/notificacoes', 200, notificacoes);
      await responder('GET', '/v1/pedidos', 200, pedidos);
      // A compra lê a configuração da Meta para decidir se mostra "Ativar numa WABA".
      await responder('GET', '/v1/meta/configuracao', 200, {
        habilitado: false,
        appId: null,
        configId: null,
        graphVersao: null,
        embeddedSignupVersao: null,
      });
    };

    // Local e testes: sem Google (o botão não aparece). Um teste pode sobrescrever.
    await responder('GET', '/v1/autenticacao/opcoes', 200, { googleHabilitado: false });

    await use({
      responder,
      entrarComoAdmin,
      pedidosTurnstile,
      pedidosSdkFacebook: facebook.pedidosSdk,
    });
    expect(naoTratadas, 'chamadas à API sem simulação').toEqual([]);
    expect(facebook.outrosPedidos, 'chamadas à Meta fora do SDK simulado').toEqual([]);
  },
});

export { expect };
