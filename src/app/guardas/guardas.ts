import type { QueryClient } from '@tanstack/react-query';
import { createContext, redirect, type MiddlewareFunction, type RouteObject } from 'react-router';
import { organizacaoExigeSegundoFator } from '@/compartilhado/dominio/organizacao';
import { ErroApi } from '@/compartilhado/api/erro-api';
import type { SessaoAtual } from '@/compartilhado/api/gerado/modelos';
import { opcoesConsultaSessao } from '@/compartilhado/api/sessao';
import { perfisDaSessao, somenteDaPlataforma } from '@/compartilhado/dominio/perfis';
import {
  ehDadosRota,
  temPermissao,
  type DadosRota,
  type Permissao,
} from '@/compartilhado/dominio/permissoes';
import { caminhoSeguro } from '@/compartilhado/utilitarios/caminho-seguro';

/** Sessão buscada por `exigirSessao`, lida pelas guardas seguintes. */
export const contextoSessao = createContext<SessaoAtual | null>(null);

function caminhoDaRequisicao(request: Request): string {
  const url = new URL(request.url);
  return `${url.pathname}${url.search}`;
}

/**
 * Sem sessão (401) leva a `/entrar?voltar=<caminho pedido>`. Outros erros sobem para o
 * ErrorBoundary. A sessão fica no cache do TanStack Query (uma chamada, reaproveitada).
 */
export function exigirSessao(queryClient: QueryClient): MiddlewareFunction {
  return async ({ request, context }) => {
    try {
      const sessao = await queryClient.query(opcoesConsultaSessao());
      context.set(contextoSessao, sessao);
    } catch (erro) {
      if (erro instanceof ErroApi && erro.status === 401) {
        throw redirect(`/entrar?voltar=${encodeURIComponent(caminhoDaRequisicao(request))}`);
      }
      throw erro;
    }
  };
}

/** `/confirmar-email` (ADR-008): com `?token=` é pública; sem token exige sessão. */
export function exigirSessaoSemToken(queryClient: QueryClient): MiddlewareFunction {
  const guarda = exigirSessao(queryClient);
  return (argumentos, proximo) => {
    if (new URL(argumentos.request.url).searchParams.has('token')) return;
    return guarda(argumentos, proximo);
  };
}

/**
 * Entrar e cadastro com sessão válida vão direto para `voltar` (RF21). Sem sessão ou sem
 * como saber (API fora do ar), a tela abre e o envio mostra o erro.
 */
export function redirecionarSeAutenticado(queryClient: QueryClient): MiddlewareFunction {
  return async ({ request }) => {
    let autenticado = false;
    try {
      // Sempre pergunta à API: logo depois de sair, o cache ainda tem a sessão encerrada.
      await queryClient.query({ ...opcoesConsultaSessao(), staleTime: 0 });
      autenticado = true;
    } catch (erro) {
      if (!(erro instanceof ErroApi)) throw erro;
    }
    if (autenticado) {
      throw redirect(caminhoSeguro(new URL(request.url).searchParams.get('voltar')));
    }
  };
}

/** E-mail confirmado e cadastro completo (DP-21) antes de qualquer tela do layout principal. */
export const exigirCadastroCompleto: MiddlewareFunction = ({ context }) => {
  const sessao = context.get(contextoSessao);
  if (sessao === null) throw redirect('/entrar');
  if (!sessao.usuario.emailConfirmado) throw redirect('/confirmar-email');
  if (!sessao.usuario.cadastroCompleto) throw redirect('/completar-cadastro');
};

/** Quem é só da plataforma começa em /plataforma em vez da visão geral de organização. */
export const levarAoInicioCerto: MiddlewareFunction = ({ request, context }) => {
  const sessao = context.get(contextoSessao);
  if (sessao !== null && new URL(request.url).pathname === '/' && somenteDaPlataforma(sessao)) {
    throw redirect('/plataforma');
  }
};

/** Sem o perfil exigido, volta ao início (que nunca exige perfil, então não há laço). */
export function exigirPermissao(permissao: Permissao): MiddlewareFunction {
  return ({ context }) => {
    if (!temPermissao(perfisDaSessao(context.get(contextoSessao)), permissao)) {
      throw redirect('/');
    }
  };
}

/** Destino da orientação de 2FA obrigatória (RF41, RF44), voltando depois a `caminho`. */
export function caminhoSegundoFatorObrigatorio(caminho: string): string {
  return `/conta/seguranca?obrigatoria=1&voltar=${encodeURIComponent(caminho)}`;
}

/** A área pede 2FA e a sessão ainda não tem (ADR-007 da spec 002). */
export function faltaSegundoFator(
  sessao: SessaoAtual | null,
  area: NonNullable<DadosRota['segundoFator']>,
): boolean {
  if (sessao === null) return false;
  if (area === 'organizacao') return organizacaoExigeSegundoFator(sessao);
  return sessao.usuario.perfilPlataforma !== null && !sessao.usuario.doisFatoresAtivo;
}

/** Organização e plataforma exigem a verificação em duas etapas (RF41). */
export function exigirSegundoFator(
  area: NonNullable<DadosRota['segundoFator']>,
): MiddlewareFunction {
  return ({ request, context }) => {
    if (faltaSegundoFator(context.get(contextoSessao), area)) {
      throw redirect(caminhoSegundoFatorObrigatorio(caminhoDaRequisicao(request)));
    }
  };
}

/**
 * Aplica `exigirPermissao` (e depois `exigirSegundoFator`) a toda rota que declara
 * `handle.permissao` (e `handle.segundoFator`), em qualquer nível.
 */
export function protegerRotas(rotas: RouteObject[]): RouteObject[] {
  return rotas.map((rota): RouteObject => {
    const filhos = rota.children === undefined ? {} : { children: protegerRotas(rota.children) };
    const handle: unknown = rota.handle;
    if (!ehDadosRota(handle)) return { ...rota, ...filhos } as RouteObject;
    const guardas: MiddlewareFunction[] = [];
    if (handle.permissao !== undefined) guardas.push(exigirPermissao(handle.permissao));
    if (handle.segundoFator !== undefined) guardas.push(exigirSegundoFator(handle.segundoFator));
    if (guardas.length === 0) return { ...rota, ...filhos } as RouteObject;
    return {
      ...rota,
      ...filhos,
      middleware: [...(rota.middleware ?? []), ...guardas],
    } as RouteObject;
  });
}
