import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import type { SessaoAtual } from '@/compartilhado/api/gerado/modelos';
import * as toast from '@/compartilhado/ui/toast';
import { FonteFalsa } from '@/testes/fonte-eventos-falsa';
import { CONFIGURACAO_META_DESATIVADA } from '@/testes/meta';
import { carteiraDeTeste, precosDeTeste } from '@/testes/pedidos';
import {
  pagina,
  painelDeTeste,
  provedorDeTeste,
  recargaPlataformaDeTeste,
  sessaoPlataforma,
} from '@/testes/plataforma';
import { criarClienteTeste, organizacaoDeTeste, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { instalarTurnstileFalso, removerTurnstileFalso } from '@/testes/turnstile-falso';
import { navegar, registrarNavegacao } from './navegacao';
import { criarRotas, criarRoteador } from './roteador';

interface Chamadas {
  trocas: unknown[];
  saidas: number;
  lidas: number;
}

/** Contador do sino nos testes; o RF28 troca para mais de 9. */
let totalNaoLidas = 1;

function simularApi(sessao: SessaoAtual | number, chamadas: Chamadas) {
  servidor.use(
    http.get(`${URL_API}/v1/sessao`, () =>
      chamadas.saidas > 0
        ? HttpResponse.json({ detail: 'Entre de novo.' }, { status: 401 })
        : typeof sessao === 'number'
          ? HttpResponse.json(
              { detail: 'Falha ao buscar a sessão.', rastreio: 'r-500' },
              { status: sessao },
            )
          : HttpResponse.json(sessao),
    ),
    http.get(`${URL_API}/v1/carteira`, () =>
      HttpResponse.json(carteiraDeTeste({ saldoDisponivelCentavos: 15000 })),
    ),
    http.get(`${URL_API}/v1/precos`, () => HttpResponse.json(precosDeTeste())),
    http.get(`${URL_API}/v1/meta/configuracao`, () =>
      HttpResponse.json(CONFIGURACAO_META_DESATIVADA),
    ),
    http.get(`${URL_API}/v1/pedidos`, () =>
      HttpResponse.json({ itens: [], pagina: 1, tamanho: 20, total: 0 }),
    ),
    http.get(`${URL_API}/v1/pedidos/:id`, () =>
      HttpResponse.json(
        { codigo: 'PEDIDO_NAO_ENCONTRADO', detail: 'Pedido não encontrado.', rastreio: 'r-404' },
        { status: 404 },
      ),
    ),
    http.get(`${URL_API}/v1/membros`, () =>
      HttpResponse.json({ itens: [], pagina: 1, tamanho: 100, total: 0 }),
    ),
    http.get(`${URL_API}/v1/notificacoes`, () =>
      HttpResponse.json({
        itens: [
          {
            id: 'n1',
            tipo: 'pedido.codigo_recebido',
            titulo: 'Código recebido',
            mensagem: 'O pedido recebeu o código.',
            link: '/pedidos/0193',
            lida: false,
            criadoEm: new Date().toISOString(),
          },
          {
            id: 'n2',
            tipo: 'carteira.recarga',
            titulo: 'Recarga confirmada',
            mensagem: 'R$ 50,00 na carteira.',
            link: null,
            lida: true,
            criadoEm: '2026-12-01T12:00:00Z',
          },
        ],
        total: 2,
        pagina: 1,
        tamanho: 8,
        totalNaoLidas,
      }),
    ),
    http.put(`${URL_API}/v1/sessao/organizacao-ativa`, async ({ request }) => {
      chamadas.trocas.push(await request.json());
      const atual = typeof sessao === 'number' ? sessaoDeTeste() : sessao;
      const nova = atual.organizacoes[1] ?? atual.organizacoes[0];
      return HttpResponse.json({
        ...atual,
        organizacaoAtiva:
          nova === undefined
            ? null
            : organizacaoDeTeste(nova.perfil, { id: nova.id, nome: nova.nome }),
      });
    }),
    http.post(`${URL_API}/v1/autenticacao/sair`, () => {
      chamadas.saidas += 1;
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(`${URL_API}/v1/notificacoes/marcar-todas-lidas`, () => {
      chamadas.lidas += 1;
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(`${URL_API}/v1/notificacoes/:id/lida`, () => {
      chamadas.lidas += 1;
      return new HttpResponse(null, { status: 204 });
    }),
    http.get(`${URL_API}/v1/autenticacao/opcoes`, () =>
      HttpResponse.json({ googleHabilitado: false }),
    ),
    http.get(`${URL_API}/v1/plataforma/painel`, () => HttpResponse.json(painelDeTeste())),
    http.get(`${URL_API}/v1/plataforma/provedores`, () =>
      HttpResponse.json({ itens: [provedorDeTeste()] }),
    ),
    http.get(`${URL_API}/v1/plataforma/recargas`, () =>
      HttpResponse.json(pagina([recargaPlataformaDeTeste({ id: 'abc' })])),
    ),
  );
}

function montar(caminho: string, sessao: SessaoAtual | number = sessaoDeTeste()) {
  const chamadas: Chamadas = { trocas: [], saidas: 0, lidas: 0 };
  simularApi(sessao, chamadas);
  const cliente = criarClienteTeste();
  const roteador = createMemoryRouter(criarRotas(cliente), { initialEntries: [caminho] });
  const usuario = userEvent.setup();
  render(
    <QueryClientProvider client={cliente}>
      <RouterProvider router={roteador} />
    </QueryClientProvider>,
  );
  return { roteador, usuario, chamadas, cliente };
}

function comPerfil(perfil: 'ADMIN' | 'OPERADOR' | 'FINANCEIRO') {
  return sessaoDeTeste({ organizacaoAtiva: organizacaoDeTeste(perfil, { id: 'o1' }) });
}

const menuPrincipal = () => screen.getAllByRole('navigation', { name: 'Menu principal' })[0]!;
/** Cabeçalho do app: o primeiro `banner` (os cartões da página também têm `<header>`). */
const cabecalhoApp = () => screen.getAllByRole('banner')[0]!;

describe('roteador e casca do app', () => {
  beforeEach(() => {
    totalNaoLidas = 1;
    FonteFalsa.criadas = [];
    vi.stubGlobal('EventSource', FonteFalsa);
    instalarTurnstileFalso();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    removerTurnstileFalso();
  });

  it('sem sessão leva à entrada guardando o caminho pedido', async () => {
    const { roteador } = montar('/pedidos', 401);
    expect(await screen.findByRole('heading', { level: 1, name: 'Entrar' })).toBeInTheDocument();
    expect(roteador.state.location.pathname).toBe('/entrar');
    expect(roteador.state.location.search).toBe('?voltar=%2Fpedidos');
  });

  describe('/extensao/conectar (RF01 da spec 010)', () => {
    const ID = 'abcdefghijklmnopabcdefghijklmnop';
    const DESAFIO = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
    const CAMINHO = `/extensao/conectar?extensao=${ID}&desafio=${DESAFIO}&estado=${'e'.repeat(22)}`;

    it('sem sessão leva à entrada guardando os três parâmetros', async () => {
      const { roteador } = montar(CAMINHO, 401);
      await screen.findByRole('heading', { level: 1, name: 'Entrar' });
      expect(new URLSearchParams(roteador.state.location.search).get('voltar')).toBe(CAMINHO);
    });

    it.each(['ADMIN', 'OPERADOR', 'FINANCEIRO'] as const)(
      '%s abre a tela, sem o menu do app',
      async (perfil) => {
        montar(CAMINHO, comPerfil(perfil));
        expect(await screen.findByRole('button', { name: 'Autorizar' })).toBeInTheDocument();
        expect(screen.queryByRole('navigation')).toBeNull();
      },
    );

    it('quem não pode ler pedidos não vê a tela', async () => {
      const { roteador } = montar(CAMINHO, sessaoPlataforma());
      await vi.waitFor(() => {
        expect(roteador.state.location.pathname).not.toBe('/extensao/conectar');
      });
      expect(screen.queryByRole('button', { name: 'Autorizar' })).toBeNull();
    });

    it('cadastro incompleto vai para as telas de acesso', async () => {
      const completa = sessaoDeTeste();
      const { roteador } = montar(CAMINHO, {
        ...completa,
        usuario: { ...completa.usuario, cadastroCompleto: false },
      });
      await vi.waitFor(() => {
        expect(roteador.state.location.pathname).toBe('/completar-cadastro');
      });
    });
  });

  it('Admin vê o menu da organização, o saldo e os atalhos do cabeçalho', async () => {
    montar('/');
    expect(await screen.findByRole('heading', { level: 1, name: 'Olá, Ana' })).toBeInTheDocument();
    const menu = menuPrincipal();
    expect(within(menu).getByRole('link', { name: 'Visão geral' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    for (const item of [
      'Comprar número',
      'Meus pedidos',
      'Contas Meta',
      'Carteira',
      'Equipe',
      'API e webhooks',
    ]) {
      expect(within(menu).getByRole('link', { name: item })).toBeInTheDocument();
    }
    expect(within(menu).queryByRole('link', { name: 'Provedores' })).toBeNull();
    const cabecalho = cabecalhoApp();
    expect(await within(cabecalho).findByText('R$ 150,00')).toBeInTheDocument();
    expect(within(cabecalho).getByRole('link', { name: /Saldo R\$ 150,00/ })).toHaveAttribute(
      'href',
      '/carteira',
    );
    expect(within(cabecalho).getByRole('link', { name: 'Adicionar saldo' })).toHaveAttribute(
      'href',
      '/carteira/recarga',
    );
    expect(screen.getByRole('navigation', { name: 'Trilha' })).toHaveTextContent(
      'Empresa X/Visão geral',
    );
    expect(FonteFalsa.criadas.at(-1)?.url).toBe('http://localhost:3333/v1/eventos');
  });

  it('Operador em /carteira volta ao início e não vê o financeiro', async () => {
    const { roteador } = montar('/carteira', comPerfil('OPERADOR'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Olá, Ana' })).toBeInTheDocument();
    expect(roteador.state.location.pathname).toBe('/');
    const menu = menuPrincipal();
    expect(within(menu).queryByRole('link', { name: 'Carteira' })).toBeNull();
    expect(within(menu).queryByRole('link', { name: 'Equipe' })).toBeNull();
    // Spec 006, ADR-001: o Operador vê as telas da Meta (só leitura e sincronizar).
    expect(within(menu).getByRole('link', { name: 'Contas Meta' })).toBeInTheDocument();
    expect(within(menu).getByRole('link', { name: 'Gestão de BMs' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Adicionar saldo' })).toBeNull();
    expect(
      within(cabecalhoApp()).getByRole('link', { name: 'Comprar número' }),
    ).toBeInTheDocument();
    expect(await within(cabecalhoApp()).findByText('R$ 150,00')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Saldo/ })).toBeNull();
  });

  it('Financeiro vê pedidos e carteira, mas não compra', async () => {
    montar('/pedidos/0193', comPerfil('FINANCEIRO'));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Detalhe do pedido' }),
    ).toBeInTheDocument();
    const menu = menuPrincipal();
    expect(within(menu).getByRole('link', { name: 'Meus pedidos' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(menu).queryByRole('link', { name: 'Comprar número' })).toBeNull();
    expect(within(menu).queryByRole('link', { name: 'Contas Meta' })).toBeNull();
    expect(within(menu).queryByRole('link', { name: 'Gestão de BMs' })).toBeNull();
    expect(within(cabecalhoApp()).queryByRole('link', { name: 'Comprar número' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Adicionar saldo' })).toBeInTheDocument();
  });

  it('e-mail não confirmado e cadastro incompleto vão para as telas de acesso', async () => {
    const semEmail = sessaoDeTeste();
    semEmail.usuario.emailConfirmado = false;
    const primeiro = montar('/pedidos', semEmail);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Confirme seu e-mail' }),
    ).toBeInTheDocument();
    expect(primeiro.roteador.state.location.pathname).toBe('/confirmar-email');
  });

  it('cadastro incompleto vai para completar o cadastro', async () => {
    const incompleto = sessaoDeTeste();
    incompleto.usuario.cadastroCompleto = false;
    const { roteador } = montar('/', incompleto);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Complete seu cadastro' }),
    ).toBeInTheDocument();
    expect(roteador.state.location.pathname).toBe('/completar-cadastro');
  });

  it('usuário só da plataforma começa no painel da plataforma', async () => {
    const cronn = sessaoDeTeste({ organizacaoAtiva: null, organizacoes: [] });
    cronn.usuario.perfilPlataforma = 'SUPER_ADMIN';
    cronn.usuario.doisFatoresAtivo = true;
    const { roteador } = montar('/', cronn);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Painel da plataforma' }),
    ).toBeInTheDocument();
    expect(roteador.state.location.pathname).toBe('/plataforma');
    const menu = menuPrincipal();
    expect(within(menu).queryByRole('link', { name: 'Ajustes e estornos' })).toBeNull();
    expect(within(menu).queryByRole('link', { name: 'Carteira' })).toBeNull();
    expect(screen.queryByText(/Saldo/)).toBeNull();
    expect(screen.getByRole('button', { name: /Organização: Plataforma/ })).toHaveTextContent(
      'Super Admin',
    );
  });

  it('caminho inexistente mostra "Página não encontrada"', async () => {
    montar('/nao-existe');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Página não encontrada' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar ao início' })).toHaveAttribute('href', '/');
  });

  it('erro ao buscar a sessão mostra a página de erro com o código de rastreio', async () => {
    montar('/', 500);
    expect(await screen.findByRole('heading', { name: 'Algo deu errado' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Falha ao buscar a sessão.');
    expect(screen.getByRole('alert')).toHaveTextContent('Código de rastreio: r-500');
  });

  it('troca de organização chama a API, limpa o cache e volta ao início', async () => {
    const { usuario, chamadas, roteador, cliente } = montar('/pedidos');
    await screen.findByRole('heading', { level: 1, name: 'Meus pedidos' });
    const limpar = vi.spyOn(cliente, 'clear');
    await usuario.click(screen.getAllByRole('button', { name: /Organização: Empresa X/ })[0]!);
    expect(await screen.findByRole('menuitem', { name: /Empresa X/ })).toHaveTextContent('(atual)');
    await usuario.click(screen.getByRole('menuitem', { name: /Empresa X/ }));
    expect(chamadas.trocas).toEqual([]);
    await usuario.click(screen.getAllByRole('button', { name: /Organização: Empresa X/ })[0]!);
    await usuario.click(await screen.findByRole('menuitem', { name: /Empresa Y/ }));
    await vi.waitFor(() => {
      expect(roteador.state.location.pathname).toBe('/');
    });
    expect(chamadas.trocas).toEqual([{ organizacaoId: '0193a1b2-0000-7000-8000-000000000002' }]);
    expect(limpar).toHaveBeenCalled();
  });

  it('organização bloqueada: selo no seletor e aviso no layout (RF01, RF03 da 005)', async () => {
    const base = sessaoDeTeste();
    const sessao = sessaoDeTeste({
      organizacoes: base.organizacoes.map((item, indice) =>
        indice === 0 ? { ...item, status: 'BLOQUEADA' } : item,
      ),
    });
    const { usuario } = montar('/', sessao);
    expect(
      await screen.findByText('Esta organização está bloqueada. Fale com o suporte.'),
    ).toBeInTheDocument();
    await usuario.click(screen.getAllByRole('button', { name: /Organização: Empresa X/ })[0]!);
    expect(await screen.findByRole('menuitem', { name: /Empresa X/ })).toHaveTextContent(
      'Bloqueada',
    );
    expect(screen.getByRole('menuitem', { name: /Empresa Y/ })).not.toHaveTextContent('Bloqueada');
  });

  it('troca para organização sem vínculo mostra o detail e recarrega a sessão (RF02 da 005)', async () => {
    let buscasSessao = 0;
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario, roteador } = montar('/pedidos');
    await screen.findByRole('heading', { level: 1, name: 'Meus pedidos' });
    servidor.use(
      http.put(`${URL_API}/v1/sessao/organizacao-ativa`, () =>
        HttpResponse.json(
          {
            codigo: 'ORGANIZACAO_NAO_ENCONTRADA',
            detail: 'Você não faz mais parte desta organização.',
            rastreio: 'r-404',
          },
          { status: 404 },
        ),
      ),
      http.get(`${URL_API}/v1/sessao`, () => {
        buscasSessao += 1;
        return HttpResponse.json(sessaoDeTeste());
      }),
    );
    await usuario.click(screen.getAllByRole('button', { name: /Organização: Empresa X/ })[0]!);
    await usuario.click(await screen.findByRole('menuitem', { name: /Empresa Y/ }));
    await vi.waitFor(() => {
      expect(buscasSessao).toBeGreaterThanOrEqual(1);
    });
    expect(exibir).toHaveBeenCalledWith({
      tom: 'erro',
      titulo: 'Você não faz mais parte desta organização.',
      codigoRastreio: 'r-404',
    });
    expect(roteador.state.location.pathname).toBe('/pedidos');
  });

  it('sair pede confirmação, encerra a sessão e vai para a entrada', async () => {
    const { usuario, chamadas, roteador } = montar('/');
    await screen.findByRole('heading', { level: 1, name: 'Olá, Ana' });
    await usuario.click(screen.getAllByRole('button', { name: /Conta de Ana Souza/ })[0]!);
    await usuario.click(await screen.findByRole('menuitem', { name: 'Sair' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Sair da conta?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Sair' }));
    await vi.waitFor(() => {
      expect(roteador.state.location.pathname).toBe('/entrar');
    });
    expect(chamadas.saidas).toBe(1);
  });

  it('"Minha conta" no menu do usuário leva à conta', async () => {
    const { usuario, roteador } = montar('/');
    await screen.findByRole('heading', { level: 1, name: 'Olá, Ana' });
    await usuario.click(screen.getAllByRole('button', { name: /Conta de Ana Souza/ })[0]!);
    await usuario.click(await screen.findByRole('menuitem', { name: 'Minha conta' }));
    await vi.waitFor(() => {
      expect(roteador.state.location.pathname).toBe('/conta');
    });
  });

  it('notificações mostram não lidas e podem ser marcadas como lidas', async () => {
    const { usuario, chamadas } = montar('/');
    const sino = await screen.findByRole('button', { name: 'Notificações, 1 não lidas' });
    await usuario.click(sino);
    const painel = await screen.findByRole('dialog', { name: 'Notificações' });
    expect(within(painel).getByText('Código recebido')).toBeInTheDocument();
    expect(within(painel).getByText('(não lida)')).toBeInTheDocument();
    expect(within(painel).getByText('agora')).toBeInTheDocument();
    await usuario.click(within(painel).getByRole('button', { name: 'Marcar todas como lidas' }));
    await vi.waitFor(() => {
      expect(chamadas.lidas).toBe(1);
    });
  });

  it('o sino conta até "9+" e "Ver todas" abre a página de notificações (RF28)', async () => {
    totalNaoLidas = 12;
    const { usuario, roteador } = montar('/');
    const sino = await screen.findByRole('button', { name: 'Notificações, 12 não lidas' });
    expect(sino).toHaveTextContent('9+');
    await usuario.click(sino);
    const painel = await screen.findByRole('dialog', { name: 'Notificações' });
    await usuario.click(within(painel).getByRole('link', { name: 'Ver todas' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Notificações' }),
    ).toBeInTheDocument();
    expect(roteador.state.location.pathname).toBe('/notificacoes');
    expect(screen.queryByRole('dialog', { name: 'Notificações' })).toBeNull();
  });

  it('clicar numa notificação com link interno marca como lida e navega', async () => {
    const { usuario, roteador, chamadas } = montar('/');
    await usuario.click(await screen.findByRole('button', { name: 'Notificações, 1 não lidas' }));
    const painel = await screen.findByRole('dialog', { name: 'Notificações' });
    await usuario.click(within(painel).getByRole('button', { name: /Código recebido/ }));
    await vi.waitFor(() => {
      expect(roteador.state.location.pathname).toBe('/pedidos/0193');
    });
    expect(chamadas.lidas).toBe(1);
  });

  it('as páginas da spec 003 carregam sob demanda nas suas rotas', async () => {
    const { roteador } = montar('/pedidos/novo');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Comprar número' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('radio', { name: /^Silver/ })).toBeInTheDocument();
    await roteador.navigate('/pedidos/0193a3f2-2222-7000-8000-000000000001');
    expect(
      await screen.findByRole('heading', { name: 'Pedido não encontrado' }),
    ).toBeInTheDocument();
  });

  it('as páginas da spec 006 carregam sob demanda, para Admin e Operador', async () => {
    const { roteador } = montar('/integracoes/contas-meta', comPerfil('OPERADOR'));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Contas Meta' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('A integração com a Meta não está configurada neste ambiente.'),
    ).toBeInTheDocument();
    await roteador.navigate('/integracoes/bms');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Gestão de BMs' }),
    ).toBeInTheDocument();
    await roteador.navigate('/integracoes/bms/0193a3f2-4444-7000-8000-000000000001');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Conta Meta' }),
    ).toBeInTheDocument();
  });

  it('Financeiro em /integracoes/contas-meta volta ao início', async () => {
    const { roteador } = montar('/integracoes/contas-meta', comPerfil('FINANCEIRO'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Olá, Ana' })).toBeInTheDocument();
    expect(roteador.state.location.pathname).toBe('/');
  });

  it('no celular o menu abre numa gaveta e fecha ao navegar', async () => {
    const { usuario, roteador } = montar('/');
    await screen.findByRole('heading', { level: 1, name: 'Olá, Ana' });
    await usuario.click(screen.getByRole('button', { name: 'Abrir menu' }));
    const gaveta = await screen.findByRole('dialog', { name: 'Menu' });
    await usuario.click(within(gaveta).getByRole('link', { name: 'Carteira' }));
    await vi.waitFor(() => {
      expect(roteador.state.location.pathname).toBe('/carteira');
    });
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull();
    });
  });

  it('o catálogo de componentes existe em desenvolvimento', async () => {
    montar('/_componentes');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Catálogo de componentes' }),
    ).toBeInTheDocument();
  });

  it('/dois-fatores saiu: o segundo fator fica em /entrar/segundo-fator', async () => {
    montar('/dois-fatores');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Página não encontrada' }),
    ).toBeInTheDocument();
  });

  it('com sessão, /entrar vai direto para o voltar (RF21)', async () => {
    const { roteador } = montar('/entrar?voltar=%2Fpedidos');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Meus pedidos' }),
    ).toBeInTheDocument();
    expect(roteador.state.location.pathname).toBe('/pedidos');
  });

  it('voltar externo em /cadastro com sessão leva ao início', async () => {
    const { roteador } = montar('/cadastro?voltar=https%3A%2F%2Fmal.example');
    await screen.findByRole('heading', { level: 1, name: 'Olá, Ana' });
    expect(roteador.state.location.pathname).toBe('/');
  });

  it('/confirmar-email sem token e sem sessão pede para entrar', async () => {
    const { roteador } = montar('/confirmar-email', 401);
    await screen.findByRole('heading', { level: 1, name: 'Entrar' });
    expect(roteador.state.location.search).toBe('?voltar=%2Fconfirmar-email');
  });

  it('organização que exige 2FA leva /organizacao/* à ativação, com aviso no layout', async () => {
    const { roteador } = montar(
      '/organizacao/equipe',
      sessaoDeTeste({}, { exigeSegundoFator: true }),
    );
    expect(
      await screen.findByText('Para acessar esta área, ative a verificação em duas etapas.'),
    ).toBeInTheDocument();
    expect(roteador.state.location.pathname).toBe('/conta/seguranca');
    expect(roteador.state.location.search).toBe('?obrigatoria=1&voltar=%2Forganizacao%2Fequipe');
  });

  it('o aviso de 2FA aparece fora da conta e some com "Agora não" (RF43)', async () => {
    const { usuario } = montar('/', sessaoDeTeste({}, { exigeSegundoFator: true }));
    await screen.findByRole('heading', { level: 1, name: 'Olá, Ana' });
    expect(
      screen.getByText(
        'Ative a verificação em duas etapas para gerenciar equipe, Meta e integrações.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ativar agora' })).toHaveAttribute(
      'href',
      '/conta/seguranca?obrigatoria=1&voltar=%2F',
    );
    await usuario.click(screen.getByRole('button', { name: 'Agora não' }));
    expect(screen.queryByRole('link', { name: 'Ativar agora' })).toBeNull();
  });

  it('perfil de plataforma sem 2FA não abre /plataforma (RF41)', async () => {
    const cronn = sessaoDeTeste({ organizacaoAtiva: null, organizacoes: [] });
    cronn.usuario.perfilPlataforma = 'SUPORTE';
    const { roteador } = montar('/plataforma', cronn);
    await screen.findByText('Para acessar esta área, ative a verificação em duas etapas.');
    expect(roteador.state.location.pathname).toBe('/conta/seguranca');
  });

  it('Suporte vê o menu "Plataforma" com as nove entradas (RF01 da spec 008)', async () => {
    montar('/plataforma', sessaoPlataforma({ perfil: 'SUPORTE', permissoes: ['plataforma:ler'] }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Painel da plataforma' }),
    ).toBeInTheDocument();
    const menu = menuPrincipal();
    const entradas = [
      ['Painel', '/plataforma'],
      ['Provedores', '/plataforma/provedores'],
      ['Preços', '/plataforma/precos'],
      ['Organizações', '/plataforma/organizacoes'],
      ['Usuários', '/plataforma/usuarios'],
      ['Pedidos', '/plataforma/pedidos'],
      ['Recargas', '/plataforma/recargas'],
      ['Landings', '/plataforma/landings'],
      ['Auditoria', '/plataforma/auditoria'],
    ] as const;
    for (const [nome, caminho] of entradas) {
      expect(within(menu).getByRole('link', { name: nome })).toHaveAttribute('href', caminho);
    }
    expect(within(menu).queryByRole('link', { name: 'Ajustes e estornos' })).toBeNull();
  });

  it('Admin de organização não vê o menu "Plataforma" e /plataforma volta ao início (RF01)', async () => {
    const { roteador } = montar('/plataforma', comPerfil('ADMIN'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Olá, Ana' })).toBeInTheDocument();
    expect(roteador.state.location.pathname).toBe('/');
    const menu = menuPrincipal();
    expect(within(menu).queryByRole('link', { name: 'Auditoria' })).toBeNull();
    expect(within(menu).queryByRole('link', { name: 'Provedores' })).toBeNull();
  });

  it('Super Admin sem 2FA em /plataforma/pedidos vai para a segurança com voltar (RF02)', async () => {
    const { roteador } = montar(
      '/plataforma/pedidos',
      sessaoPlataforma({ doisFatoresAtivo: false, permissoes: [] }),
    );
    await screen.findByText('Para acessar esta área, ative a verificação em duas etapas.');
    expect(roteador.state.location.pathname).toBe('/conta/seguranca');
    const busca = new URLSearchParams(roteador.state.location.search);
    expect(busca.get('obrigatoria')).toBe('1');
    expect(busca.get('voltar')).toBe('/plataforma/pedidos');
  });

  it('/admin/provedores leva a /plataforma/provedores (RF05)', async () => {
    const { roteador } = montar('/admin/provedores', sessaoPlataforma());
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Provedores' }),
    ).toBeInTheDocument();
    expect(roteador.state.location.pathname).toBe('/plataforma/provedores');
  });

  it('/admin/recargas/abc leva às recargas em análise com destaque (RF05)', async () => {
    const { roteador } = montar('/admin/recargas/abc', sessaoPlataforma());
    expect(await screen.findByRole('heading', { level: 1, name: 'Recargas' })).toBeInTheDocument();
    expect(roteador.state.location.pathname).toBe('/plataforma/recargas');
    expect(roteador.state.location.search).toBe('?status=EM_ANALISE&destaque=abc');
  });

  it('/admin/provedores sem perfil de plataforma volta ao início (RF05)', async () => {
    const { roteador } = montar('/admin/provedores', comPerfil('ADMIN'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Olá, Ana' })).toBeInTheDocument();
    expect(roteador.state.location.pathname).toBe('/');
  });

  it('criarRoteador registra a navegação usada fora dos componentes', async () => {
    simularApi(401, { trocas: [], saidas: 0, lidas: 0 });
    const roteador = criarRoteador(criarClienteTeste());
    await navegar('/cadastro');
    expect(roteador.state.location.pathname).toBe('/cadastro');
    roteador.dispose();
    registrarNavegacao(null);
  });
});
