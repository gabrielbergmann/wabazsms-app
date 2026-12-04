import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { createMemoryRouter, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import type { SessaoAtual } from '@/compartilhado/api/gerado/modelos';

/** QueryClient de teste: sem novas tentativas, para o erro aparecer na hora. */
export function criarClienteTeste() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } },
  });
}

/** Renderiza com QueryClient e um roteador de memória (para componentes que usam rotas). */
export function renderizar(
  elemento: ReactNode,
  {
    caminho = '/',
    cliente = criarClienteTeste(),
    rotasExtras = [],
    handle,
  }: {
    caminho?: string;
    cliente?: QueryClient;
    rotasExtras?: RouteObject[];
    handle?: unknown;
  } = {},
) {
  const roteador = createMemoryRouter([{ path: '*', element: elemento, handle }, ...rotasExtras], {
    initialEntries: [caminho],
  });
  const usuario = userEvent.setup();
  const resultado = render(
    <QueryClientProvider client={cliente}>
      <RouterProvider router={roteador} />
    </QueryClientProvider>,
  );
  return { ...resultado, usuario, roteador, cliente };
}

type OrganizacaoAtivaTeste = NonNullable<SessaoAtual['organizacaoAtiva']>;
type PerfilTeste = OrganizacaoAtivaTeste['perfil'];
type PermissaoTeste = OrganizacaoAtivaTeste['permissoes'][number];

/** Permissões que a API devolve para cada perfil com a 2FA cumprida (spec 003 da API). */
export const PERMISSOES_POR_PERFIL: Record<PerfilTeste, readonly PermissaoTeste[]> = {
  ADMIN: [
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
  OPERADOR: [
    'organizacao:ler',
    'pedidos:criar',
    'pedidos:ler',
    'carteira:ler-saldo',
    'landings:gerenciar',
    'meta:ler',
  ],
  FINANCEIRO: [
    'organizacao:ler',
    'pedidos:ler',
    'carteira:ler-saldo',
    'carteira:recarregar',
    'carteira:ler-extrato',
  ],
};

/** Organização ativa de teste: permissões do perfil, sem exigir a 2FA. */
export function organizacaoDeTeste(
  perfil: PerfilTeste = 'ADMIN',
  alteracoes: Partial<OrganizacaoAtivaTeste> = {},
): OrganizacaoAtivaTeste {
  return {
    id: '0193a1b2-0000-7000-8000-000000000001',
    nome: 'Empresa X',
    perfil,
    permissoes: [...PERMISSOES_POR_PERFIL[perfil]],
    exigeSegundoFator: false,
    ...alteracoes,
  };
}

/** Sessão de teste; `extrasOrganizacao` altera só a organização ativa padrão. */
export function sessaoDeTeste(
  alteracoes: Partial<SessaoAtual> = {},
  extrasOrganizacao: Partial<OrganizacaoAtivaTeste> = {},
): SessaoAtual {
  const organizacao = organizacaoDeTeste('ADMIN', extrasOrganizacao);
  return {
    usuario: {
      id: '0193a1b2-0000-7000-8000-0000000000aa',
      nome: 'Ana Souza',
      email: 'ana@empresa.com.br',
      emailConfirmado: true,
      cadastroCompleto: true,
      doisFatoresAtivo: false,
      perfilPlataforma: null,
      temSenha: true,
      googleVinculado: false,
      permissoesPlataforma: [],
    },
    organizacaoAtiva: organizacao,
    organizacoes: [
      { id: organizacao.id, nome: organizacao.nome, perfil: 'ADMIN', status: 'ATIVA' },
      {
        id: '0193a1b2-0000-7000-8000-000000000002',
        nome: 'Empresa Y',
        perfil: 'OPERADOR',
        status: 'ATIVA',
      },
    ],
    sessao: { id: '0193a1b2-0000-7000-8000-0000000000ff', expiraEm: '2026-12-10T12:00:00.000Z' },
    ...alteracoes,
  };
}
