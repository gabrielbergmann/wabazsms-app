import type { QueryClient } from '@tanstack/react-query';
import { createBrowserRouter, type RouteObject } from 'react-router';
import { Carregando } from '@/compartilhado/ui/carregando';
import {
  rotasAcessoComSessao,
  rotasAcessoPublicas,
  rotasConfirmacaoEmail,
  rotasEntrada,
} from '@/funcionalidades/acesso/rotas';
import { rotasCarteira } from '@/funcionalidades/carteira/rotas';
import { rotasConta } from '@/funcionalidades/conta/rotas';
import { rotasExtensao } from '@/funcionalidades/extensao/rotas';
import { rotasIntegracoesMeta } from '@/funcionalidades/integracoes-meta/rotas';
import { rotasLandings } from '@/funcionalidades/landings/rotas';
import { rotasNotificacoes } from '@/funcionalidades/notificacoes/rotas';
import { rotasOrganizacao } from '@/funcionalidades/organizacao/rotas';
import { rotasPedidos } from '@/funcionalidades/pedidos/rotas';
import { rotasPlataforma } from '@/funcionalidades/plataforma/rotas';
import { rotasVisaoGeral } from '@/funcionalidades/visao-geral/rotas';
import {
  exigirCadastroCompleto,
  exigirSessao,
  exigirSessaoSemToken,
  levarAoInicioCerto,
  protegerRotas,
  redirecionarSeAutenticado,
} from './guardas/guardas';
import { LayoutAcesso } from './layout/layout-acesso';
import { LayoutPrincipal } from './layout/layout-principal';
import { PaginaErro } from './layout/pagina-erro';
import { PaginaNaoEncontrada } from './layout/pagina-nao-encontrada';
import { registrarNavegacao } from './navegacao';

function CarregandoApp() {
  return (
    <div className="grid min-h-full place-items-center">
      <Carregando mostrarRotulo />
    </div>
  );
}

/** Catálogo de componentes: só em desenvolvimento; o build de produção não o inclui. */
const rotasCatalogo: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '_componentes',
        handle: { titulo: 'Catálogo de componentes' },
        lazy: async () => ({
          Component: (await import('./catalogo/pagina-catalogo')).PaginaCatalogo,
        }),
      },
    ]
  : [];

/** Árvore de rotas (spec 001, tabela de rotas). Guardas: sessão → cadastro → perfil. */
export function criarRotas(queryClient: QueryClient): RouteObject[] {
  return [
    {
      ErrorBoundary: PaginaErro,
      HydrateFallback: CarregandoApp,
      children: [
        {
          Component: LayoutAcesso,
          children: [
            { middleware: [redirecionarSeAutenticado(queryClient)], children: rotasEntrada },
            ...rotasAcessoPublicas,
            { middleware: [exigirSessaoSemToken(queryClient)], children: rotasConfirmacaoEmail },
            { middleware: [exigirSessao(queryClient)], children: rotasAcessoComSessao },
            {
              middleware: [exigirSessao(queryClient), exigirCadastroCompleto],
              children: protegerRotas(rotasExtensao),
            },
          ],
        },
        {
          Component: LayoutPrincipal,
          middleware: [exigirSessao(queryClient), exigirCadastroCompleto, levarAoInicioCerto],
          children: protegerRotas([
            ...rotasVisaoGeral,
            ...rotasPedidos,
            ...rotasIntegracoesMeta,
            ...rotasLandings,
            ...rotasCarteira,
            ...rotasOrganizacao,
            ...rotasConta,
            ...rotasNotificacoes,
            ...rotasPlataforma,
          ]),
        },
        ...rotasCatalogo,
        { path: '*', handle: { titulo: 'Página não encontrada' }, Component: PaginaNaoEncontrada },
      ],
    },
  ];
}

export function criarRoteador(queryClient: QueryClient) {
  const roteador = createBrowserRouter(criarRotas(queryClient));
  registrarNavegacao((destino) => roteador.navigate(destino));
  return roteador;
}
