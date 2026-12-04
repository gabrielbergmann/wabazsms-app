import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { chaveSessao } from '@/compartilhado/api/sessao';
import { navegar } from './navegacao';
import { criarTratadorErroGlobal } from './tratar-erro-global';

/** Nova tentativa só em leitura com falha de rede ou 5xx, no máximo 2 (consumo-api). */
export function deveTentarDeNovo(falhas: number, erro: unknown): boolean {
  if (falhas >= 2) return false;
  if (!(erro instanceof ErroApi)) return false;
  return erro.semConexao || erro.status >= 500;
}

export function criarClienteConsultas(
  dependencias: { navegar: (destino: string) => Promise<void> } = { navegar },
) {
  const tratarErro = criarTratadorErroGlobal({
    limparCache: () => {
      cliente.clear();
    },
    navegar: dependencias.navegar,
    caminhoAtual: () => `${window.location.pathname}${window.location.search}`,
    recarregarSessao: () => {
      void cliente.invalidateQueries({ queryKey: chaveSessao() });
    },
  });

  const cliente: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (erro, consulta) => {
        tratarErro(erro, consulta.meta);
      },
    }),
    mutationCache: new MutationCache({
      onError: (erro, _variaveis, _resultado, mutacao) => {
        tratarErro(erro, mutacao.meta);
      },
    }),
    defaultOptions: {
      queries: { staleTime: 30_000, retry: deveTentarDeNovo },
      mutations: { retry: false },
    },
  });

  return cliente;
}

/** QueryClient único do app. */
export const queryClient = criarClienteConsultas();
